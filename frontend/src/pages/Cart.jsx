import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';

function Cart() {
  const { cart, updateCartItem, removeFromCart, loading } = useCart();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="glass rounded-2xl p-6 flex gap-6">
              <div className="w-24 h-24 bg-gray-800 rounded-xl"></div>
              <div className="flex-1 space-y-3">
                <div className="h-5 bg-gray-800 rounded w-1/2"></div>
                <div className="h-4 bg-gray-800 rounded w-1/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <ShoppingBag className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Your cart is empty</h1>
        <p className="text-gray-400 mb-6">Add some products to get started!</p>
        <Link to="/products" className="btn-primary inline-flex items-center gap-2">
          Browse Products
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-3xl font-bold text-white mb-8">Shopping Cart</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="glass rounded-2xl p-6 flex gap-6">
              <Link to={`/products/${item.product.id}`}>
                <img
                  src={item.product.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200'}
                  alt={item.product.name}
                  className="w-24 h-24 object-cover rounded-xl"
                />
              </Link>
              
              <div className="flex-1">
                <div className="flex justify-between">
                  <div>
                    <Link 
                      to={`/products/${item.product.id}`}
                      className="font-semibold text-white hover:text-primary-400 transition-colors"
                    >
                      {item.product.name}
                    </Link>
                    {item.product.category && (
                      <p className="text-sm text-gray-500">{item.product.category.name}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-2 text-gray-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center glass rounded-xl">
                    <button
                      onClick={() => updateCartItem(item.product.id, item.quantity - 1)}
                      className="p-2 text-gray-400 hover:text-white transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-white font-medium">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateCartItem(item.product.id, item.quantity + 1)}
                      disabled={item.quantity >= item.product.stock_quantity}
                      className="p-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="font-semibold text-white">
                    ${(parseFloat(item.product.price) * item.quantity).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="glass rounded-2xl p-6 sticky top-24">
            <h2 className="font-semibold text-white text-lg mb-4">Order Summary</h2>
            
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal ({cart.total_items} items)</span>
                <span>${parseFloat(cart.total_amount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Shipping</span>
                <span className="text-primary-400">Free</span>
              </div>
              <div className="border-t border-gray-700 pt-3">
                <div className="flex justify-between text-white font-semibold text-lg">
                  <span>Total</span>
                  <span>${parseFloat(cart.total_amount).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <Link to="/checkout" className="btn-primary w-full flex items-center justify-center gap-2">
              Proceed to Checkout
              <ArrowRight className="w-5 h-5" />
            </Link>
            
            <Link 
              to="/products" 
              className="block text-center text-gray-400 hover:text-white mt-4 text-sm transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cart;

