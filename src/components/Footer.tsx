export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-section">
          <h3 className="footer-heading">AI Marketplace</h3>
          <p className="footer-text">
            Your guide to finding the perfect AI tool for any task
          </p>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">Explore</h4>
          <ul className="footer-links">
            <li><a href="#">All Tools</a></li>
            <li><a href="#">Categories</a></li>
            <li><a href="#">New Releases</a></li>
            <li><a href="#">Top Rated</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">Resources</h4>
          <ul className="footer-links">
            <li><a href="#">About AI Score</a></li>
            <li><a href="#">How to Compare</a></li>
            <li><a href="#">Blog</a></li>
            <li><a href="#">Help Center</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">Company</h4>
          <ul className="footer-links">
            <li><a href="#">About Us</a></li>
            <li><a href="#">Contact</a></li>
            <li><a href="#">Privacy</a></li>
            <li><a href="#">Terms</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 AI Marketplace. All rights reserved.</p>
      </div>
    </footer>
  );
}
