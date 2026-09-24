interface HeroProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function Hero({ searchQuery, onSearchChange }: HeroProps) {
  const exampleSearches = [
    "Make a birthday invitation",
    "Write a resume",
    "Create a logo",
    "Edit photos",
    "Generate code",
    "Write an article"
  ];

  const handleExampleClick = (search: string) => {
    onSearchChange(search);
  };

  const handleClear = () => {
    onSearchChange('');
  };

  return (
    <section className="hero">
      <div className="hero-content">
        <h1 className="hero-title">Find the Right AI Tool for Any Task</h1>
        <p className="hero-subtitle">
          Discover, compare, and choose from hundreds of AI tools to get your work done faster
        </p>

        <div className="hero-search">
          <input
            type="text"
            placeholder="What do you want to create or do?"
            className="hero-search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              className="hero-search-clear"
              onClick={handleClear}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
          <button className="hero-search-button">Search</button>
        </div>

        <div className="example-searches">
          <span className="example-label">Try:</span>
          {exampleSearches.map((search, index) => (
            <button
              key={index}
              className="example-chip"
              onClick={() => handleExampleClick(search)}
            >
              {search}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
