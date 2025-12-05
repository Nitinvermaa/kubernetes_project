import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Boxes, Shield, Zap } from 'lucide-react';
import { productsAPI, categoriesAPI } from '../api/client';
import ProductCard from '../components/ProductCard';

function Home() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          productsAPI.list({ page_size: 4 }),
          categoriesAPI.list(),
        ]);
        setFeaturedProducts(productsRes.data.items);
        setCategories(categoriesRes.data);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-bg"></div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="text-center">
            <h1 className="font-display text-5xl md:text-7xl font-bold text-white mb-6 animate-fadeIn">
              Shop the Future
              <span className="block text-primary-400">With ShopK8s</span>
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10 animate-fadeIn stagger-1">
              Discover amazing products in our Kubernetes-powered e-commerce platform.
              Built for learning, designed for excellence.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fadeIn stagger-2">
              <Link to="/products" className="btn-primary flex items-center gap-2">
                Browse Products
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a 
                href="https://github.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                View on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Boxes,
                title: 'Kubernetes Native',
                description: 'Deployed on Kubernetes with Helm charts for easy scaling and management.',
              },
              {
                icon: Zap,
                title: 'Fast & Modern',
                description: 'Built with FastAPI and React for lightning-fast performance.',
              },
              {
                icon: Shield,
                title: 'Fully Monitored',
                description: 'Integrated Prometheus and Grafana for real-time observability.',
              },
            ].map((feature, index) => (
              <div 
                key={feature.title}
                className={`glass rounded-2xl p-8 animate-fadeIn stagger-${index + 1}`}
              >
                <div className="w-14 h-14 bg-primary-500/10 rounded-xl flex items-center justify-center mb-6">
                  <feature.icon className="w-7 h-7 text-primary-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                <p className="text-gray-400">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <h2 className="font-display text-3xl font-bold text-white">Shop by Category</h2>
            <Link to="/products" className="text-primary-400 hover:text-primary-300 flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="glass rounded-2xl p-6 animate-pulse">
                  <div className="w-full aspect-square bg-gray-800 rounded-xl mb-4"></div>
                  <div className="h-4 bg-gray-800 rounded"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/products?category=${category.id}`}
                  className="glass rounded-2xl p-6 text-center card-hover group"
                >
                  <div className="w-full aspect-square rounded-xl overflow-hidden mb-4 bg-gray-900">
                    <img
                      src={category.image_url || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400'}
                      alt={category.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <h3 className="font-semibold text-white group-hover:text-primary-400 transition-colors">
                    {category.name}
                  </h3>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <h2 className="font-display text-3xl font-bold text-white">Featured Products</h2>
            <Link to="/products" className="text-primary-400 hover:text-primary-300 flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="glass rounded-2xl animate-pulse">
                  <div className="aspect-square bg-gray-800"></div>
                  <div className="p-5 space-y-3">
                    <div className="h-4 bg-gray-800 rounded w-1/3"></div>
                    <div className="h-5 bg-gray-800 rounded"></div>
                    <div className="h-4 bg-gray-800 rounded w-2/3"></div>
                    <div className="h-8 bg-gray-800 rounded w-1/4"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Home;

