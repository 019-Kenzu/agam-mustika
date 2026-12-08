import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import OrderSummary from '../components/OrderSummary';
import OrderTracking from '../components/OrderTracking';
import {
  getLastOrderId,
  getOrderById,
  updateOrderProgress,
} from '../services/orderService';
import { getSocket } from '../services/socket';
import { formatOrderDate } from '../utils/format';

export default function Tracking() {
  const { orderId: paramOrderId } = useParams();
  const targetOrderId = paramOrderId || getLastOrderId();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!targetOrderId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const found = await getOrderById(targetOrderId);
      if (active) {
        setOrder(found);
        setLoading(false);
      }
    }
    load();
    const socket = getSocket();
    const onUpdated = () => {
      load();
    };
    socket.on('order:updated', onUpdated);
    socket.on('order:delivered', onUpdated);
    return () => {
      active = false;
      socket.off('order:updated', onUpdated);
      socket.off('order:delivered', onUpdated);
    };
  }, [targetOrderId]);

  const handleAdvanceDemo = async () => {
    if (!order) return;
    const updated = await updateOrderProgress(order.orderId, (order.statusIndex ?? 0) + 1);
    if (updated) setOrder(updated);
  };

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center">
        <p className="text-sm text-[#77766F]">Loading order status...</p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="font-serif text-3xl text-[#174B38]">No active order found</h1>
        <p className="text-sm text-[#77766F] mt-2">
          Place an order from our menu to track its preparation in real time.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-[#174B38] text-[#FFFCF6] text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Explore Menu</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#77766F] hover:text-[#174B38] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Menu</span>
      </Link>

      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F]">
            Order ID: {order.orderId}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#174B38] mt-1">
            Order Tracking
          </h1>
          <p className="text-xs text-[#77766F] mt-1">
            Ordered on {formatOrderDate(order.createdAt)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <OrderTracking order={order} onAdvanceDemo={handleAdvanceDemo} />
        </div>
        <div className="lg:col-span-5">
          <OrderSummary
            items={order.items}
            subtotal={order.subtotal}
            serviceFee={order.serviceFee}
            total={order.total}
          />
        </div>
      </div>
    </main>
  );
}
