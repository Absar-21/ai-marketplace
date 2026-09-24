import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { AIToolData } from '../types';
import ToolCard from '../components/ToolCard';

export default function MyTools() {
  const [savedTools, setSavedTools] = useState<AIToolData[]>([]);
  const [loading, setLoading] = useState(true);

  const { user, refreshSavedToolsCount } = useAuth();

  useEffect(() => {
    async function fetchSavedTools() {
      try {
        setLoading(true);

        if (user) {
          // Authenticated: fetch saved tools from Supabase via user_saved_tools join
          const { data, error } = await supabase
            .from('user_saved_tools')
            .select(`
              tool_id,
              ai_tools (
                id, name, slug, description, category, pricing,
                website_url, logo_url, features, ai_score, status, created_at
              )
            `)
            .eq('user_id', user.id);

          if (error) throw error;

          // Flatten the joined result
          const tools: AIToolData[] = (data || [])
            .map((row: any) => row.ai_tools as AIToolData | null)
            .filter((t): t is AIToolData => t !== null && t.status === 'published');

          setSavedTools(tools);
        } else {
          // Logged-out fallback: use localStorage
          const savedRaw = localStorage.getItem('ai_marketplace_saved_tools');
          const savedIds: string[] = savedRaw ? JSON.parse(savedRaw) : [];

          if (savedIds.length === 0) {
            setSavedTools([]);
            return;
          }

          const { data, error } = await supabase
            .from('ai_tools')
            .select('id, name, slug, description, category, pricing, website_url, logo_url, features, ai_score, status, created_at')
            .in('id', savedIds)
            .eq('status', 'published');

          if (error) throw error;
          setSavedTools(data || []);
        }
      } catch (err) {
        console.error('Error fetching saved tools:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchSavedTools();

    // Re-fetch on localStorage changes (for logged-out users / cross-tab sync)
    const handleStorageChange = () => {
      if (!user) fetchSavedTools();
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [user]);

  const handleUnsave = async (toolId: string) => {
    if (user) {
      // Remove from Supabase
      const { error } = await supabase
        .from('user_saved_tools')
        .delete()
        .eq('user_id', user.id)
        .eq('tool_id', Number(toolId));

      if (!error) {
        setSavedTools((prev) => prev.filter((t) => t.id !== toolId));
        refreshSavedToolsCount();
      }
    } else {
      // Remove from localStorage
      try {
        const savedRaw = localStorage.getItem('ai_marketplace_saved_tools');
        let savedIds: string[] = savedRaw ? JSON.parse(savedRaw) : [];
        savedIds = savedIds.filter((id) => id !== toolId);
        localStorage.setItem('ai_marketplace_saved_tools', JSON.stringify(savedIds));
        window.dispatchEvent(new Event('storage'));
        setSavedTools((prev) => prev.filter((t) => t.id !== toolId));
      } catch {
        // Storage error fallback
      }
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to remove all saved tools?')) return;

    if (user) {
      const { error } = await supabase
        .from('user_saved_tools')
        .delete()
        .eq('user_id', user.id);

      if (!error) {
        setSavedTools([]);
        refreshSavedToolsCount();
      }
    } else {
      localStorage.setItem('ai_marketplace_saved_tools', JSON.stringify([]));
      setSavedTools([]);
      window.dispatchEvent(new Event('storage'));
    }
  };

  return (
    <div className="page-container my-tools-page">
      <div className="section-header-flex" style={{ alignItems: 'flex-start' }}>
        <div>
          <h1 className="section-title">
            My Saved Tools
            <span className="badge">{savedTools.length} saved</span>
          </h1>
          <p className="section-subtitle">
            Your personal collection of AI tools saved for quick access and workflow management.
          </p>
        </div>
        {savedTools.length > 0 && (
          <button
            type="button"
            className="btn-outline-sm"
            onClick={handleClearAll}
          >
            Clear All
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading your saved tools...</p>
        </div>
      ) : savedTools.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">⭐</div>
          <h2>No Saved AI Tools Yet</h2>
          <p>
            Browse the marketplace and click the "Save" or star icon on any tool card to add it here.
          </p>
          <Link to="/" className="btn-primary" style={{ marginTop: '1rem', display: 'inline-block' }}>
            Discover AI Tools
          </Link>
        </div>
      ) : (
        <div className="tools-grid">
          {savedTools.map((tool) => (
            <div key={tool.id} className="tool-card-wrapper">
              <ToolCard tool={tool} />
              <button
                type="button"
                className="btn-unsave"
                onClick={() => handleUnsave(tool.id)}
                aria-label={`Remove ${tool.name} from saved tools`}
              >
                ✕ Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
