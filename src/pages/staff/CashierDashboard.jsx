import { CheckCircle, Clock, CreditCard, Eye, History, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import StaffLayout from '../../components/staff/StaffLayout';
import StatusBadge from '../../components/staff/StatusBadge';
import { apiFetch, BACKEND_BASE_URL } from '../../services/api';
import { getSocket } from '../../services/socket';
import { formatOrderDate, formatRupiah } from '../../utils/format';
import { playNotificationSound } from '../../utils/sound';

export default function CashierDashboard() {
  const [activeTab, setActiveTab] = useState('pending');
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [proofModal, setProofModal] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [ordersData, paymentsData] = await Promise.all([
        apiFetch('/orders?payment_status=WAITING_CONFIRMATION'),
        apiFetch('/payments'),
      ]);
      setOrders(ordersData);
      setPayments(paymentsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // The API has no realtime channel, so poll for new payment proofs.
    const poll = setInterval(loadData, 8000);
    const socket = getSocket();
    const refresh = () => loadData();
    const onNewPayment = () => {
      playNotificationSound();
      loadData();
    };
    socket.on('payment:submitted', onNewPayment);
    socket.on('payment:approved', refresh);
    socket.on('payment:rejected', refresh);
    return () => {
      clearInterval(poll);
      socket.off('payment:submitted', onNewPayment);
      socket.off('payment:approved', refresh);
      socket.off('payment:rejected', refresh);
    };
  }, [loadData]);

  const handleApprove = async (orderId) => {
    setProcessingId(orderId);
    try {
      await apiFetch(`/payments/${orderId}/approve`, { method: 'PATCH' });
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (orderId) => {
    setProcessingId(orderId);
    try {
      await apiFetch(`/payments/${orderId}/reject`, { method: 'PATCH' });
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const navItems = [
    { key: 'pending', label: 'Pending Confirmations', icon: Clock, badge: orders.length },
    { key: 'history', label: 'Transaction History', icon: History },
  ];

  return (
    <StaffLayout
      title="Cashier Dashboard"
      subtitle="Verify customer QRIS payment proofs and manage transactions"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <p className="text-sm text-[#77766F]">Loading cashier data...</p>
      ) : activeTab === 'pending' ? (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#FFFCF6] border border-[#E4DED2] p-10 text-center">
              <CreditCard className="w-8 h-8 text-[#77766F] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#252923]">No pending payments</p>
              <p className="text-xs text-[#77766F] mt-1">
                New customer payment proofs will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders.map((order) => (
                <div key={order.id} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E4DED2]">
                      <div>
                        <p className="text-xs text-[#77766F] uppercase tracking-wider">
                          Table {order.table_number}
                        </p>
                        <p className="font-serif text-xl text-[#174B38]">{order.order_code}</p>
                      </div>
                      <StatusBadge status={order.payment_status} />
                    </div>

                    <div className="py-3 space-y-1.5 border-b border-[#E4DED2]">
                      {order.items?.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span className="text-[#252923]">
                            {item.quantity}x {item.menu_name}
                          </span>
                          <span className="text-[#77766F]">
                            {formatRupiah(Number(item.price) * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#77766F]">
                        Total Payment
                      </span>
                      <span className="text-lg font-bold text-[#174B38]">
                        {formatRupiah(Number(order.total_price))}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    {order.payment_proof && (
                      <button
                        type="button"
                        onClick={() => setProofModal(`${BACKEND_BASE_URL}${order.payment_proof}`)}
                        className="w-full flex items-center justify-center gap-2 py-2 border border-[#E4DED2] text-xs font-semibold text-[#252923] hover:bg-[#F5EFE5]"
                      >
                        <Eye className="w-4 h-4" />
                        <span>View Payment Proof</span>
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={processingId === order.id}
                        onClick={() => handleApprove(order.id)}
                        className="flex items-center justify-center gap-1.5 py-2.5 bg-[#174B38] hover:bg-[#245B45] text-[#FFFCF6] text-xs font-semibold disabled:opacity-60"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Approve Payment</span>
                      </button>
                      <button
                        type="button"
                        disabled={processingId === order.id}
                        onClick={() => handleReject(order.id)}
                        className="flex items-center justify-center gap-1.5 py-2.5 bg-[#F04438] hover:bg-[#d9382d] text-white text-xs font-semibold disabled:opacity-60"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject Payment</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[#FFFCF6] border border-[#E4DED2] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4DED2] bg-[#F5EFE5] text-xs uppercase tracking-wider text-[#77766F]">
                <th className="py-3 px-4">Order Code</th>
                <th className="py-3 px-4">Table</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4">Confirmed By</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DED2]">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-[#F5EFE5]/50">
                  <td className="py-3 px-4 font-semibold text-[#174B38]">{p.order_code}</td>
                  <td className="py-3 px-4">Table {p.table_number}</td>
                  <td className="py-3 px-4 font-medium">{formatRupiah(Number(p.total_price))}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={p.payment_status} />
                  </td>
                  <td className="py-3 px-4 text-[#77766F]">{p.confirmed_by_name || '-'}</td>
                  <td className="py-3 px-4 text-xs text-[#77766F]">{formatOrderDate(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {proofModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setProofModal(null)}
        >
          <div
            className="bg-[#FFFCF6] border border-[#E4DED2] p-4 max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-3">
              <p className="font-semibold text-sm text-[#174B38]">Customer Payment Proof</p>
              <button
                type="button"
                onClick={() => setProofModal(null)}
                className="text-xs text-[#77766F] hover:text-[#252923]"
              >
                Close
              </button>
            </div>
            <img src={proofModal} alt="Payment proof" className="w-full max-h-[70vh] object-contain bg-[#F5EFE5]" />
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
