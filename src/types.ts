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
  status?: string;
  created_at?: string;
}

export interface SavedTool {
  id: string;
  savedAt: string;
}
