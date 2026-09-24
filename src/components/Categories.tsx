const categories = [
  { name: "Writing & Chat", icon: "✍️", count: 124 },
  { name: "Image Generation", icon: "🎨", count: 89 },
  { name: "Video Editing", icon: "🎬", count: 67 },
  { name: "Productivity", icon: "⚡", count: 156 },
  { name: "Code Assistant", icon: "💻", count: 78 },
  { name: "Voice & Audio", icon: "🎙️", count: 45 },
  { name: "Data Analysis", icon: "📊", count: 92 },
  { name: "Design Tools", icon: "🎯", count: 71 }
];

export default function Categories() {
  return (
    <section className="categories">
      <div className="section-header">
        <h2 className="section-title">Popular Categories</h2>
        <p className="section-subtitle">Browse AI tools by what you need to do</p>
      </div>

      <div className="categories-grid">
        {categories.map((category, index) => (
          <a key={index} href="#" className="category-card">
            <span className="category-icon">{category.icon}</span>
            <span className="category-name">{category.name}</span>
            <span className="category-count">{category.count} tools</span>
          </a>
        ))}
      </div>
    </section>
  );
}
