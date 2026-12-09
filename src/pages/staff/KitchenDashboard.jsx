import { Check, ChefHat, Play } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import StaffLayout from '../../components/staff/StaffLayout';
import StatusBadge from '../../components/staff/StatusBadge';
import { apiFetch } from '../../services/api';
import { getSocket } from '../../services/socket';
import { formatOrderDate } from '../../utils/format';
import { playNotificationSound } from '../../utils/sound';

export default function KitchenDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      const data = await apiFetch('/orders?order_status=QUEUED,PROCESSING,READY');
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    const socket = getSocket();
    const refresh = () => loadOrders();
    const onQueued = () => {
      playNotificationSound();
      loadOrders();
    };
    socket.on('order:queued', onQueued);
    socket.on('order:updated', refresh);
    return () => {
      socket.off('order:queued', onQueued);
      socket.off('order:updated', refresh);
    };
  }, [loadOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ order_status: nextStatus }),
      });
      await loadOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const navItems = [
    { key: 'queue', label: 'Kitchen Queue', icon: ChefHat, badge: orders.filter((o) => o.order_status !== 'READY').length },
  ];

  return (
    <StaffLayout
      title="Kitchen Dashboard"
      subtitle="Active paid orders ready for preparation"
      navItems={navItems}
      activeTab="queue"
    >
      {loading ? (
        <p className="text-sm text-[#77766F]">Loading kitchen queue...</p>
      ) : orders.length === 0 ? (
        <div className="bg-[#FFFCF6] border border-[#E4DED2] p-10 text-center">
          <ChefHat className="w-8 h-8 text-[#77766F] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#252923]">No active orders in kitchen</p>
          <p className="text-xs text-[#77766F] mt-1">
            Approved orders from Cashier will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E4DED2]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#77766F]">
                      Table {order.table_number}
                    </p>
                    <p className="font-serif text-xl text-[#174B38]">{order.order_code}</p>
                    <p className="text-[11px] text-[#77766F] mt-0.5">
                      {formatOrderDate(order.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={order.order_status} />
                </div>

                <ul className="py-3 space-y-2.5">
                  {order.items?.map((item) => (
                    <li key={item.id} className="text-sm">
                      <div className="font-semibold text-[#252923]">
                        {item.quantity}x {item.menu_name}
                        {item.option && (
                          <span className="font-normal text-[#77766F]"> · {item.option}</span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-xs text-[#F04438] mt-0.5">
                          Note: {item.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-[#E4DED2]">
                {order.order_status === 'QUEUED' && (
                  <button
                    type="button"
                    disabled={updatingId === order.id}
                    onClick={() => handleStatusChange(order.id, 'PROCESSING')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#174B38] hover:bg-[#245B45] text-[#FFFCF6] text-xs font-semibold disabled:opacity-60"
                  >
                    <Play className="w-4 h-4" />
                    <span>Start Preparing</span>
                  </button>
                )}
                {order.order_status === 'PROCESSING' && (
                  <button
                    type="button"
                    disabled={updatingId === order.id}
                    onClick={() => handleStatusChange(order.id, 'READY')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#245B45] hover:bg-[#174B38] text-[#FFFCF6] text-xs font-semibold disabled:opacity-60"
                  >
                    <Check className="w-4 h-4" />
                    <span>Mark as Ready</span>
                  </button>
                )}
                {order.order_status === 'READY' && (
                  <p className="text-center text-xs font-semibold text-[#174B38] py-2 bg-[#EDE2CC]">
                    Ready for Waiter Pickup
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </StaffLayout>
  );
}
