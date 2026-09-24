export type PricingType = 'Free' | 'Free to Try' | 'Paid';

export interface AITool {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  pricing: string;
  pricingType: PricingType;
  aiScore: number;
  easeRating: number;
  qualityRating: number;
  valueRating: number;
  logoEmoji: string;
  gradientBg: string;
  isPopular?: boolean;
  isTrending?: boolean;
  bestFor: string;
  suitableTasks: string[];
}

export interface CategoryItem {
  id: string;
  name: string;
  icon: string;
  description: string;
  count: number;
  exampleTask: string;
}
