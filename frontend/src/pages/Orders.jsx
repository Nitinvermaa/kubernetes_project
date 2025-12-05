import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronDown, ChevronUp, Clock, CheckCircle, XCircle, Truck } from 'lucide-react';
import { ordersAPI } from '../api/client';

const statusConfig = {
  pending: { icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  confirmed: { icon: CheckCircle, color: 'text-blue-400', bg: 'bg-blue-400/10' },
  processing: { icon: Package, color: 'text-purple-400', bg: 'bg-purple-400/10' },
  shipped: { icon: Truck, color: 'text-cyan-400', bg: 'bg-cyan-400/10' },
  delivered: { icon: CheckCircle, color: 'text-primary-400', bg: 'bg-primary-400/10' },
  cancelled: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-400/10' },
};

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await ordersAPI.list({ page_size: 20 });
        setOrders(response.data.items);
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const handleCancel = async (orderId) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    
    try {
      await ordersAPI.cancel(orderId);
      setOrders(orders.map(order => 
        order.id === orderId ? { ...order, status: 'cancelled' } : order
      ));
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to cancel order');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="glass rounded-2xl p-6 h-32"></div>
          ))}
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <Package className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">No orders yet</h1>
        <p className="text-gray-400 mb-6">Start shopping to see your orders here!</p>
        <Link to="/products" className="btn-primary">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-3xl font-bold text-white mb-8">My Orders</h1>

      <div className="space-y-4">
        {orders.map((order) => {
          const status = statusConfig[order.status] || statusConfig.pending;
          const StatusIcon = status.icon;
          const isExpanded = expandedOrder === order.id;

          return (
            <div key={order.id} className="glass rounded-2xl overflow-hidden">
              {/* Order Header */}
              <button
                onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                className="w-full p-6 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${status.bg}`}>
                    <StatusIcon className={`w-6 h-6 ${status.color}`} />
                  </div>
                  <div>
                    <p className="text-white font-semibold">Order #{order.id}</p>
                    <p className="text-gray-500 text-sm">
                      {new Date(order.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-white font-semibold">
                      ${parseFloat(order.total_amount).toFixed(2)}
                    </p>
                    <p className={`text-sm capitalize ${status.color}`}>
                      {order.status}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-gray-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-500" />
                  )}
                </div>
              </button>

              {/* Order Details */}
              {isExpanded && (
                <div className="px-6 pb-6 border-t border-gray-800">
                  <div className="pt-6 space-y-4">
                    {/* Items */}
                    <div className="space-y-3">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-4">
                          <img
                            src={item.product?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100'}
                            alt={item.product?.name}
                            className="w-14 h-14 object-cover rounded-lg"
                          />
                          <div className="flex-1">
                            <p className="text-white text-sm">{item.product?.name}</p>
                            <p className="text-gray-500 text-sm">
                              Qty: {item.quantity} × ${parseFloat(item.unit_price).toFixed(2)}
                            </p>
                          </div>
                          <span className="text-white font-medium">
                            ${(item.quantity * parseFloat(item.unit_price)).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Shipping Address */}
                    {order.shipping_address && (
                      <div className="pt-4 border-t border-gray-800">
                        <p className="text-gray-500 text-sm mb-1">Shipping Address</p>
                        <p className="text-white text-sm">{order.shipping_address}</p>
                      </div>
                    )}

                    {/* Actions */}
                    {order.status === 'pending' && (
                      <div className="pt-4 border-t border-gray-800">
                        <button
                          onClick={() => handleCancel(order.id)}
                          className="text-red-400 hover:text-red-300 text-sm transition-colors"
                        >
                          Cancel Order
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Orders;

