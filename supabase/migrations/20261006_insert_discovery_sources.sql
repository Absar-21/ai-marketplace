-- Insert initial discovery sources
-- Run this after creating the tables

INSERT INTO ai_discovery_sources (source_type, name, config, enabled) VALUES
  ('github', 'GitHub AI Tools', '{
    "categories": [
      "ai assistant",
      "ai productivity",
      "ai image generation",
      "ai code assistant",
      "ai writing",
      "ai video"
    ],
    "min_stars": 5000,
    "max_results_per_category": 10
  }', true),
  ('rss', 'Product Hunt AI', '{
    "feed_url": "https://www.producthunt.com/topics/artificial-intelligence.rss",
    "max_items": 20
  }', false),
  ('huggingface', 'HuggingFace Spaces', '{
    "categories": ["image", "text", "audio"],
    "min_likes": 1000
  }', false);
