import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { AIToolData } from '../types';
import ToolCard from '../components/ToolCard';

const CATEGORIES = [
  'Chat',
  'Image Generation',
  'Video',
  'Audio',
  'Music',
  'Writing',
  'Coding',
  'Research',
  'Productivity',
  'Presentations',
  'Design',
  'Translation',
  'Data Analysis'
];

export default function CategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get('category') || 'All';

  const [tools, setTools] = useState<AIToolData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

        if (fetchError) throw fetchError;
        setTools(data || []);
      } catch (err) {
        console.error('Error fetching tools:', err);
        setError('Unable to load AI tools. Please try again later.');
      } finally {
        setLoading(false);
      }
    }

    fetchTools();
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: tools.length };
    tools.forEach((tool) => {
      const cat = tool.category || 'Other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [tools]);

  const allCategories = useMemo(() => {
    const extra = Array.from(
      new Set(
        tools
          .map((tool) => tool.category?.trim())
          .filter((cat): cat is string => Boolean(cat) && !CATEGORIES.includes(cat as string))
      )
    );
    return [...CATEGORIES, ...extra];
  }, [tools]);

  const filteredTools = useMemo(() => {
    if (selectedCategory === 'All') return tools;
    return tools.filter((t) => t.category === selectedCategory);
  }, [tools, selectedCategory]);

  const handleCategorySelect = (cat: string) => {
    if (cat === 'All') {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
  };

  return (
    <div className="page-container categories-page">
      <div className="section-header">
        <h1 className="section-title">Browse by Category</h1>
        <p className="section-subtitle">
          Explore AI tools organized by their primary use case and capabilities.
        </p>
      </div>

      <div className="category-grid-browse">
        <button
          type="button"
          className={`category-browse-card ${selectedCategory === 'All' ? 'active' : ''}`}
          onClick={() => handleCategorySelect('All')}
        >
          <div className="category-icon">🌐</div>
          <div className="category-name">All Tools</div>
          <div className="category-count">{loading ? '…' : `${categoryCounts['All'] || 0} ${categoryCounts['All'] === 1 ? 'tool' : 'tools'}`}</div>
        </button>

        {allCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`category-browse-card ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => handleCategorySelect(cat)}
          >
            <div className="category-icon">{getCategoryIcon(cat)}</div>
            <div className="category-name">{cat}</div>
            <div className="category-count">{loading ? '…' : `${categoryCounts[cat] || 0} ${categoryCounts[cat] === 1 ? 'tool' : 'tools'}`}</div>
          </button>
        ))}
      </div>

      <div className="section-header" style={{ marginTop: '3rem' }}>
        <h2 className="section-title">
          {selectedCategory === 'All' ? 'All AI Tools' : selectedCategory}
          <span className="badge">{loading ? 'Loading…' : `${filteredTools.length} ${filteredTools.length === 1 ? 'tool' : 'tools'}`}</span>
        </h2>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading AI tools...</p>
        </div>
      ) : error ? (
        <div className="error-state">
          <h3>Oops! Something went wrong</h3>
          <p className="error-message">{error}</p>
        </div>
      ) : filteredTools.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>No tools found in this category</h3>
          <p>Try browsing another category.</p>
          <button
            type="button"
            className="btn-primary"
            style={{ marginTop: '1rem' }}
            onClick={() => handleCategorySelect('All')}
          >
            View All Categories
          </button>
        </div>
      ) : (
        <div className="tools-grid">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}

function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    'Chat': '💬',
    'Image Generation': '🎨',
    'Video': '🎬',
    'Audio': '🎙️',
    'Music': '🎵',
    'Writing': '✍️',
    'Coding': '💻',
    'Research': '🔬',
    'Productivity': '📊',
    'Presentations': '📽️',
    'Design': '🎨',
    'Translation': '🌍',
    'Data Analysis': '📈'
  };
  return icons[category] || '🤖';
}
