/**
 * Lightweight intent detection and synonym mapping for natural language search
 * Maps user queries to tool categories and features without external AI APIs
 */

export interface IntentCategory {
  category: string;
  keywords: string[];
  weight: number;
}

export interface SearchIntent {
  categories: string[];
  keywords: string[];
  originalQuery: string;
}

/**
 * Intent mapping: keywords -> categories
 * Each entry maps natural language terms to AI tool categories
 */
const INTENT_MAP: IntentCategory[] = [
  // Design & Image Generation
  {
    category: 'Design',
    keywords: [
      'design', 'designer', 'graphic', 'visual', 'creative',
      'invitation', 'invite', 'birthday', 'card', 'poster', 'flyer',
      'banner', 'logo', 'branding', 'mockup', 'template',
      'image', 'picture', 'photo', 'illustration', 'artwork', 'art',
      'generate image', 'create image', 'make image', 'ai image',
      'draw', 'sketch', 'painting'
    ],
    weight: 1.0
  },
  {
    category: 'Image Generation',
    keywords: [
      'image', 'picture', 'photo', 'generate', 'create image',
      'ai image', 'text to image', 'dall-e', 'midjourney',
      'stable diffusion', 'generate picture', 'create picture'
    ],
    weight: 1.0
  },

  // Video
  {
    category: 'Video',
    keywords: [
      'video', 'videos', 'clip', 'film', 'movie', 'footage',
      'generate video', 'create video', 'make video', 'ai video',
      'video generation', 'video editing', 'edit video',
      'text to video', 'animation', 'animated'
    ],
    weight: 1.0
  },

  // Writing & Content
  {
    category: 'Writing',
    keywords: [
      'write', 'writing', 'writer', 'text', 'content',
      'article', 'blog', 'post', 'essay', 'story', 'copy',
      'email', 'letter', 'message', 'document', 'draft',
      'rewrite', 'rephrase', 'paraphrase', 'summarize',
      'grammar', 'proofread', 'edit text'
    ],
    weight: 1.0
  },
  {
    category: 'Copywriting',
    keywords: [
      'copywriting', 'ad copy', 'marketing copy', 'sales copy',
      'headlines', 'tagline', 'slogan'
    ],
    weight: 0.9
  },

  // Coding & Development
  {
    category: 'Coding',
    keywords: [
      'code', 'coding', 'program', 'programming', 'developer',
      'build', 'create app', 'website', 'web app', 'software',
      'fix code', 'debug', 'algorithm', 'function',
      'javascript', 'python', 'react', 'html', 'css',
      'generate code', 'write code', 'help with code'
    ],
    weight: 1.0
  },
  {
    category: 'Developer Tools',
    keywords: [
      'api', 'deployment', 'hosting', 'devops', 'testing',
      'git', 'github', 'version control'
    ],
    weight: 0.9
  },

  // Research & Analysis
  {
    category: 'Research',
    keywords: [
      'research', 'analyze', 'analysis', 'study', 'investigate',
      'find', 'search', 'discover', 'academic', 'paper', 'papers',
      'scholar', 'scientific', 'data analysis', 'insights'
    ],
    weight: 1.0
  },

  // Presentations
  {
    category: 'Presentations',
    keywords: [
      'presentation', 'slide', 'slides', 'deck', 'ppt', 'powerpoint',
      'keynote', 'present', 'pitch deck'
    ],
    weight: 1.0
  },

  // Audio & Voice
  {
    category: 'Audio',
    keywords: [
      'audio', 'sound', 'voice', 'speech', 'voiceover',
      'text to speech', 'tts', 'generate voice', 'ai voice',
      'narration', 'reading', 'podcast'
    ],
    weight: 1.0
  },

  // Music
  {
    category: 'Music',
    keywords: [
      'music', 'song', 'melody', 'beat', 'soundtrack',
      'generate music', 'create music', 'compose', 'composition',
      'ai music'
    ],
    weight: 1.0
  },

  // Chat & Conversational
  {
    category: 'Chat',
    keywords: [
      'chat', 'chatbot', 'conversation', 'talk', 'assistant',
      'help', 'answer', 'question'
    ],
    weight: 0.8
  },

  // Productivity
  {
    category: 'Productivity',
    keywords: [
      'productivity', 'organize', 'task', 'todo', 'schedule',
      'calendar', 'note', 'notes', 'meeting', 'workflow'
    ],
    weight: 0.8
  },

  // Resume & Career
  {
    category: 'Resume',
    keywords: [
      'resume', 'cv', 'curriculum vitae', 'job', 'career',
      'cover letter', 'application'
    ],
    weight: 1.0
  },

  // Translation
  {
    category: 'Translation',
    keywords: [
      'translate', 'translation', 'language', 'multilingual'
    ],
    weight: 1.0
  },

  // Social Media
  {
    category: 'Social Media',
    keywords: [
      'social media', 'instagram', 'twitter', 'facebook',
      'linkedin', 'post', 'caption', 'hashtag'
    ],
    weight: 0.9
  }
];

/**
 * Common action verbs that indicate user intent
 */
const ACTION_VERBS = [
  'make', 'create', 'generate', 'build', 'design', 'write',
  'help', 'need', 'want', 'find', 'get', 'do', 'compose',
  'edit', 'fix', 'improve', 'optimize'
];

/**
 * Normalize and tokenize query string
 */
function normalizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter(token => token.length > 0);
}

/**
 * Detect intent from natural language query
 * Returns matched categories and extracted keywords
 */
export function detectIntent(query: string): SearchIntent {
  const tokens = normalizeQuery(query);
  const originalQuery = query.toLowerCase();

  // Score each category based on keyword matches
  const categoryScores = new Map<string, number>();
  const matchedKeywords = new Set<string>();

  for (const intent of INTENT_MAP) {
    let score = 0;

    for (const keyword of intent.keywords) {
      const keywordTokens = normalizeQuery(keyword);

      // Check if all tokens in keyword appear in query
      const allTokensMatch = keywordTokens.every(kt =>
        tokens.some(qt => qt.includes(kt) || kt.includes(qt))
      );

      // Or check if the full keyword phrase appears in original query
      const phraseMatch = originalQuery.includes(keyword.toLowerCase());

      if (allTokensMatch || phraseMatch) {
        // Multi-word keywords get higher score
        const keywordWeight = keywordTokens.length > 1 ? 2 : 1;
        score += keywordWeight * intent.weight;
        matchedKeywords.add(keyword);
      }
    }

    if (score > 0) {
      categoryScores.set(intent.category, score);
    }
  }

  // Sort categories by score and return top matches
  const sortedCategories = Array.from(categoryScores.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => category);

  // Extract meaningful keywords (filter out action verbs and short words)
  const keywords = tokens.filter(token =>
    token.length > 2 &&
    !ACTION_VERBS.includes(token)
  );

  return {
    categories: sortedCategories,
    keywords: [...keywords, ...Array.from(matchedKeywords)],
    originalQuery: query
  };
}

/**
 * Calculate relevance score for a tool against the detected intent
 */
export function calculateRelevance(
  tool: {
    name: string;
    description: string;
    category: string;
    features?: string[];
  },
  intent: SearchIntent
): number {
  let score = 0;
  const toolText = `${tool.name} ${tool.description} ${tool.category} ${(tool.features || []).join(' ')}`.toLowerCase();

  // Category match (highest weight)
  if (intent.categories.length > 0) {
    const categoryMatch = intent.categories.findIndex(cat =>
      tool.category.toLowerCase().includes(cat.toLowerCase()) ||
      cat.toLowerCase().includes(tool.category.toLowerCase())
    );

    if (categoryMatch !== -1) {
      // First matched category gets highest score, decreasing for subsequent matches
      score += (10 - categoryMatch * 2);
    }
  }

  // Keyword matches in tool fields
  for (const keyword of intent.keywords) {
    const keywordLower = keyword.toLowerCase();

    // Name match (high weight)
    if (tool.name.toLowerCase().includes(keywordLower)) {
      score += 3;
    }

    // Category match (high weight)
    if (tool.category.toLowerCase().includes(keywordLower)) {
      score += 3;
    }

    // Description match (medium weight)
    if (tool.description.toLowerCase().includes(keywordLower)) {
      score += 2;
    }

    // Features match (medium weight)
    if (tool.features?.some(f => f.toLowerCase().includes(keywordLower))) {
      score += 2;
    }
  }

  // Original query phrase match (bonus)
  if (toolText.includes(intent.originalQuery.toLowerCase())) {
    score += 5;
  }

  return score;
}
