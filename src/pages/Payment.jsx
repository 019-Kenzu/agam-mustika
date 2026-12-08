import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import OrderSummary from '../components/OrderSummary';
import PaymentSection from '../components/PaymentSection';
import { useCart } from '../context/CartContext';
import { getOrderById, updateOrderProgress } from '../services/orderService';
import { createQrisSession, uploadPaymentProof } from '../services/paymentService';
import { getSocket } from '../services/socket';

export default function Payment() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();

  const [order, setOrder] = useState(null);
  const [qrisSession, setQrisSession] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const found = await getOrderById(orderId);
      if (!active) return;

      if (!found) {
        setOrder(null);
        setLoading(false);
        return;
      }

      setOrder(found);
      setPaymentStatus(found.paymentStatus || 'PENDING');
      const session = await createQrisSession(found);
      if (active) {
        setQrisSession(session);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [orderId]);

  const handleSimulateWebhook = async (file) => {
    if (!order || !file) return;
    setVerifying(true);
    try {
      await uploadPaymentProof(order.orderId, file);
      setPaymentStatus('WAITING_CONFIRMATION');
      clearCart();
    } catch (err) {
      alert(err.message || 'Failed to upload payment proof');
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (!order) return;
    const socket = getSocket();
    const onApproved = (payload) => {
      if (payload.order_code === order.orderId || payload.orderCode === order.orderId) {
        setPaymentStatus('PAID');
        navigate(`/tracking/${order.orderId}`);
      }
    };
    const onRejected = (payload) => {
      if (payload.orderCode === order.orderId) {
        setPaymentStatus('REJECTED');
      }
    };
    socket.on('payment:approved', onApproved);
    socket.on('payment:rejected', onRejected);
    return () => {
      socket.off('payment:approved', onApproved);
      socket.off('payment:rejected', onRejected);
    };
  }, [order, navigate]);

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center">
        <p className="text-sm text-[#77766F]">Preparing QRIS payment session...</p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="font-serif text-3xl text-[#174B38]">Order not found</h1>
        <p className="text-sm text-[#77766F] mt-2">
          We could not find an order with ID {orderId}.
        </p>
        <Link
          to="/"
          className="inline-block mt-6 px-6 py-3 bg-[#174B38] text-[#FFFCF6] text-sm font-semibold"
        >
          Back to Menu
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F]">
            Order ID: {order.orderId}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#174B38] mt-1">
            Complete Payment
          </h1>
        </div>
        <span className="px-3 py-1 bg-[#EDE2CC] text-[#174B38] text-xs font-semibold uppercase tracking-wider">
          Table No. {order.tableNumber}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <PaymentSection
            order={order}
            qrisSession={qrisSession}
            paymentStatus={paymentStatus}
            verifying={verifying}
            onSimulateWebhook={handleSimulateWebhook}
          />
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
