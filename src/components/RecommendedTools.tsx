import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { AIToolData } from '../types';
import ToolCard from './ToolCard';

export default function RecommendedTools() {
  const [tools, setTools] = useState<AIToolData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecommendations() {
      try {
        setLoading(true);

        // Read categories user interacted with from localStorage
        let favoriteCategories: string[] = [];
        try {
          const rawInteractions = localStorage.getItem('ai_marketplace_interacted_categories');
          if (rawInteractions) {
            favoriteCategories = JSON.parse(rawInteractions);
          }
        } catch {
          // ignore parsing error
        }

        // Also check categories of saved tools
        try {
          const rawSaved = localStorage.getItem('ai_marketplace_saved_tools');
          if (rawSaved && favoriteCategories.length === 0) {
            const savedIds: string[] = JSON.parse(rawSaved);
            if (savedIds.length > 0) {
              const { data: savedData } = await supabase
                .from('ai_tools')
                .select('category')
                .in('id', savedIds);

              if (savedData && savedData.length > 0) {
                favoriteCategories = [...new Set(savedData.map((d) => d.category))];
              }
            }
          }
        } catch {
          // ignore
        }

        let query = supabase
          .from('ai_tools')
          .select('id, name, slug, description, category, pricing, website_url, logo_url, features, ai_score, status, created_at')
          .eq('status', 'published')
          .order('ai_score', { ascending: false, nullsFirst: false });

        if (favoriteCategories.length > 0) {
          query = query.in('category', favoriteCategories);
        }

        const { data, error } = await query.limit(4);

        if (error) throw error;
        setTools(data || []);
      } catch (err) {
        console.error('Error fetching recommendations:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchRecommendations();
  }, []);

  if (loading || tools.length === 0) {
    return null;
  }

  return (
    <section className="section recommended-section">
      <div className="section-container">
        <div className="section-header">
          <div className="section-header-badge">✨ Handpicked for You</div>
          <h2 className="section-title">Recommended AI Tools</h2>
          <p className="section-subtitle">
            Curated tools matching your recent searches, viewed categories, and trending tasks.
          </p>
        </div>

        <div className="tools-grid">
          {tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      </div>
    </section>
  );
}
