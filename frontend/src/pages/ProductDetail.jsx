import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Minus, Plus, Package } from 'lucide-react';
import { productsAPI } from '../api/client';
import { useCart } from '../context/CartContext';

function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await productsAPI.get(id);
        setProduct(response.data);
      } catch (error) {
        console.error('Failed to fetch product:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = () => {
    addToCart(product.id, quantity);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-2 gap-12 animate-pulse">
          <div className="aspect-square bg-gray-800 rounded-2xl"></div>
          <div className="space-y-4">
            <div className="h-4 bg-gray-800 rounded w-1/4"></div>
            <div className="h-8 bg-gray-800 rounded w-3/4"></div>
            <div className="h-4 bg-gray-800 rounded"></div>
            <div className="h-4 bg-gray-800 rounded w-2/3"></div>
            <div className="h-10 bg-gray-800 rounded w-1/3 mt-8"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <Package className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Product Not Found</h1>
        <p className="text-gray-400 mb-6">The product you're looking for doesn't exist.</p>
        <Link to="/products" className="btn-primary">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Back Button */}
      <Link 
        to="/products" 
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Products
      </Link>

      <div className="grid md:grid-cols-2 gap-12">
        {/* Product Image */}
        <div className="glass rounded-2xl overflow-hidden">
          <img
            src={product.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
            alt={product.name}
            className="w-full aspect-square object-cover"
          />
        </div>

        {/* Product Info */}
        <div>
          {product.category && (
            <span className="text-sm font-medium text-primary-400 uppercase tracking-wider">
              {product.category.name}
            </span>
          )}
          
          <h1 className="text-4xl font-display font-bold text-white mt-2 mb-4">
            {product.name}
          </h1>
          
          <p className="text-gray-400 text-lg mb-6">
            {product.description}
          </p>
          
          <div className="flex items-baseline gap-4 mb-8">
            <span className="text-4xl font-bold text-white">
              ${parseFloat(product.price).toFixed(2)}
            </span>
            {product.stock_quantity > 0 ? (
              <span className="text-primary-400 text-sm">
                {product.stock_quantity} in stock
              </span>
            ) : (
              <span className="text-red-400 text-sm">Out of stock</span>
            )}
          </div>

          {/* Quantity Selector */}
          {product.stock_quantity > 0 && (
            <div className="mb-8">
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Quantity
              </label>
              <div className="flex items-center gap-4">
                <div className="flex items-center glass rounded-xl">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-3 text-gray-400 hover:text-white transition-colors"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="w-12 text-center text-white font-semibold">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                    className="p-3 text-gray-400 hover:text-white transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Add to Cart Button */}
          <button
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0}
            className="btn-primary w-full sm:w-auto flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="w-5 h-5" />
            Add to Cart
          </button>

          {/* Product Details */}
          <div className="mt-12 glass rounded-2xl p-6">
            <h3 className="font-semibold text-white mb-4">Product Details</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-400">SKU</dt>
                <dd className="text-white">PROD-{product.id.toString().padStart(6, '0')}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-400">Category</dt>
                <dd className="text-white">{product.category?.name || 'Uncategorized'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-400">Availability</dt>
                <dd className={product.stock_quantity > 0 ? 'text-primary-400' : 'text-red-400'}>
                  {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;

