export interface AIToolData {
  id: string;
  name: string;
  slug?: string;
  description: string;
  category: string;
  pricing: string;
  ai_score: number | null;
  logo_url?: string;
  website_url?: string;
  features?: string[];
  pricing_details?: string;
  specifications?: Record<string, string>;
  status?: string;
  created_at?: string;
}

export interface SavedTool {
  id: string;
  savedAt: string;
}

export interface ToolCandidate {
  id: string;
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
  status: 'pending' | 'approved' | 'rejected' | 'duplicate';
  rejection_reason?: string;
  discovered_at: string;
  last_checked_at?: string;
  approved_at?: string;
  approved_by?: string;
}

export interface DiscoveryRun {
  id: string;
  started_at: string;
  finished_at?: string;
  source: string;
  items_found: number;
  items_new: number;
  items_duplicate: number;
  items_rejected: number;
  items_pending: number;
  status: 'running' | 'completed' | 'failed';
  error_message?: string;
}

export interface DiscoverySource {
  id: string;
  source_type: 'github' | 'huggingface' | 'rss';
  name: string;
  config: Record<string, any>;
  enabled: boolean;
  last_run_at?: string;
  created_at: string;
}
