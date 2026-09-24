interface HeaderProps {}

export default function Header({}: HeaderProps) {
  return (
    <header className="header">
      <div className="header-content">
        <div className="header-left">
          <h1 className="logo">AI Marketplace</h1>
        </div>
        <nav className="header-nav">
          <a href="#" className="nav-link">Explore</a>
          <a href="#" className="nav-link">Compare</a>
          <a href="#" className="nav-link">My Tools</a>
        </nav>
        <div className="header-search">
          <input
            type="search"
            placeholder="Search AI tools..."
            className="search-input"
          />
        </div>
      </div>
    </header>
  );
}
