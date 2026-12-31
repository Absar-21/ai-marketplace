import { Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import ToolDetails from './pages/ToolDetails';
import Compare from './pages/Compare';
import MyTools from './pages/MyTools';
import CategoriesPage from './pages/CategoriesPage';
import ListYourTool from './pages/ListYourTool';
import Login from './pages/Login';
import Signup from './pages/Signup';
import AIDiscovery from './pages/admin/AIDiscovery';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import './App.css';

function App() {
  return (
    <div className="app">
      <Header />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tools/:slug" element={<ToolDetails />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/my-tools" element={<ProtectedRoute><MyTools /></ProtectedRoute>} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/list-your-tool" element={<ListYourTool />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/admin/ai-discovery" element={<AdminRoute><AIDiscovery /></AdminRoute>} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
