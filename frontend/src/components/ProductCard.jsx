import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';

function ProductCard({ product }) {
  const { addToCart } = useCart();

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product.id, 1);
  };

  return (
    <Link 
      to={`/products/${product.id}`}
      className="group glass rounded-2xl overflow-hidden card-hover"
    >
      <div className="aspect-square overflow-hidden bg-gray-900">
        <img
          src={product.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
      </div>
      <div className="p-5">
        {product.category && (
          <span className="text-xs font-medium text-primary-400 uppercase tracking-wider">
            {product.category.name}
          </span>
        )}
        <h3 className="text-lg font-semibold text-white mt-1 line-clamp-1 group-hover:text-primary-400 transition-colors">
          {product.name}
        </h3>
        <p className="text-gray-400 text-sm mt-1 line-clamp-2">
          {product.description}
        </p>
        <div className="flex items-center justify-between mt-4">
          <span className="text-2xl font-bold text-white">
            ${parseFloat(product.price).toFixed(2)}
          </span>
          <button
            onClick={handleAddToCart}
            className="p-3 bg-primary-500/10 hover:bg-primary-500 text-primary-400 hover:text-white rounded-xl transition-all duration-300"
            title="Add to cart"
          >
            <ShoppingCart className="w-5 h-5" />
          </button>
        </div>
        {product.stock_quantity < 10 && product.stock_quantity > 0 && (
          <p className="text-amber-400 text-xs mt-2">Only {product.stock_quantity} left!</p>
        )}
        {product.stock_quantity === 0 && (
          <p className="text-red-400 text-xs mt-2">Out of stock</p>
        )}
      </div>
    </Link>
  );
}

export default ProductCard;

