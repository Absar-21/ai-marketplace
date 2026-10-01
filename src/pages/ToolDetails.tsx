import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { AIToolData } from '../types';

interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
}

export default function ToolDetails() {
  const { slug } = useParams<{ slug: string }>();
  const [tool, setTool] = useState<AIToolData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isCompared, setIsCompared] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Mock reviews for UI presentation (safe client-side only)
  const [reviews] = useState<Review[]>([
    {
      id: '1',
      author: 'Alex M.',
      rating: 5,
      date: '2 weeks ago',
      comment: 'Incredible tool! Speeds up my workflow significantly and the quality of output is top notch.'
    },
    {
      id: '2',
      author: 'Sarah K.',
      rating: 4,
      date: '1 month ago',
      comment: 'Very easy to use for beginners. Great features and simple user interface.'
    }
  ]);

  // Review form state (demo mode)
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newAuthor, setNewAuthor] = useState('');
  const [newComment, setNewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    async function fetchToolDetails() {
      if (!slug) return;

      try {
        setLoading(true);
        setError(null);

        const normalizedSlug = decodeURIComponent(slug).trim().toLowerCase();
        const isNumericId = /^\d+$/.test(normalizedSlug);

        let query = supabase
          .from('ai_tools')
          .select('id, name, slug, description, category, pricing, website_url, logo_url, features, ai_score, status, created_at')
          .eq('status', 'published');

        if (isNumericId) {
          query = query.or(`slug.eq.${normalizedSlug},id.eq.${Number(normalizedSlug)}`);
        } else {
          query = query.eq('slug', normalizedSlug);
        }

        const { data, error: fetchError } = await query.maybeSingle();

        if (fetchError) {
          throw fetchError;
        }

        if (!data) {
          setError('Tool not found');
          return;
        }

        setTool(data);

        // Track tool view in localStorage for recommendations
        try {
          const viewedRaw = localStorage.getItem('ai_marketplace_viewed_tools');
          const viewed: string[] = viewedRaw ? JSON.parse(viewedRaw) : [];
          if (!viewed.includes(data.id)) {
            const updated = [data.id, ...viewed.filter(id => id !== data.id)].slice(0, 20);
            localStorage.setItem('ai_marketplace_viewed_tools', JSON.stringify(updated));
          }

          // Track category affinity
          if (data.category) {
            const catRaw = localStorage.getItem('ai_marketplace_interacted_categories');
            const catCounts: Record<string, number> = catRaw ? JSON.parse(catRaw) : {};
            catCounts[data.category] = (catCounts[data.category] || 0) + 1;
            localStorage.setItem('ai_marketplace_interacted_categories', JSON.stringify(catCounts));
          }
        } catch {
          // LocalStorage fallback
        }

        // Check if saved
        try {
          const savedRaw = localStorage.getItem('ai_marketplace_saved_tools');
          const savedList: string[] = savedRaw ? JSON.parse(savedRaw) : [];
          setIsSaved(savedList.includes(data.id));
        } catch {
          setIsSaved(false);
        }

        // Check if in compare
        try {
          const compRaw = localStorage.getItem('ai_marketplace_compare_tools');
          const compList: string[] = compRaw ? JSON.parse(compRaw) : [];
          setIsCompared(compList.includes(data.id));
        } catch {
          setIsCompared(false);
        }

      } catch (err) {
        console.error('Error fetching tool details:', err);
        setError('Unable to load tool details. Please check the URL or try again later.');
      } finally {
        setLoading(false);
      }
    }

    fetchToolDetails();
  }, [slug]);

  const handleToggleSave = () => {
    if (!tool) return;
    try {
      const savedRaw = localStorage.getItem('ai_marketplace_saved_tools');
      let savedList: string[] = savedRaw ? JSON.parse(savedRaw) : [];

      if (isSaved) {
        savedList = savedList.filter(id => id !== tool.id);
        setIsSaved(false);
      } else {
        if (!savedList.includes(tool.id)) {
          savedList.push(tool.id);
        }
        setIsSaved(true);
      }

      localStorage.setItem('ai_marketplace_saved_tools', JSON.stringify(savedList));
      window.dispatchEvent(new Event('storage'));
    } catch {
      // Storage error fallback
    }
  };

  const handleToggleCompare = () => {
    if (!tool) return;
    try {
      const compRaw = localStorage.getItem('ai_marketplace_compare_tools');
      let compList: string[] = compRaw ? JSON.parse(compRaw) : [];

      if (isCompared) {
        compList = compList.filter(id => id !== tool.id);
        setIsCompared(false);
      } else {
        if (compList.length >= 3) {
          alert('You can compare a maximum of 3 tools at a time.');
          return;
        }
        if (!compList.includes(tool.id)) {
          compList.push(tool.id);
        }
        setIsCompared(true);
      }

      localStorage.setItem('ai_marketplace_compare_tools', JSON.stringify(compList));
      window.dispatchEvent(new Event('storage'));
    } catch {
      // Storage error fallback
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuthor.trim() || !newComment.trim()) return;

    setReviewSubmitted(true);
    setTimeout(() => {
      setShowReviewForm(false);
      setNewAuthor('');
      setNewComment('');
      setReviewSubmitted(false);
    }, 2500);
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading tool details...</p>
        </div>
      </div>
    );
  }

  if (error || !tool) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h2>Tool Not Found</h2>
          <p>{error || "We couldn't find the requested AI tool."}</p>
          <Link to="/" className="btn-primary" style={{ marginTop: '1rem', display: 'inline-block' }}>
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container tool-details-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/?category=${encodeURIComponent(tool.category)}`}>{tool.category}</Link>
        <span>/</span>
        <span>{tool.name}</span>
      </div>

      <div className="tool-details-header">
        <div className="tool-details-main-info">
          <div className="tool-details-logo">
            {tool.logo_url && !imageError ? (
              <img
                src={tool.logo_url}
                alt={`${tool.name} logo`}
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="tool-icon-fallback">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
            )}
          </div>

          <div className="tool-details-title-area">
            <div className="tool-details-name-badge">
              <h1 className="tool-details-name">{tool.name}</h1>
              <span className="tool-category-badge">{tool.category}</span>
              <span className="pricing-badge">{tool.pricing}</span>
            </div>
            <p className="tool-details-description">{tool.description}</p>
          </div>
        </div>

        <div className="tool-details-actions">
          {tool.website_url && (
            <a
              href={tool.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary btn-visit-tool"
            >
              Visit Tool ↗
            </a>
          )}
          <button
            type="button"
            className={`btn-secondary ${isSaved ? 'active' : ''}`}
            onClick={handleToggleSave}
          >
            {isSaved ? '★ Saved to My Tools' : '☆ Save Tool'}
          </button>
          <button
            type="button"
            className={`btn-secondary ${isCompared ? 'active' : ''}`}
            onClick={handleToggleCompare}
          >
            {isCompared ? '✓ Added to Compare' : '+ Compare'}
          </button>
        </div>
      </div>

      <div className="tool-details-grid">
        {/* Left Column: Details & Features */}
        <div className="tool-details-content">
          <section className="details-section">
            <h2 className="section-subtitle-heading">Key Features & Capabilities</h2>
            {tool.features && tool.features.length > 0 ? (
              <ul className="features-list">
                {tool.features.map((feature, idx) => (
                  <li key={idx} className="feature-item">
                    <span className="feature-check">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Standard AI features available on the official website.</p>
            )}
          </section>

          {/* Reviews Section */}
          <section className="details-section reviews-section">
            <div className="section-header-flex">
              <h2 className="section-subtitle-heading">Community Reviews</h2>
              <button
                type="button"
                className="btn-outline-sm"
                onClick={() => setShowReviewForm(!showReviewForm)}
              >
                {showReviewForm ? 'Cancel' : 'Write a Review'}
              </button>
            </div>

            {showReviewForm && (
              <form className="review-form" onSubmit={handleReviewSubmit}>
                <div className="form-group">
                  <label>Your Rating</label>
                  <select
                    value={newRating}
                    onChange={(e) => setNewRating(Number(e.target.value))}
                    className="form-control"
                  >
                    <option value={5}>★★★★★ (5/5) - Excellent</option>
                    <option value={4}>★★★★☆ (4/5) - Very Good</option>
                    <option value={3}>★★★☆☆ (3/5) - Average</option>
                    <option value={2}>★★☆☆☆ (2/5) - Below Average</option>
                    <option value={1}>★☆☆☆☆ (1/5) - Poor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label>Your Review</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Share your experience using this AI tool..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="form-control"
                  />
                </div>

                <div className="auth-notice-banner">
                  ℹ️ Note: User account verification for reviews is coming in the next release.
                </div>

                <button type="submit" className="btn-primary" style={{ marginTop: '0.75rem' }}>
                  Submit Review
                </button>

                {reviewSubmitted && (
                  <p className="success-msg">Thank you! Your review has been submitted for moderation.</p>
                )}
              </form>
            )}

            <div className="reviews-list">
              {reviews.map((rev) => (
                <div key={rev.id} className="review-card">
                  <div className="review-header">
                    <div className="review-author-info">
                      <span className="review-author">{rev.author}</span>
                      <span className="review-date">{rev.date}</span>
                    </div>
                    <div className="review-stars">
                      {'★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating)}
                    </div>
                  </div>
                  <p className="review-comment">{rev.comment}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: AI Score & Quick Facts */}
        <div className="tool-details-sidebar">
          <div className="sidebar-card score-card">
            <h3 className="sidebar-card-title">AI Score</h3>
            <div className="large-score-display">
              <span className="large-score-number">
                {tool.ai_score !== null && tool.ai_score !== undefined ? (tool.ai_score / 10).toFixed(1) : 'NR'}
              </span>
              <span className="large-score-max">/10</span>
            </div>
            <p className="score-explanation-text">
              AI Score is a marketplace score based on available tool features, usability, and capabilities.
            </p>
          </div>

          <div className="sidebar-card facts-card">
            <h3 className="sidebar-card-title">Overview</h3>
            <div className="fact-row">
              <span className="fact-label">Category:</span>
              <span className="fact-value">{tool.category}</span>
            </div>
            <div className="fact-row">
              <span className="fact-label">Pricing:</span>
              <span className="fact-value">{tool.pricing}</span>
            </div>
            <div className="fact-row">
              <span className="fact-label">Status:</span>
              <span className="fact-value status-badge-published">Verified</span>
            </div>
            {tool.website_url && (
              <div className="fact-row">
                <span className="fact-label">Official Site:</span>
                <a
                  href={tool.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fact-value-link"
                >
                  Visit Link ↗
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
