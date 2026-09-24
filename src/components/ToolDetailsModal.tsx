import { useState } from 'react';
import type { AIToolData } from '../types';

interface ToolDetailsModalProps {
  tool: AIToolData | null;
  onClose: () => void;
}

export default function ToolDetailsModal({ tool, onClose }: ToolDetailsModalProps) {
  const [imageError, setImageError] = useState(false);

  if (!tool) return null;

  const {
    name,
    description,
    category,
    pricing,
    ai_score,
    logo_url,
    website_url,
    features,
    created_at
  } = tool;

  const shouldShowImage = Boolean(logo_url) && !imageError;
  const formattedScore =
    ai_score !== null && ai_score !== undefined
      ? `${ai_score}/100`
      : 'Not rated';

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          ✕
        </button>

        <div className="modal-header">
          <div className="modal-logo">
            {shouldShowImage ? (
              <img
                src={logo_url}
                alt={`${name} logo`}
                className="modal-logo-img"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="modal-logo-fallback">
                <svg className="ai-icon-large" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            )}
          </div>
          <div className="modal-title-info">
            <h2 className="modal-tool-name">{name}</h2>
            <div className="modal-badges">
              <span className="modal-category">{category}</span>
              <span className={`modal-score ${ai_score === null || ai_score === undefined ? 'unrated' : ''}`}>
                AI Score: {formattedScore}
              </span>
            </div>
          </div>
        </div>

        <div className="modal-body">
          <div className="modal-section">
            <h3 className="modal-section-title">About this tool</h3>
            <p className="modal-description">{description}</p>
          </div>

          <div className="modal-grid-meta">
            <div className="modal-meta-card">
              <span className="meta-card-label">Pricing Model</span>
              <span className="meta-card-value">{pricing || 'Free'}</span>
            </div>
            <div className="modal-meta-card">
              <span className="meta-card-label">Category</span>
              <span className="meta-card-value">{category}</span>
            </div>
            <div className="modal-meta-card">
              <span className="meta-card-label">AI Score</span>
              <span className="meta-card-value score-highlight">{formattedScore}</span>
            </div>
            {created_at && (
              <div className="modal-meta-card">
                <span className="meta-card-label">Added</span>
                <span className="meta-card-value">
                  {new Date(created_at).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>

          {features && features.length > 0 && (
            <div className="modal-section">
              <h3 className="modal-section-title">Key Features</h3>
              <ul className="modal-features-list">
                {features.map((feature, idx) => (
                  <li key={idx} className="modal-feature-item">
                    <span className="feature-check">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="modal-footer">
          {website_url ? (
            <a
              href={website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-modal-primary"
            >
              Try {name} on Official Website ↗
            </a>
          ) : (
            <button className="btn-modal-disabled" disabled>
              Website link not available
            </button>
          )}
          <button className="btn-modal-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
