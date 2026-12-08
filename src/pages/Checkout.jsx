import { ArrowLeft, ArrowRight, QrCode } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import OrderSummary from '../components/OrderSummary';
import { useCart } from '../context/CartContext';
import { createOrder } from '../services/orderService';
import { formatOrderDate } from '../utils/format';

export default function Checkout() {
  const { tableNumber, items, subtotal, serviceFee, total } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleContinueToPayment = async () => {
    if (items.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const order = await createOrder({
        tableNumber,
        items,
        subtotal,
        serviceFee,
        total,
      });
      navigate(`/payment/${order.orderId}`);
    } catch {
      setError('Unable to create order. Please try again.');
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="font-serif text-3xl text-[#174B38]">Your cart is empty</h1>
        <p className="text-sm text-[#77766F] mt-2">
          Add some coffee or food from our menu before checking out.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-[#174B38] text-[#FFFCF6] text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Menu</span>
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

      <h1 className="font-serif text-3xl sm:text-4xl text-[#174B38] mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Order Information & Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-[#FFFCF6] border border-[#E4DED2] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#252923] uppercase tracking-wider">
              Order Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm pt-2 border-t border-[#E4DED2]">
              <div>
                <p className="text-xs text-[#77766F]">Table Number</p>
                <p className="font-semibold text-[#174B38] mt-0.5">TABLE NO. {tableNumber}</p>
              </div>
              <div>
                <p className="text-xs text-[#77766F]">Order Date</p>
                <p className="font-semibold text-[#252923] mt-0.5">
                  {formatOrderDate(new Date().toISOString())}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#77766F]">Order ID</p>
                <p className="font-semibold text-[#77766F] mt-0.5">Generated on submit</p>
              </div>
            </div>
          </section>

          <section className="bg-[#FFFCF6] border border-[#E4DED2] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#252923] uppercase tracking-wider">
              Payment Method
            </h2>
            <div className="flex items-center justify-between p-4 border-2 border-[#174B38] bg-[#F5EFE5]">
              <div className="flex items-center gap-3">
                <QrCode className="w-6 h-6 text-[#174B38]" />
                <div>
                  <p className="text-sm font-semibold text-[#252923]">QRIS</p>
                  <p className="text-xs text-[#77766F]">
                    Instant payment via GoPay, OVO, Dana, ShopeePay, or Mobile Banking
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#174B38]">
                Selected
              </span>
            </div>
          </section>

          {error && (
            <p className="text-sm text-[#F04438] font-medium">{error}</p>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleContinueToPayment}
            className="w-full py-4 px-6 bg-[#174B38] text-[#FFFCF6] text-[15px] font-semibold flex items-center justify-center gap-2 hover:bg-[#245B45] transition-colors cursor-pointer disabled:opacity-60"
          >
            <span>{submitting ? 'Creating Order...' : 'Continue to Payment'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <OrderSummary
            items={items}
            subtotal={subtotal}
            serviceFee={serviceFee}
            total={total}
          />
        </div>
      </div>
    </main>
  );
}
