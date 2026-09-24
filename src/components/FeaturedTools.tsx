import ToolCard from './ToolCard';
import type { AIToolData } from '../types';

const featuredTools: AIToolData[] = [
  {
    id: 'feat-1',
    name: 'ChatGPT',
    description: 'Chat with an AI assistant that can answer questions, write content, and help with various tasks.',
    category: 'Writing & Chat',
    pricing: 'Free / $20/mo',
    ai_score: 92,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/ChatGPT_logo.svg/240px-ChatGPT_logo.svg.png',
    website_url: 'https://chatgpt.com',
    features: ['Natural Conversations', 'Drafting & Editing', 'Coding Assistance', 'Task Automation']
  },
  {
    id: 'feat-2',
    name: 'Midjourney',
    description: 'Create stunning images, digital art, and realistic photos from text descriptions.',
    category: 'Image Generation',
    pricing: '$10-60/mo',
    ai_score: 95,
    website_url: 'https://midjourney.com',
    features: ['Photorealistic Images', 'Style Customization', 'High Resolution', 'Creative Variations']
  },
  {
    id: 'feat-3',
    name: 'Grammarly',
    description: 'Check and enhance your writing for grammar, spelling, clarity, and tone improvements.',
    category: 'Writing Assistant',
    pricing: 'Free / $12/mo',
    ai_score: 87,
    website_url: 'https://grammarly.com',
    features: ['Grammar Checking', 'Tone Suggestions', 'Plagiarism Detection', 'Style Enhancement']
  },
  {
    id: 'feat-4',
    name: 'Notion AI',
    description: 'Organize notes, manage projects, and write documents with integrated AI intelligence.',
    category: 'Productivity',
    pricing: '$10/mo',
    ai_score: 84,
    website_url: 'https://notion.so',
    features: ['Doc Summarization', 'Action Item Extraction', 'Brainstorming', 'Translation']
  },
  {
    id: 'feat-5',
    name: 'Runway',
    description: 'Generate, edit, and animate cinematic videos using state-of-the-art AI technology.',
    category: 'Video Editing',
    pricing: '$12-76/mo',
    ai_score: 89,
    website_url: 'https://runwayml.com',
    features: ['Text to Video', 'Motion Brush', 'Video Inpainting', 'Gen-2 Synthesis']
  },
  {
    id: 'feat-6',
    name: 'Copy.ai',
    description: 'Generate marketing copy, social media captions, and business communications in seconds.',
    category: 'Content Creation',
    pricing: 'Free / $36/mo',
    ai_score: 83,
    website_url: 'https://copy.ai',
    features: ['Marketing Copy', 'Blog Outlines', 'Social Posts', 'Workflows']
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
        {featuredTools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </section>
  );
}
