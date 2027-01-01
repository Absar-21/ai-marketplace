import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { AIToolData } from '../types';
import ToolCard from './ToolCard';

export default function FeaturedTools() {
  const [featuredTools, setFeaturedTools] = useState<AIToolData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchFeaturedTools() {
      const { data, error } = await supabase
        .from('ai_tools')
        .select(
          'id, name, slug, description, category, pricing, website_url, logo_url, features, ai_score, status, created_at'
        )
        .eq('status', 'published')
        .order('ai_score', { ascending: false, nullsFirst: false })
        .limit(6);

      if (error) {
        console.error('Error fetching featured AI tools:', error);
      } else {
        setFeaturedTools(data || []);
      }
      setLoading(false);
    }

    fetchFeaturedTools();
  }, []);

  if (!loading && featuredTools.length === 0) {
    return null;
  }

  return (
    <section className="featured-tools">
      <div className="section-header">
        <h2 className="section-title">Featured AI Tools</h2>
        <p className="section-subtitle">Top-rated tools trusted by millions of users</p>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading featured tools...</p>
        </div>
      ) : (
        <div className="tools-grid">
          {featuredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </section>
  );
}
