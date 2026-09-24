import { useState } from 'react';
import Hero from '../components/Hero';
import SupabaseTools from '../components/SupabaseTools';
import RecommendedTools from '../components/RecommendedTools';
import FeaturedTools from '../components/FeaturedTools';
import Categories from '../components/Categories';

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  return (
    <>
      <Hero
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      <SupabaseTools
        searchQuery={searchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />
      <RecommendedTools />
      <FeaturedTools />
      <Categories />
    </>
  );
}
