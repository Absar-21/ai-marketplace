import { useEffect, useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import type { AIToolData } from '../types';
import { detectIntent, calculateRelevance } from '../lib/searchIntent';
import ToolCard from './ToolCard';

interface SupabaseToolsProps {
  searchQuery?: string;
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
}

export default function SupabaseTools({
  searchQuery = '',
  selectedCategory = 'All',
  onCategoryChange
}: SupabaseToolsProps) {
  const [tools, setTools] = useState<AIToolData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleCategorySelect = (cat: string) => {
    if (onCategoryChange) {
      onCategoryChange(cat);
    }
  };

  useEffect(() => {
    async function fetchTools() {
      try {
        setLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
          .from('ai_tools')
          .select('id, name, slug, description, category, pricing, website_url, logo_url, features, ai_score, status, created_at')
          .eq('status', 'published')
          .order('ai_score', { ascending: false, nullsFirst: false });

        if (fetchError) {
          throw fetchError;
        }

        setTools(data || []);
      } catch (err) {
        // Extract error details from Supabase PostgrestError or regular Error
        let errorMessage = 'Unable to connect to database';
        let errorHint = '';

        if (err && typeof err === 'object') {
          const e = err as any;
          errorMessage = e.message || e.error_description || errorMessage;
          errorHint = e.hint || '';
        } else if (typeof err === 'string') {
          errorMessage = err;
        }

        // Filter out any potential secrets/keys from error messages
        const sanitizedMessage = errorMessage
          .replace(/sb-[a-zA-Z0-9_-]+/g, '[key]')
          .replace(/eyJ[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*/g, '[token]');

        const sanitizedHint = errorHint
          .replace(/sb-[a-zA-Z0-9_-]+/g, '[key]')
          .replace(/eyJ[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*/g, '[token]');

        // Build user-friendly error with hint if available
        const fullError = sanitizedHint
          ? `${sanitizedMessage}\n\nHint: ${sanitizedHint}`
          : sanitizedMessage;

        setError(fullError);
        console.error('Error fetching published AI tools:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchTools();
  }, []);

  // Compute unique categories from fetched tools
  const categories = useMemo(() => {
    const cats = new Set<string>();
    tools.forEach((t) => {
      if (t.category && t.category.trim()) {
        cats.add(t.category.trim());
      }
    });
    return ['All', ...Array.from(cats)];
  }, [tools]);

  // Filter and rank tools by search query and category with intent detection
  const filteredTools = useMemo(() => {
    const q = searchQuery.trim();

    // Apply category filter first
    let filtered = tools.filter((tool) => {
      return (
        selectedCategory === 'All' ||
        tool.category?.toLowerCase() === selectedCategory.toLowerCase()
      );
    });

    // If no search query, return filtered list sorted by AI Score
    if (!q) {
      return filtered.sort((a, b) => {
        const scoreA = a.ai_score ?? 0;
        const scoreB = b.ai_score ?? 0;
        return scoreB - scoreA;
      });
    }

    // Detect intent from natural language query
    const intent = detectIntent(q);

    // Calculate relevance score for each tool
    const toolsWithRelevance = filtered.map((tool) => ({
      tool,
      relevanceScore: calculateRelevance(tool, intent)
    }));

    // Filter out tools with zero relevance and sort by relevance score
    return toolsWithRelevance
      .filter(({ relevanceScore }) => relevanceScore > 0)
      .sort((a, b) => {
        // Primary sort: relevance score (descending)
        if (b.relevanceScore !== a.relevanceScore) {
          return b.relevanceScore - a.relevanceScore;
        }
        // Secondary sort: AI Score (descending)
        const scoreA = a.tool.ai_score ?? 0;
        const scoreB = b.tool.ai_score ?? 0;
        return scoreB - scoreA;
      })
      .map(({ tool }) => tool);
  }, [tools, searchQuery, selectedCategory]);

  return (
    <section className="supabase-tools-section" id="explore">
      <div className="section-header">
        <h2 className="section-title">
          Explore AI Tools
          <span className="badge">{loading ? 'Loading…' : `${filteredTools.length} ${filteredTools.length === 1 ? 'tool' : 'tools'}`}</span>
        </h2>
        <p className="section-subtitle">
          Discover verified AI tools curated by capability and AI Score
        </p>
      </div>

      {/* Category Filter */}
      {categories.length > 1 && (
        <div className="category-filter-bar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-filter-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => handleCategorySelect(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading AI tools...</p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="error-state">
          <h3>Oops! Something went wrong</h3>
          <p className="error-message">{error}</p>
          <button
            type="button"
            className="btn-retry"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredTools.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>No AI tools found.</h3>
          <p>
            {searchQuery
              ? `No tools matched "${searchQuery}". Try another keyword or browse all categories.`
              : 'No published tools are available in this category yet.'}
          </p>
          {(searchQuery || selectedCategory !== 'All') && (
            <button
              type="button"
              className="btn-reset-filters"
              onClick={() => {
                if (onCategoryChange) {
                  onCategoryChange('All');
                }
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Tools Grid */}
      {!loading && !error && filteredTools.length > 0 && (
        <div className="tools-grid">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </section>
  );
}
