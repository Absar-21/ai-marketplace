import { useState } from 'react';

export default function ListYourTool() {
  const [formData, setFormData] = useState({
    toolName: '',
    description: '',
    category: 'Chat',
    pricing: 'Freemium',
    websiteUrl: '',
    logoUrl: '',
    features: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    // Demo mode: simulate submission (safe placeholder)
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      // Reset form
      setFormData({
        toolName: '',
        description: '',
        category: 'Chat',
        pricing: 'Freemium',
        websiteUrl: '',
        logoUrl: '',
        features: ''
      });

      // Auto-hide success message after 5 seconds
      setTimeout(() => {
        setSubmitted(false);
      }, 5000);
    }, 1500);
  };

  return (
    <div className="page-container list-tool-page">
      <div className="section-header">
        <h1 className="section-title">List Your AI Tool</h1>
        <p className="section-subtitle">
          Submit your AI tool to be featured in the marketplace and reach thousands of users looking for solutions.
        </p>
      </div>

      <div className="list-tool-form-container">
        <form className="list-tool-form" onSubmit={handleSubmit}>
          <div className="form-section">
            <h2 className="form-section-title">Basic Information</h2>

            <div className="form-group">
              <label htmlFor="toolName" className="form-label">
                Tool Name <span className="required">*</span>
              </label>
              <input
                type="text"
                id="toolName"
                name="toolName"
                required
                placeholder="e.g. ChatGPT, Midjourney, GitHub Copilot"
                value={formData.toolName}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label htmlFor="description" className="form-label">
                Description <span className="required">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                required
                rows={4}
                placeholder="Describe what your AI tool does and what problems it solves..."
                value={formData.description}
                onChange={handleChange}
                className="form-control"
              />
              <small className="form-hint">Write a clear and concise description (minimum 50 characters)</small>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category" className="form-label">
                  Category <span className="required">*</span>
                </label>
                <select
                  id="category"
                  name="category"
                  required
                  value={formData.category}
                  onChange={handleChange}
                  className="form-control"
                >
                  <option value="Chat">Chat</option>
                  <option value="Image Generation">Image Generation</option>
                  <option value="Video">Video</option>
                  <option value="Audio">Audio</option>
                  <option value="Music">Music</option>
                  <option value="Writing">Writing</option>
                  <option value="Coding">Coding</option>
                  <option value="Research">Research</option>
                  <option value="Productivity">Productivity</option>
                  <option value="Presentations">Presentations</option>
                  <option value="Design">Design</option>
                  <option value="Translation">Translation</option>
                  <option value="Data Analysis">Data Analysis</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="pricing" className="form-label">
                  Pricing Model <span className="required">*</span>
                </label>
                <select
                  id="pricing"
                  name="pricing"
                  required
                  value={formData.pricing}
                  onChange={handleChange}
                  className="form-control"
                >
                  <option value="Free">Free</option>
                  <option value="Freemium">Freemium</option>
                  <option value="Paid">Paid</option>
                  <option value="Subscription">Subscription</option>
                  <option value="Pay per use">Pay per use</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h2 className="form-section-title">Links & Assets</h2>

            <div className="form-group">
              <label htmlFor="websiteUrl" className="form-label">
                Website URL <span className="required">*</span>
              </label>
              <input
                type="url"
                id="websiteUrl"
                name="websiteUrl"
                required
                placeholder="https://example.com"
                value={formData.websiteUrl}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label htmlFor="logoUrl" className="form-label">
                Logo URL <span className="text-muted">(Optional)</span>
              </label>
              <input
                type="url"
                id="logoUrl"
                name="logoUrl"
                placeholder="https://example.com/logo.png"
                value={formData.logoUrl}
                onChange={handleChange}
                className="form-control"
              />
              <small className="form-hint">Direct link to your tool's logo (PNG, JPG, or SVG)</small>
            </div>
          </div>

          <div className="form-section">
            <h2 className="form-section-title">Features</h2>

            <div className="form-group">
              <label htmlFor="features" className="form-label">
                Key Features <span className="text-muted">(Optional)</span>
              </label>
              <textarea
                id="features"
                name="features"
                rows={4}
                placeholder="Enter one feature per line, e.g.:&#10;Real-time collaboration&#10;Multi-language support&#10;API integration"
                value={formData.features}
                onChange={handleChange}
                className="form-control"
              />
              <small className="form-hint">List your tool's key features, one per line</small>
            </div>
          </div>

          <div className="form-notice-box">
            <strong>📝 Submission Review Process</strong>
            <p>
              All tool submissions are reviewed by our team before being published to ensure quality and accuracy.
              You'll receive a confirmation email once your submission is approved (typically within 2-3 business days).
            </p>
            <p style={{ marginTop: '0.5rem' }}>
              <strong>Note:</strong> This is a demo form. Full authentication and submission infrastructure will be
              available in the next release.
            </p>
          </div>

          {submitted && (
            <div className="success-message-banner">
              ✅ Thank you! Your tool submission has been received and is under review. We'll notify you once it's approved.
            </div>
          )}

          <div className="form-actions">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary btn-lg"
            >
              {submitting ? 'Submitting...' : 'Submit for Review'}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                if (window.confirm('Are you sure you want to clear the form?')) {
                  setFormData({
                    toolName: '',
                    description: '',
                    category: 'Chat',
                    pricing: 'Freemium',
                    websiteUrl: '',
                    logoUrl: '',
                    features: ''
                  });
                }
              }}
            >
              Clear Form
            </button>
          </div>
        </form>

        <div className="list-tool-sidebar">
          <div className="sidebar-card">
            <h3>Why List Your Tool?</h3>
            <ul className="benefits-list">
              <li>✓ Reach thousands of potential users</li>
              <li>✓ Get featured in search results</li>
              <li>✓ Build credibility with AI Score</li>
              <li>✓ Connect with your target audience</li>
              <li>✓ Free listing with premium options</li>
            </ul>
          </div>

          <div className="sidebar-card">
            <h3>Submission Guidelines</h3>
            <ul className="guidelines-list">
              <li>• Provide accurate and up-to-date information</li>
              <li>• Use a clear, professional tool description</li>
              <li>• Include a working website link</li>
              <li>• List genuine features and capabilities</li>
              <li>• Ensure your logo is publicly accessible</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
