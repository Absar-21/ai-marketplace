// Supabase Edge Function: Discover AI Tools
// Automatically discovers famous/established AI tools and creates candidates for admin review

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DiscoverySource {
  id: string;
  source_type: 'github' | 'huggingface' | 'rss';
  name: string;
  config: Record<string, any>;
  enabled: boolean;
}

interface ToolCandidate {
  name: string;
  description: string;
  website_url: string;
  logo_url?: string;
  category: string;
  pricing: string;
  features?: string[];
  source: string;
  source_url: string;
  source_id: string;
  domain: string;
  popularity_evidence: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error: missing Supabase environment variables' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${supabaseServiceKey}`,
        },
      },
    });

    // Verify admin authorization
    const authHeader = req.headers.get('Authorization') ?? req.headers.get('authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Invalid token format' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: `Unauthorized: ${authError?.message || 'Invalid user session'}` }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is admin (from user_metadata or app_metadata)
    const isAdmin =
      user.user_metadata?.role === 'admin' ||
      user.app_metadata?.role === 'admin' ||
      user.user_metadata?.is_admin === true;

    if (!isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create discovery run record
    const { data: runData, error: runError } = await supabase
      .from('ai_discovery_runs')
      .insert({
        source: 'automated',
        status: 'running'
      })
      .select()
      .single();

    if (runError || !runData) {
      throw new Error(`Failed to create discovery run record: ${runError?.message || 'Unknown database error'}`);
    }

    const runId = runData.id;
    let stats = {
      items_found: 0,
      items_new: 0,
      items_duplicate: 0,
      items_rejected: 0,
      items_pending: 0
    };

    try {
      // Fetch enabled sources
      const { data: sources, error: sourcesError } = await supabase
        .from('ai_discovery_sources')
        .select('*')
        .eq('enabled', true);

      if (sourcesError) {
        console.warn('Warning fetching ai_discovery_sources:', sourcesError.message);
      }

      // Default to GitHub source if none configured in table
      const sourcesToProcess: DiscoverySource[] = (sources && sources.length > 0)
        ? sources
        : [
            {
              id: 'default-github',
              source_type: 'github',
              name: 'GitHub AI Discovery',
              config: {},
              enabled: true
            }
          ];

      // Process each source
      for (const source of sourcesToProcess) {
        try {
          const discovered = await discoverFromSource(source, supabase);
          // The same repo can match several search queries; process it once.
          const seen = new Set<string>();
          const candidates = discovered.filter((candidate) => {
            const key = `${candidate.source}:${candidate.source_id || candidate.domain || candidate.name.toLowerCase()}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          stats.items_found += candidates.length;

          for (const candidate of candidates) {
            const result = await processCandidate(candidate, supabase);

            if (result === 'duplicate') stats.items_duplicate++;
            else if (result === 'rejected') stats.items_rejected++;
            else if (result === 'pending') {
              stats.items_pending++;
              stats.items_new++;
            }
          }

          // Update source last run time if real DB record
          if (source.id !== 'default-github') {
            await supabase
              .from('ai_discovery_sources')
              .update({ last_run_at: new Date().toISOString() })
              .eq('id', source.id);
          }

        } catch (sourceError) {
          console.error(`Error processing source ${source.name}:`, sourceError);
        }
      }

      // Mark run as completed
      await supabase
        .from('ai_discovery_runs')
        .update({
          finished_at: new Date().toISOString(),
          status: 'completed',
          ...stats
        })
        .eq('id', runId);

      return new Response(
        JSON.stringify({ success: true, run_id: runId, stats }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (error: any) {
      // Mark run as failed
      await supabase
        .from('ai_discovery_runs')
        .update({
          finished_at: new Date().toISOString(),
          status: 'failed',
          error_message: error?.message || 'Unknown discovery error',
          ...stats
        })
        .eq('id', runId);

      throw error;
    }

  } catch (error: any) {
    console.error('Discovery error:', error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Internal discovery error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function discoverFromSource(
  source: DiscoverySource,
  supabase: any
): Promise<ToolCandidate[]> {
  switch (source.source_type) {
    case 'github':
      return await discoverFromGitHub(source.config);
    case 'huggingface':
      return await discoverFromHuggingFace(source.config);
    case 'rss':
      return await discoverFromRSS(source.config);
    default:
      return [];
  }
}

async function discoverFromGitHub(config: Record<string, any>): Promise<ToolCandidate[]> {
  const candidates: ToolCandidate[] = [];

  const queries = [
    'ai assistant stars:>10000',
    'ai productivity stars:>5000',
    'ai image generation stars:>5000',
    'ai code assistant stars:>5000',
    'ai video stars:>5000',
    'ai writing stars:>5000'
  ];

  for (const query of queries) {
    try {
      const response = await fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=20`,
        {
          headers: {
            'Accept': 'application/vnd.github.v3+json',
            'User-Agent': 'AI-Hub-Discovery/1.0'
          }
        }
      );

      if (!response.ok) {
        console.warn(`GitHub API search response status ${response.status} for query: ${query}`);
        continue;
      }

      const data = await response.json();

      for (const repo of data.items || []) {
        // Only consider repos with significant stars and a website
        if ((repo.stargazers_count || 0) < 5000 || !repo.homepage) continue;

        // Try to extract domain
        const domain = normalizeDomain(repo.homepage);
        if (!domain) continue;

        // Check if it's an established product (has website, description, many stars)
        const evidence = `GitHub repository with ${repo.stargazers_count.toLocaleString()} stars and active development. ${repo.description || ''}`;

        // Basic verification that this looks like a real product
        if (!isLikelyFamousProduct(repo)) continue;

        candidates.push({
          name: repo.name,
          description: repo.description || `AI tool from ${repo.owner?.login || 'GitHub'}`,
          website_url: repo.homepage,
          logo_url: repo.owner?.avatar_url || '',
          category: categorizeTool(repo.description, repo.topics || []),
          pricing: 'Unknown',
          features: repo.topics || [],
          source: 'github',
          source_url: repo.html_url,
          source_id: repo.id ? repo.id.toString() : '',
          domain: domain,
          popularity_evidence: evidence
        });
      }

      // Rate limiting courtesy delay
      await new Promise(resolve => setTimeout(resolve, 800));

    } catch (error) {
      console.error(`GitHub discovery error for query "${query}":`, error);
    }
  }

  return candidates;
}

async function discoverFromHuggingFace(config: Record<string, any>): Promise<ToolCandidate[]> {
  // Hugging Face discovery - only for actual products/applications
  // Not implemented in this version to avoid adding model repositories
  return [];
}

async function discoverFromRSS(config: Record<string, any>): Promise<ToolCandidate[]> {
  // RSS feed discovery - for future trusted sources
  return [];
}

function isLikelyFamousProduct(repo: any): boolean {
  // Multiple signals that this is an established product, not just a random repo

  // High star threshold
  if (repo.stargazers_count < 5000) return false;

  // Must have a website
  if (!repo.homepage) return false;

  // Must have description
  if (!repo.description || repo.description.length < 10) return false;

  // Active project (updated within last year)
  const lastUpdate = new Date(repo.updated_at);
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  if (lastUpdate < oneYearAgo) return false;

  // Check for product indicators in description
  const desc = repo.description.toLowerCase();
  const productKeywords = ['platform', 'tool', 'app', 'application', 'service', 'assistant', 'ai', 'model', 'generator', 'editor', 'chat', 'agent', 'automation', 'framework'];
  const hasProductKeyword = productKeywords.some(kw => desc.includes(kw));

  return hasProductKeyword;
}

function categorizeTool(description: string, topics: string[]): string {
  const desc = (description || '').toLowerCase();
  const allText = desc + ' ' + (topics || []).join(' ');

  if (allText.match(/image|visual|photo|design|art|midjourney|dalle/)) return 'Image Generation';
  if (allText.match(/video|animation|film|movie/)) return 'Video';
  if (allText.match(/code|programming|developer|coding|cursor|copilot/)) return 'Coding';
  if (allText.match(/writing|text|content|grammar|blog|article/)) return 'Writing';
  if (allText.match(/chat|conversation|assistant|gpt|claude/)) return 'Chat';
  if (allText.match(/audio|voice|speech|music|sound/)) return 'Audio';
  if (allText.match(/research|science|analysis|data/)) return 'Research';
  if (allText.match(/productivity|workflow|automation|task/)) return 'Productivity';

  return 'Other';
}

function normalizeDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

async function processCandidate(
  candidate: ToolCandidate,
  supabase: any
): Promise<'new' | 'duplicate' | 'rejected' | 'pending'> {
  try {
    // Check for duplicates using the helper function
    const { data: dupCheck, error: rpcError } = await supabase
      .rpc('check_duplicate_tool', {
        p_name: candidate.name,
        p_domain: candidate.domain
      });

    if (rpcError) {
      console.warn('Duplicate check RPC error, using fallback check:', rpcError.message);
      // Fallback check against ai_tools
      const { data: existingTool } = await supabase
        .from('ai_tools')
        .select('id')
        .ilike('name', candidate.name)
        .limit(1);

      if (existingTool && existingTool.length > 0) {
        return 'duplicate';
      }

      // Fallback check against ai_tool_candidates
      const { data: existingCand } = await supabase
        .from('ai_tool_candidates')
        .select('id')
        .ilike('name', candidate.name)
        .neq('status', 'rejected')
        .limit(1);

      if (existingCand && existingCand.length > 0) {
        return 'duplicate';
      }
    } else if (dupCheck && dupCheck.length > 0 && dupCheck[0].is_duplicate) {
      console.log(`Duplicate found: ${candidate.name}`);
      return 'duplicate';
    }

    // Insert as pending candidate
    const { error: insertError } = await supabase
      .from('ai_tool_candidates')
      .insert({
        ...candidate,
        status: 'pending'
      });

    if (insertError) {
      console.error('Error inserting candidate:', insertError);
      return 'rejected';
    }

    return 'pending';
  } catch (err) {
    console.error('Error in processCandidate:', err);
    return 'rejected';
  }
}
