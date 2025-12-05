import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, X } from 'lucide-react';
import { productsAPI, categoriesAPI } from '../api/client';
import ProductCard from '../components/ProductCard';

function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category_id: searchParams.get('category') || '',
    page: parseInt(searchParams.get('page')) || 1,
  });
  
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    categoriesAPI.list().then(res => setCategories(res.data));
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = {
          page: filters.page,
          page_size: 12,
        };
        if (filters.search) params.search = filters.search;
        if (filters.category_id) params.category_id = filters.category_id;
        
        const response = await productsAPI.list(params);
        setProducts(response.data.items);
        setTotalPages(response.data.total_pages);
      } catch (error) {
        console.error('Failed to fetch products:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchProducts();
    
    // Update URL params
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.category_id) params.set('category', filters.category_id);
    if (filters.page > 1) params.set('page', filters.page);
    setSearchParams(params);
  }, [filters, setSearchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({ search: '', category_id: '', page: 1 });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <h1 className="font-display text-3xl font-bold text-white">Products</h1>
        
        {/* Search Form */}
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="text"
              placeholder="Search products..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="input-field pl-10 w-64"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="p-3 glass rounded-xl text-gray-400 hover:text-white transition-colors md:hidden"
          >
            <Filter className="w-5 h-5" />
          </button>
        </form>
      </div>

      <div className="flex gap-8">
        {/* Filters Sidebar */}
        <aside className={`
          ${showFilters ? 'fixed inset-0 z-50 bg-black/80 md:relative md:bg-transparent' : 'hidden'}
          md:block md:w-64 flex-shrink-0
        `}>
          <div className={`
            ${showFilters ? 'absolute right-0 top-0 h-full w-80 bg-gray-900 p-6' : ''}
            md:relative md:w-auto md:bg-transparent md:p-0
          `}>
            <div className="flex items-center justify-between mb-6 md:hidden">
              <h2 className="font-semibold text-white">Filters</h2>
              <button onClick={() => setShowFilters(false)} className="text-gray-400">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="glass rounded-2xl p-6">
              <h2 className="font-semibold text-white mb-4">Categories</h2>
              <div className="space-y-2">
                <button
                  onClick={() => setFilters(prev => ({ ...prev, category_id: '', page: 1 }))}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    !filters.category_id ? 'bg-primary-500/20 text-primary-400' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  All Categories
                </button>
                {categories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => setFilters(prev => ({ ...prev, category_id: category.id, page: 1 }))}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                      filters.category_id == category.id 
                        ? 'bg-primary-500/20 text-primary-400' 
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
              
              {(filters.search || filters.category_id) && (
                <button
                  onClick={clearFilters}
                  className="w-full mt-6 py-2 text-sm text-gray-400 hover:text-white border border-gray-700 rounded-lg transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <div className="flex-1">
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="glass rounded-2xl animate-pulse">
                  <div className="aspect-square bg-gray-800"></div>
                  <div className="p-5 space-y-3">
                    <div className="h-4 bg-gray-800 rounded w-1/3"></div>
                    <div className="h-5 bg-gray-800 rounded"></div>
                    <div className="h-4 bg-gray-800 rounded w-2/3"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-400 text-lg">No products found</p>
              <button onClick={clearFilters} className="btn-primary mt-4">
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-12">
                  <button
                    onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={filters.page === 1}
                    className="px-4 py-2 glass rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2 text-gray-400">
                    Page {filters.page} of {totalPages}
                  </span>
                  <button
                    onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={filters.page === totalPages}
                    className="px-4 py-2 glass rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Products;

