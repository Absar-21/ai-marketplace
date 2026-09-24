import Header from './components/Header';
import Hero from './components/Hero';
import FeaturedTools from './components/FeaturedTools';
import Categories from './components/Categories';
import Footer from './components/Footer';
import './App.css';

function App() {
  return (
    <div className="app">
      <Header />
      <main className="main-content">
        <Hero />
        <FeaturedTools />
        <Categories />
      </main>
      <Footer />
    </div>
  );
}

export default App;
