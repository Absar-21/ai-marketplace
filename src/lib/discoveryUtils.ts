/**
 * Discovery utility functions
 */

/**
 * Normalize a URL to extract the domain for duplicate detection
 */
export function normalizeDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

/**
 * Check if a tool name or domain already exists in the database
 */
export async function checkDuplicate(
  supabase: any,
  name: string,
  websiteUrl: string
): Promise<{ isDuplicate: boolean; existingTable?: string; existingId?: string }> {
  const domain = normalizeDomain(websiteUrl);

  // Check in published tools
  const { data: publishedTools } = await supabase
    .from('ai_tools')
    .select('id, name, website_url')
    .or(`name.ilike.${name},website_url.ilike.%${domain}%`)
    .limit(1);

  if (publishedTools && publishedTools.length > 0) {
    return {
      isDuplicate: true,
      existingTable: 'ai_tools',
      existingId: publishedTools[0].id
    };
  }

  // Check in candidates
  const { data: candidates } = await supabase
    .from('ai_tool_candidates')
    .select('id, name, domain')
    .or(`name.ilike.${name},domain.eq.${domain}`)
    .in('status', ['pending', 'approved'])
    .limit(1);

  if (candidates && candidates.length > 0) {
    return {
      isDuplicate: true,
      existingTable: 'ai_tool_candidates',
      existingId: candidates[0].id
    };
  }

  return { isDuplicate: false };
}

/**
 * Categorize a tool based on its description and keywords
 */
export function categorizeTool(description: string, keywords: string[] = []): string {
  const text = `${description} ${keywords.join(' ')}`.toLowerCase();

  const categories = [
    { name: 'Image Generation', keywords: ['image', 'visual', 'photo', 'design', 'art', 'midjourney', 'dalle', 'stable diffusion'] },
    { name: 'Video', keywords: ['video', 'animation', 'film', 'movie', 'runway'] },
    { name: 'Coding', keywords: ['code', 'programming', 'developer', 'coding', 'cursor', 'copilot', 'github'] },
    { name: 'Writing', keywords: ['writing', 'text', 'content', 'grammar', 'blog', 'article', 'grammarly'] },
    { name: 'Chat', keywords: ['chat', 'conversation', 'assistant', 'gpt', 'claude', 'gemini', 'perplexity'] },
    { name: 'Audio', keywords: ['audio', 'voice', 'speech', 'music', 'sound', 'elevenlabs'] },
    { name: 'Research', keywords: ['research', 'science', 'analysis', 'data', 'academic'] },
    { name: 'Productivity', keywords: ['productivity', 'workflow', 'automation', 'task', 'notion'] },
    { name: 'Education', keywords: ['education', 'learning', 'teaching', 'course', 'student'] },
    { name: 'Business', keywords: ['business', 'enterprise', 'marketing', 'sales', 'crm'] }
  ];

  for (const category of categories) {
    if (category.keywords.some(keyword => text.includes(keyword))) {
      return category.name;
    }
  }

  return 'Other';
}

/**
 * Validate that a URL is accessible and returns a valid response
 */
export async function validateUrl(url: string): Promise<boolean> {
  try {
    await fetch(url, { method: 'HEAD', mode: 'no-cors' });
    return true; // If no error, URL is accessible
  } catch {
    return false;
  }
}

/**
 * Extract logo URL from a website (basic implementation)
 */
export function extractLogoUrl(websiteUrl: string, fallbackLogo?: string): string {
  if (fallbackLogo) return fallbackLogo;

  try {
    const domain = normalizeDomain(websiteUrl);
    // Use Google's favicon service as fallback
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  } catch {
    return '';
  }
}

/**
 * Format discovery evidence text
 */
export function formatEvidence(source: string, metadata: any): string {
  switch (source) {
    case 'github':
      return `GitHub repository with ${metadata.stars?.toLocaleString() || 'many'} stars and active development.`;
    case 'huggingface':
      return `Popular HuggingFace space with ${metadata.likes?.toLocaleString() || 'significant'} likes.`;
    case 'rss':
      return `Featured on ${metadata.source_name || 'trusted RSS feed'}.`;
    case 'manual':
      return 'Manually added by administrator.';
    default:
      return 'Discovered through automated process.';
  }
}
