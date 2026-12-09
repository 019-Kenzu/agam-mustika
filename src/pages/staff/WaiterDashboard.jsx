import { AlertTriangle, Bell, CheckCircle, History } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import StaffLayout from '../../components/staff/StaffLayout';
import StatusBadge from '../../components/staff/StatusBadge';
import { apiFetch } from '../../services/api';
import { getSocket } from '../../services/socket';
import { formatOrderDate } from '../../utils/format';
import { playNotificationSound } from '../../utils/sound';

export default function WaiterDashboard() {
  const [activeTab, setActiveTab] = useState('ready');
  const [readyOrders, setReadyOrders] = useState([]);
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  // Complaint form
  const [complaintOrderId, setComplaintOrderId] = useState('');
  const [complaintMessage, setComplaintMessage] = useState('');
  const [complaintSuccess, setComplaintSuccess] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [readyData, deliveredData, allData] = await Promise.all([
        apiFetch('/orders?order_status=READY'),
        apiFetch('/orders?order_status=DELIVERED'),
        apiFetch('/orders'),
      ]);
      setReadyOrders(readyData);
      setDeliveredOrders(deliveredData);
      setAllOrders(allData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const socket = getSocket();
    const refresh = () => loadData();
    const onReady = () => {
      playNotificationSound();
      loadData();
    };
    socket.on('order:ready', onReady);
    socket.on('order:delivered', refresh);
    socket.on('order:updated', refresh);
    return () => {
      socket.off('order:ready', onReady);
      socket.off('order:delivered', refresh);
      socket.off('order:updated', refresh);
    };
  }, [loadData]);

  const handleMarkDelivered = async (orderId) => {
    setUpdatingId(orderId);
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ order_status: 'DELIVERED' }),
      });
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setComplaintSuccess('');
    if (!complaintOrderId || !complaintMessage.trim()) return;
    try {
      await apiFetch('/complaints', {
        method: 'POST',
        body: JSON.stringify({
          order_id: complaintOrderId,
          complaint_message: complaintMessage.trim(),
        }),
      });
      setComplaintMessage('');
      setComplaintOrderId('');
      setComplaintSuccess('Complaint report submitted to Admin.');
    } catch (err) {
      alert(err.message);
    }
  };

  const navItems = [
    { key: 'ready', label: 'Ready to Serve', icon: Bell, badge: readyOrders.length },
    { key: 'history', label: 'Delivery History', icon: History },
    { key: 'complaint', label: 'Report Complaint', icon: AlertTriangle },
  ];

  return (
    <StaffLayout
      title="Waiter Dashboard"
      subtitle="Serve ready orders and report customer complaints"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <p className="text-sm text-[#77766F]">Loading waiter dashboard...</p>
      ) : activeTab === 'ready' ? (
        readyOrders.length === 0 ? (
          <div className="bg-[#FFFCF6] border border-[#E4DED2] p-10 text-center">
            <Bell className="w-8 h-8 text-[#77766F] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#252923]">No orders ready for delivery</p>
            <p className="text-xs text-[#77766F] mt-1">
              You will be notified here when Kitchen marks an order as Ready.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {readyOrders.map((order) => (
              <div key={order.id} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E4DED2]">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#77766F]">
                        Table {order.table_number}
                      </p>
                      <p className="font-serif text-xl text-[#174B38]">{order.order_code}</p>
                    </div>
                    <StatusBadge status={order.order_status} />
                  </div>
                  <ul className="py-3 space-y-1.5 text-sm">
                    {order.items?.map((item) => (
                      <li key={item.id} className="text-[#252923]">
                        {item.quantity}x {item.menu_name}
                        {item.option && <span className="text-[#77766F]"> · {item.option}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  disabled={updatingId === order.id}
                  onClick={() => handleMarkDelivered(order.id)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#174B38] hover:bg-[#245B45] text-[#FFFCF6] text-xs font-semibold disabled:opacity-60"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Mark as Delivered</span>
                </button>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'history' ? (
        <div className="bg-[#FFFCF6] border border-[#E4DED2] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4DED2] bg-[#F5EFE5] text-xs uppercase tracking-wider text-[#77766F]">
                <th className="py-3 px-4">Order Code</th>
                <th className="py-3 px-4">Table</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DED2]">
              {deliveredOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-semibold text-[#174B38]">{o.order_code}</td>
                  <td className="py-3 px-4">Table {o.table_number}</td>
                  <td className="py-3 px-4 text-xs text-[#77766F]">
                    {o.items?.map((i) => `${i.quantity}x ${i.menu_name}`).join(', ')}
                  </td>
                  <td className="py-3 px-4"><StatusBadge status={o.order_status} /></td>
                  <td className="py-3 px-4 text-xs text-[#77766F]">{formatOrderDate(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="max-w-xl bg-[#FFFCF6] border border-[#E4DED2] p-6">
          <h2 className="font-serif text-xl text-[#174B38] mb-4">Report Customer Complaint</h2>
          {complaintSuccess && (
            <div className="mb-4 p-3 bg-[#174B38]/10 border border-[#174B38] text-[#174B38] text-sm">
              {complaintSuccess}
            </div>
          )}
          <form onSubmit={handleSubmitComplaint} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#77766F] mb-1.5">
                Select Order
              </label>
              <select
                value={complaintOrderId}
                onChange={(e) => setComplaintOrderId(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-[#FFFCF6] border border-[#E4DED2] text-sm"
              >
                <option value="">-- Choose Order --</option>
                {allOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.order_code} (Table {o.table_number})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#77766F] mb-1.5">
                Complaint Details
              </label>
              <textarea
                rows={4}
                value={complaintMessage}
                onChange={(e) => setComplaintMessage(e.target.value)}
                required
                placeholder="Describe the customer's issue..."
                className="w-full px-3 py-2.5 bg-[#FFFCF6] border border-[#E4DED2] text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#174B38] hover:bg-[#245B45] text-[#FFFCF6] text-sm font-semibold"
            >
              Submit Report
            </button>
          </form>
        </div>
      )}
    </StaffLayout>
  );
}
