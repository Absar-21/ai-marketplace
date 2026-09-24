import { detectIntent, calculateRelevance } from './searchIntent';
import type { AIToolData } from '../types';

/**
 * Test queries from requirements:
 * 1. "I want to make a birthday invitation" -> Design / Image Generation
 * 2. "I want to create a video" -> Video
 * 3. "I need help writing an email" -> Writing
 * 4. "I want to build a website" -> Coding
 * 5. "I want to generate an AI voice" -> Audio
 */

// Sample test tools representing different categories
const sampleTools: AIToolData[] = [
  {
    id: '1',
    name: 'Canva AI',
    description: 'Design birthday invitations, social media graphics, and marketing materials with AI templates.',
    category: 'Design',
    pricing: 'Freemium',
    ai_score: 92,
    features: ['Invitation templates', 'Poster maker', 'Card design', 'Graphic design']
  },
  {
    id: '2',
    name: 'Midjourney',
    description: 'Generate stunning images, artwork, and visual designs from text descriptions.',
    category: 'Image Generation',
    pricing: 'Paid',
    ai_score: 95,
    features: ['Text to image', 'Art generation', 'Photo creation']
  },
  {
    id: '3',
    name: 'Runway Gen-2',
    description: 'Generate and edit videos using AI. Create video clips from text prompts.',
    category: 'Video',
    pricing: 'Freemium',
    ai_score: 88,
    features: ['Text to video', 'Video editing', 'Animation']
  },
  {
    id: '4',
    name: 'Jasper AI',
    description: 'Write marketing copy, emails, blog posts, and articles with advanced AI writing assistance.',
    category: 'Writing',
    pricing: 'Paid',
    ai_score: 90,
    features: ['Email writer', 'Blog post generator', 'Content rewriting']
  },
  {
    id: '5',
    name: 'GitHub Copilot',
    description: 'AI pair programmer to help you write code, build websites, and fix bugs faster.',
    category: 'Coding',
    pricing: 'Paid',
    ai_score: 94,
    features: ['Code completion', 'Website building', 'Bug fixing', 'Multi-language support']
  },
  {
    id: '6',
    name: 'ElevenLabs',
    description: 'Generate realistic AI voices and speech. Natural text-to-speech with emotion control.',
    category: 'Audio',
    pricing: 'Freemium',
    ai_score: 93,
    features: ['Text to speech', 'Voice generation', 'Voice cloning']
  },
  {
    id: '7',
    name: 'Tome',
    description: 'Create engaging presentations, slide decks, and pitch decks with AI.',
    category: 'Presentations',
    pricing: 'Freemium',
    ai_score: 87,
    features: ['Slide generation', 'Pitch decks', 'Visual storytelling']
  },
  {
    id: '8',
    name: 'Suno AI',
    description: 'Create original music, songs, and melodies from simple text descriptions.',
    category: 'Music',
    pricing: 'Freemium',
    ai_score: 89,
    features: ['Song generation', 'Music composition', 'Vocals and beats']
  },
  {
    id: '9',
    name: 'Consensus',
    description: 'Search scientific research papers and get evidence-based answers to questions.',
    category: 'Research',
    pricing: 'Freemium',
    ai_score: 86,
    features: ['Academic papers', 'Scientific search', 'Literature review']
  }
];

export function runSearchIntentTests(): { query: string; matchedCategories: string[]; topTools: string[]; passed: boolean }[] {
  const testCases = [
    {
      query: 'I want to make a birthday invitation',
      expectedCategories: ['Design', 'Image Generation'],
      expectedTopTool: 'Canva AI'
    },
    {
      query: 'I want to create a video',
      expectedCategories: ['Video'],
      expectedTopTool: 'Runway Gen-2'
    },
    {
      query: 'I need help writing an email',
      expectedCategories: ['Writing', 'Copywriting'],
      expectedTopTool: 'Jasper AI'
    },
    {
      query: 'I want to build a website',
      expectedCategories: ['Coding', 'Developer Tools'],
      expectedTopTool: 'GitHub Copilot'
    },
    {
      query: 'I want to generate an AI voice',
      expectedCategories: ['Audio'],
      expectedTopTool: 'ElevenLabs'
    },
    {
      query: 'create slides for my presentation',
      expectedCategories: ['Presentations'],
      expectedTopTool: 'Tome'
    },
    {
      query: 'make a song with lyrics',
      expectedCategories: ['Music'],
      expectedTopTool: 'Suno AI'
    },
    {
      query: 'find scientific research papers',
      expectedCategories: ['Research'],
      expectedTopTool: 'Consensus'
    }
  ];

  return testCases.map(tc => {
    const intent = detectIntent(tc.query);

    // Calculate relevance for all sample tools
    const ranked = sampleTools
      .map(tool => ({
        tool,
        score: calculateRelevance(tool, intent)
      }))
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score);

    const topTools = ranked.slice(0, 3).map(r => r.tool.name);

    // Check if expected categories intersect with detected categories
    const categoryMatched = tc.expectedCategories.some(expected =>
      intent.categories.includes(expected)
    );

    // Check if expected top tool is in top 3
    const toolMatched = topTools.includes(tc.expectedTopTool);

    return {
      query: tc.query,
      matchedCategories: intent.categories,
      topTools,
      passed: categoryMatched && toolMatched
    };
  });
}
