import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { AIToolData } from '../types';

interface ToolCardProps {
  tool: AIToolData;
}

export default function ToolCard({ tool }: ToolCardProps) {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const {
    name,
    description,
    category,
    pricing,
    ai_score,
    logo_url,
    website_url,
    features
  } = tool;

  const shouldShowImage = Boolean(logo_url) && !imageError;

  // Format AI score: score out of 100, or "Not rated" if missing/null
  const formattedScore =
    ai_score !== null && ai_score !== undefined
      ? `${ai_score}/100`
      : 'Not rated';

  const toolDetailPath = `/tools/${tool.slug || tool.id}`;

  return (
    <Link to={toolDetailPath} className="tool-card-link">
      <div className="tool-card">
        <div className="tool-card-header">
          <div className="tool-logo">
            {shouldShowImage ? (
              <>
                <img
                  src={logo_url}
                  alt={`${name} logo`}
                  className={`tool-logo-img ${imageLoading ? 'loading' : ''}`}
                  onLoad={() => setImageLoading(false)}
                  onError={() => {
                    setImageError(true);
                    setImageLoading(false);
                  }}
                />
                {imageLoading && (
                  <div className="tool-logo-fallback">
                    <svg className="ai-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
              </>
            ) : (
              <div className="tool-logo-fallback">
                <svg className="ai-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            )}
          </div>
          <div className="tool-info">
            <h3 className="tool-name">{name}</h3>
            <span className="tool-category">{category}</span>
          </div>
        </div>

        <p className="tool-description">{description}</p>

        {features && features.length > 0 && (
          <div className="tool-features">
            {features.slice(0, 3).map((feature, index) => (
              <span key={index} className="feature-tag">
                {feature}
              </span>
            ))}
          </div>
        )}

        <div className="tool-meta">
          <div className="tool-pricing">
            <span className="meta-label">Pricing:</span>
            <span className="meta-value">{pricing || 'Free'}</span>
          </div>
          <div className="tool-score">
            <span className="meta-label">AI Score:</span>
            <span className={`score-badge ${ai_score === null || ai_score === undefined ? 'unrated' : ''}`}>
              {formattedScore}
            </span>
          </div>
        </div>

        <div className="tool-actions" onClick={(e) => e.stopPropagation()}>
          {website_url && (
            <a
              href={website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-visit"
              onClick={(e) => e.stopPropagation()}
            >
              Try Tool ↗
            </a>
          )}
        </div>
      </div>
    </Link>
  );
}
