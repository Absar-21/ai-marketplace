import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getToolLogoUrl } from '../lib/toolLogo';
import type { AIToolData } from '../types';

// Brand color map — subtle accent per known tool brand
const BRAND_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  chatgpt:      { bg: '#f0fdf4', border: '#86efac', text: '#166534' },
  openai:       { bg: '#f0fdf4', border: '#86efac', text: '#166534' },
  claude:       { bg: '#fff7ed', border: '#fdba74', text: '#9a3412' },
  gemini:       { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af' },
  google:       { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af' },
  perplexity:   { bg: '#f0f9ff', border: '#7dd3fc', text: '#0c4a6e' },
  midjourney:   { bg: '#fafafa', border: '#d4d4d4', text: '#404040' },
  canva:        { bg: '#faf5ff', border: '#c4b5fd', text: '#5b21b6' },
  copilot:      { bg: '#f8fafc', border: '#cbd5e1', text: '#334155' },
  github:       { bg: '#f8fafc', border: '#cbd5e1', text: '#334155' },
  runway:       { bg: '#fdf4ff', border: '#e9d5ff', text: '#6b21a8' },
  grammarly:    { bg: '#f0fdf4', border: '#86efac', text: '#166534' },
  notion:       { bg: '#fafafa', border: '#d4d4d4', text: '#404040' },
  dall:         { bg: '#fff7ed', border: '#fcd34d', text: '#92400e' },
  stable:       { bg: '#fff7ed', border: '#fdba74', text: '#9a3412' },
};

function getBrandAccent(name: string) {
  const key = name.toLowerCase().trim();
  for (const brand in BRAND_COLORS) {
    if (key.includes(brand)) return BRAND_COLORS[brand];
  }
  return null;
}

function ToolLogo({ name, logoUrl, websiteUrl }: { name: string; logoUrl?: string; websiteUrl?: string }) {
  const [imgError, setImgError] = useState(false);
  const [imgLoading, setImgLoading] = useState(true);
  const brand = getBrandAccent(name);
  const initial = name.charAt(0).toUpperCase();
  const resolvedLogoUrl = getToolLogoUrl(logoUrl, websiteUrl);

  const logoStyle = brand
    ? { background: brand.bg, border: `1px solid ${brand.border}` }
    : undefined;

  if (resolvedLogoUrl && !imgError) {
    return (
      <div className="tool-logo" style={logoStyle}>
        {imgLoading && (
          <span className="tool-logo-initial" style={brand ? { color: brand.text } : undefined}>
            {initial}
          </span>
        )}
        <img
          src={resolvedLogoUrl}
          alt={`${name} logo`}
          className={`tool-logo-img${imgLoading ? ' loading' : ''}`}
          onLoad={() => setImgLoading(false)}
          onError={() => { setImgError(true); setImgLoading(false); }}
        />
      </div>
    );
  }

  return (
    <div className="tool-logo" style={logoStyle}>
      <span className="tool-logo-initial" style={brand ? { color: brand.text } : undefined}>
        {initial}
      </span>
    </div>
  );
}

interface ToolCardProps {
  tool: AIToolData;
  onSave?: (id: string, saved: boolean) => void;
  onCompare?: (id: string, added: boolean) => void;
  isSaved?: boolean;
  isCompared?: boolean;
}

export default function ToolCard({ tool, onSave, onCompare, isSaved = false, isCompared = false }: ToolCardProps) {
  const { name, description, category, pricing, ai_score, logo_url, website_url, slug, id } = tool;

  const formattedScore =
    ai_score !== null && ai_score !== undefined ? `${(ai_score / 10).toFixed(1)}/10` : null;

  const toolDetailPath = `/tools/${slug || id}`;

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onSave) onSave(id, !isSaved);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onCompare) onCompare(id, !isCompared);
  };

  return (
    <div className="tool-card">
      {/* Header: logo + name + meta */}
      <div className="tool-card-header">
        <ToolLogo name={name} logoUrl={logo_url} websiteUrl={website_url} />
        <div className="tool-info">
          <h3 className="tool-name">{name}</h3>
          <div className="tool-meta-row">
            <span className="tool-category-pill">{category}</span>
            <span className="tool-pricing-pill">{pricing || 'Free'}</span>
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="tool-description">{description}</p>

      {/* Score + Rating row */}
      <div className="tool-score-row">
        {formattedScore ? (
          <div className="tool-ai-score" title="AI Score is a platform evaluation based on available tool information and criteria.">
            <span className="score-label">AI Score</span>
            <span className="score-value">{formattedScore}</span>
          </div>
        ) : (
          <div className="tool-ai-score">
            <span className="score-label">AI Score</span>
            <span className="score-value unrated">Not rated</span>
          </div>
        )}
        <div className="tool-rating">
          <span className="rating-stars">☆☆☆☆☆</span>
          <span className="rating-text">No ratings yet</span>
        </div>
      </div>

      {/* Actions */}
      <div className="tool-card-actions">
        {onSave && (
          <button
            type="button"
            className={`tc-btn tc-btn-save${isSaved ? ' saved' : ''}`}
            onClick={handleSave}
            aria-label={isSaved ? `Remove ${name} from My Tools` : `Save ${name} to My Tools`}
            title={isSaved ? 'Saved to My Tools' : 'Save to My Tools'}
          >
            {isSaved ? '★' : '☆'}
          </button>
        )}
        {onCompare && (
          <button
            type="button"
            className={`tc-btn tc-btn-compare${isCompared ? ' added' : ''}`}
            onClick={handleCompare}
            aria-label={isCompared ? `Remove ${name} from Compare` : `Add ${name} to Compare`}
            title={isCompared ? 'Added to Compare' : 'Compare'}
          >
            {isCompared ? '✓ Compare' : '+ Compare'}
          </button>
        )}
        <Link
          to={toolDetailPath}
          className="tc-btn tc-btn-details"
          aria-label={`View details for ${name}`}
        >
          View Details
        </Link>
      </div>
    </div>
  );
}
