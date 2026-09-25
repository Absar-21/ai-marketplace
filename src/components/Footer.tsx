export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-section">
          <h3 className="footer-heading">AI-Hub</h3>
          <p className="footer-text">
            Your guide to finding the perfect AI tool for any task
          </p>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">Explore</h4>
          <ul className="footer-links">
            <li><a href="/">Explore AI</a></li>
            <li><a href="/categories">Categories</a></li>
            <li><a href="/compare">Compare</a></li>
            <li><a href="/my-tools">My Tools</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">For Creators</h4>
          <ul className="footer-links">
            <li><a href="/list-your-tool">List Your Tool</a></li>
            <li><a href="#">About AI Score</a></li>
            <li><a href="#">Guidelines</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-title">About</h4>
          <ul className="footer-links">
            <li><a href="#">About Us</a></li>
            <li><a href="#">Contact</a></li>
            <li><a href="#">Privacy</a></li>
            <li><a href="#">Terms</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 AI-Hub. All rights reserved.</p>
      </div>
    </footer>
  );
}
