import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const CATEGORY_ICONS: Record<string, string> = {
  Chat: '💬',
  'Image Generation': '🎨',
  Image: '🎨',
  Video: '🎬',
  Writing: '✍️',
  Coding: '💻',
  Audio: '🎙️',
  Music: '🎵',
  Research: '📚',
  Presentations: '📊',
  Productivity: '⚡',
  Design: '🖌️',
  Translation: '🌐',
  'Data Analysis': '📈',
};

interface CategoryCount {
  name: string;
  count: number;
}

export default function Categories() {
  const [categories, setCategories] = useState<CategoryCount[]>([]);

  useEffect(() => {
    async function fetchCategoryCounts() {
      const { data, error } = await supabase
        .from('ai_tools')
        .select('category')
        .eq('status', 'published');

      if (error || !data) {
        console.error('Error fetching category counts:', error);
        return;
      }

      const counts = new Map<string, number>();
      data.forEach((tool) => {
        const category = tool.category?.trim();
        if (category) {
          counts.set(category, (counts.get(category) || 0) + 1);
        }
      });

      setCategories(
        Array.from(counts, ([name, count]) => ({ name, count })).sort(
          (a, b) => b.count - a.count
        )
      );
    }

    fetchCategoryCounts();
  }, []);

  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="categories">
      <div className="section-header">
        <h2 className="section-title">Popular Categories</h2>
        <p className="section-subtitle">Browse AI tools by what you need to do</p>
      </div>

      <div className="categories-grid">
        {categories.map((category) => (
          <Link
            key={category.name}
            to={`/categories?category=${encodeURIComponent(category.name)}`}
            className="category-card"
          >
            <span className="category-icon">
              {CATEGORY_ICONS[category.name] || '🤖'}
            </span>
            <span className="category-name">{category.name}</span>
            <span className="category-count">
              {category.count} {category.count === 1 ? 'tool' : 'tools'}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
