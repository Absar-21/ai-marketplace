interface HeroProps {}

export default function Hero({}: HeroProps) {
  const exampleSearches = [
    "Make a birthday invitation",
    "Write a resume",
    "Create a logo",
    "Edit photos"
  ];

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
            placeholder="What do you want to do?"
            className="hero-search-input"
          />
          <button className="hero-search-button">Search</button>
        </div>

        <div className="example-searches">
          <span className="example-label">Try:</span>
          {exampleSearches.map((search, index) => (
            <button key={index} className="example-chip">
              {search}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
