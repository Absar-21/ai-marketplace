interface ToolCardProps {
  name: string;
  description: string;
  category: string;
  pricing: string;
  aiScore: number;
  logo: string;
}

export default function ToolCard({
  name,
  description,
  category,
  pricing,
  aiScore,
  logo
}: ToolCardProps) {
  return (
    <div className="tool-card">
      <div className="tool-card-header">
        <div className="tool-logo">{logo}</div>
        <div className="tool-info">
          <h3 className="tool-name">{name}</h3>
          <span className="tool-category">{category}</span>
        </div>
      </div>

      <p className="tool-description">{description}</p>

      <div className="tool-meta">
        <div className="tool-pricing">
          <span className="meta-label">Pricing:</span>
          <span className="meta-value">{pricing}</span>
        </div>
        <div className="tool-score">
          <span className="meta-label">AI Score:</span>
          <span className="score-badge">{aiScore}/10</span>
        </div>
      </div>

      <div className="tool-actions">
        <button className="btn-compare">Compare</button>
        <button className="btn-save">Save</button>
      </div>
    </div>
  );
}
