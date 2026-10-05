import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getToolLogoUrl } from '../lib/toolLogo';
import type { AIToolData } from '../types';

export default function Compare() {
  const [allTools, setAllTools] = useState<AIToolData[]>([]);
  const [comparedTools, setComparedTools] = useState<AIToolData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Load all published tools for comparison selection
  useEffect(() => {
    async function loadTools() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('ai_tools')
          .select('id, name, slug, description, category, pricing, website_url, logo_url, features, ai_score, status, created_at')
          .eq('status', 'published')
          .order('ai_score', { ascending: false });

        if (error) throw error;

        const toolsList = data || [];
        setAllTools(toolsList);

        // Load saved compare IDs from localStorage
        const compRaw = localStorage.getItem('ai_marketplace_compare_tools');
        const compIds: string[] = compRaw ? JSON.parse(compRaw) : [];

        if (compIds.length > 0) {
          const selected = toolsList.filter(t => compIds.includes(t.id));
          setComparedTools(selected.slice(0, 3));
        } else if (toolsList.length >= 2) {
          // Default to top 2 tools if none selected
          setComparedTools(toolsList.slice(0, 2));
        }
      } catch (err) {
        console.error('Error loading tools for compare:', err);
      } finally {
        setLoading(false);
      }
    }

    loadTools();
  }, []);

  const handleRemoveTool = (toolId: string) => {
    const updated = comparedTools.filter(t => t.id !== toolId);
    setComparedTools(updated);
    try {
      localStorage.setItem('ai_marketplace_compare_tools', JSON.stringify(updated.map(t => t.id)));
      window.dispatchEvent(new Event('storage'));
    } catch {
      // LocalStorage fallback
    }
  };

  const handleAddTool = (tool: AIToolData) => {
    if (comparedTools.length >= 3) {
      alert('You can compare a maximum of 3 tools at a time.');
      return;
    }
    if (comparedTools.some(t => t.id === tool.id)) {
      return;
    }
    const updated = [...comparedTools, tool];
    setComparedTools(updated);
    try {
      localStorage.setItem('ai_marketplace_compare_tools', JSON.stringify(updated.map(t => t.id)));
      window.dispatchEvent(new Event('storage'));
    } catch {
      // LocalStorage fallback
    }
    setShowAddModal(false);
    setSearchQuery('');
  };

  const availableToAdd = allTools.filter(
    t => !comparedTools.some(ct => ct.id === t.id) &&
         (searchQuery === '' ||
          t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="page-container compare-page">
      <div className="section-header">
        <h1 className="section-title">Compare AI Tools</h1>
        <p className="section-subtitle">
          Compare features, pricing, and AI Scores side-by-side to find the best tool for your workflow.
        </p>
      </div>

      <div className="compare-top-bar">
        <span className="compare-count-text">
          Comparing {comparedTools.length} of 3 tools
        </span>
        {comparedTools.length < 3 && (
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => setShowAddModal(true)}
          >
            + Add Tool to Compare
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading tools for comparison...</p>
        </div>
      ) : comparedTools.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">⚖️</div>
          <h2>No Tools Selected for Comparison</h2>
          <p>Select up to 3 AI tools to compare their capabilities side-by-side.</p>
          <button
            type="button"
            className="btn-primary"
            style={{ marginTop: '1rem' }}
            onClick={() => setShowAddModal(true)}
          >
            Select Tools
          </button>
        </div>
      ) : (
        <div className="compare-cards-grid">
          {comparedTools.map((tool) => (
            <div key={tool.id} className="compare-card">
              <button
                type="button"
                className="compare-remove-btn"
                onClick={() => handleRemoveTool(tool.id)}
                title="Remove tool from comparison"
              >
                ✕
              </button>

              <div className="compare-card-header">
                <div className="compare-card-logo">
                  {getToolLogoUrl(tool.logo_url, tool.website_url) ? (
                    <>
                      <img
                        src={getToolLogoUrl(tool.logo_url, tool.website_url)}
                        alt={`${tool.name} logo`}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextElementSibling?.classList.add('visible');
                        }}
                      />
                      <div className="compare-logo-fallback" aria-label={`${tool.name} logo unavailable`}>
                        {tool.name.charAt(0).toUpperCase()}
                      </div>
                    </>
                  ) : (
                    <div className="tool-icon-fallback" aria-label={`${tool.name} logo unavailable`}>
                      {tool.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <h3 className="compare-tool-name">{tool.name}</h3>
                <span className="tool-category-badge">{tool.category}</span>
              </div>

              <div className="compare-attribute">
                <span className="compare-attr-label">AI Score</span>
                <div className="compare-attr-value score-highlight">
                  {tool.ai_score !== null && tool.ai_score !== undefined ? `${(tool.ai_score / 10).toFixed(1)}/10` : 'Not rated'}
                </div>
              </div>

              <div className="compare-attribute">
                <span className="compare-attr-label">Pricing</span>
                <div className="compare-attr-value pricing-tag">{tool.pricing}</div>
              </div>

              <div className="compare-attribute">
                <span className="compare-attr-label">Description</span>
                <p className="compare-attr-desc">{tool.description}</p>
              </div>

              <div className="compare-attribute">
                <span className="compare-attr-label">Key Features</span>
                {tool.features && tool.features.length > 0 ? (
                  <ul className="compare-features-list">
                    {tool.features.map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted">Standard AI Features</span>
                )}
              </div>

              <div className="compare-card-footer">
                {tool.website_url && (
                  <a
                    href={tool.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary btn-block"
                  >
                    Visit Tool ↗
                  </a>
                )}
                <Link to={`/tools/${tool.slug || tool.id}`} className="btn-outline-sm btn-block">
                  View Full Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal to add tool */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-content add-compare-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Select a Tool to Compare</h2>
              <button
                type="button"
                className="btn-close"
                onClick={() => setShowAddModal(false)}
              >
                ✕
              </button>
            </div>

            <div className="modal-search-box">
              <input
                type="text"
                placeholder="Search tools by name or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-control"
                autoFocus
              />
            </div>

            <div className="add-tool-list">
              {availableToAdd.length === 0 ? (
                <p className="text-muted" style={{ padding: '1rem', textAlign: 'center' }}>
                  No tools found matching your search.
                </p>
              ) : (
                availableToAdd.map((tool) => (
                  <div key={tool.id} className="add-tool-item">
                    <div className="add-tool-info">
                      <strong>{tool.name}</strong>
                      <span className="tool-category-badge">{tool.category}</span>
                      <span className="text-muted" style={{ fontSize: '0.85rem' }}>
                        AI Score: {tool.ai_score !== null && tool.ai_score !== undefined ? `${(tool.ai_score / 10).toFixed(1)}/10` : 'NR'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => handleAddTool(tool)}
                    >
                      + Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
