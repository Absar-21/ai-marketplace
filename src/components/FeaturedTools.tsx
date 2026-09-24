import ToolCard from './ToolCard';

const featuredTools = [
  {
    name: "ChatGPT",
    description: "Chat with an AI assistant that can answer questions, write content, and help with various tasks",
    category: "Writing & Chat",
    pricing: "Free / $20/mo",
    aiScore: 9.2,
    logo: "💬"
  },
  {
    name: "Midjourney",
    description: "Create stunning images and artwork from text descriptions",
    category: "Image Generation",
    pricing: "$10-60/mo",
    aiScore: 9.5,
    logo: "🎨"
  },
  {
    name: "Grammarly",
    description: "Check your writing for grammar, spelling, and style improvements",
    category: "Writing Assistant",
    pricing: "Free / $12/mo",
    aiScore: 8.7,
    logo: "✍️"
  },
  {
    name: "Notion AI",
    description: "Organize notes, tasks, and documents with AI-powered assistance",
    category: "Productivity",
    pricing: "$10/mo",
    aiScore: 8.4,
    logo: "📝"
  },
  {
    name: "Runway",
    description: "Edit and generate videos using AI technology",
    category: "Video Editing",
    pricing: "$12-76/mo",
    aiScore: 8.9,
    logo: "🎬"
  },
  {
    name: "Copy.ai",
    description: "Generate marketing copy, social media posts, and business content",
    category: "Content Creation",
    pricing: "Free / $36/mo",
    aiScore: 8.3,
    logo: "📄"
  }
];

export default function FeaturedTools() {
  return (
    <section className="featured-tools">
      <div className="section-header">
        <h2 className="section-title">Featured AI Tools</h2>
        <p className="section-subtitle">Top-rated tools trusted by millions of users</p>
      </div>

      <div className="tools-grid">
        {featuredTools.map((tool, index) => (
          <ToolCard key={index} {...tool} />
        ))}
      </div>
    </section>
  );
}
