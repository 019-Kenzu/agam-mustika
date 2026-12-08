import {
  AlertTriangle,
  BarChart3,
  Coffee,
  CreditCard,
  LayoutDashboard,
  Plus,
  QrCode,
  ShoppingBag,
  Tags,
  Trash2,
  Users,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useCallback, useEffect, useState } from 'react';
import StaffLayout from '../../components/staff/StaffLayout';
import StatusBadge from '../../components/staff/StatusBadge';
import { apiFetch, BACKEND_BASE_URL } from '../../services/api';
import { getSocket } from '../../services/socket';
import { formatOrderDate, formatRupiah } from '../../utils/format';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [summary, setSummary] = useState({
    todayOrders: 0,
    todayRevenue: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    openComplaints: 0,
    dailyRecap: [],
    weeklyRecap: [],
    monthlyRecap: [],
  });
  const [recapPeriod, setRecapPeriod] = useState('daily');
  const [orders, setOrders] = useState([]);
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tables, setTables] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [complaints, setComplaints] = useState([]);

  // Forms
  const [newCategory, setNewCategory] = useState('');
  const [menuForm, setMenuForm] = useState({ category_id: '', menu_name: '', description: '', price: '', availability: 1 });
  const [menuImage, setMenuImage] = useState(null);
  const [tableForm, setTableForm] = useState({ table_number: '', table_code: '', status: 'active' });
  const [userForm, setUserForm] = useState({ username: '', password: '', name: '', role: 'cashier' });
  const [qrModalTable, setQrModalTable] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [sum, ord, men, cat, tbl, usr, pay, cmp] = await Promise.all([
        apiFetch('/reports/summary'),
        apiFetch('/orders'),
        apiFetch('/menus'),
        apiFetch('/categories'),
        apiFetch('/tables'),
        apiFetch('/users'),
        apiFetch('/payments'),
        apiFetch('/complaints'),
      ]);
      setSummary(sum);
      setOrders(ord);
      setMenus(men);
      setCategories(cat);
      setTables(tbl);
      setUsers(usr);
      setPayments(pay);
      setComplaints(cmp);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const socket = getSocket();
    const refresh = () => loadAll();
    socket.on('order:created', refresh);
    socket.on('order:updated', refresh);
    socket.on('payment:submitted', refresh);
    socket.on('payment:approved', refresh);
    socket.on('complaint:created', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('order:updated', refresh);
      socket.off('payment:submitted', refresh);
      socket.off('payment:approved', refresh);
      socket.off('complaint:created', refresh);
    };
  }, [loadAll]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await apiFetch('/categories', { method: 'POST', body: JSON.stringify({ category_name: newCategory.trim() }) });
    setNewCategory('');
    loadAll();
  };

  const handleDeleteCategory = async (id) => {
    try {
      await apiFetch(`/categories/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddMenu = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('category_id', menuForm.category_id);
    formData.append('menu_name', menuForm.menu_name);
    formData.append('description', menuForm.description || '');
    formData.append('price', menuForm.price);
    formData.append('availability', String(menuForm.availability));
    if (menuImage) {
      formData.append('image', menuImage);
    }
    await apiFetch('/menus', { method: 'POST', body: formData });
    setMenuForm({ category_id: '', menu_name: '', description: '', price: '', availability: 1 });
    setMenuImage(null);
    e.target.reset();
    loadAll();
  };

  const handleDeleteMenu = async (id) => {
    try {
      await apiFetch(`/menus/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleMenuAvail = async (menu) => {
    await apiFetch(`/menus/${menu.id}`, {
      method: 'PUT',
      body: JSON.stringify({ availability: menu.availability ? 0 : 1 }),
    });
    loadAll();
  };

  const handleAddTable = async (e) => {
    e.preventDefault();
    await apiFetch('/tables', { method: 'POST', body: JSON.stringify(tableForm) });
    setTableForm({ table_number: '', table_code: '', status: 'active' });
    loadAll();
  };

  const handleToggleTableStatus = async (table) => {
    await apiFetch(`/tables/${table.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: table.status === 'active' ? 'inactive' : 'active' }),
    });
    loadAll();
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/users', { method: 'POST', body: JSON.stringify(userForm) });
      setUserForm({ username: '', password: '', name: '', role: 'cashier' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await apiFetch(`/users/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleResolveComplaint = async (id) => {
    await apiFetch(`/complaints/${id}/resolve`, { method: 'PATCH' });
    loadAll();
  };

  const filteredPayments = payments.filter((p) => {
    const d = p.created_at ? p.created_at.slice(0, 10) : '';
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });

  const handleExportCSV = () => {
    const headers = ['Order Code', 'Table', 'Amount', 'Method', 'Status', 'Confirmed By', 'Date'];
    const rows = filteredPayments.map((p) => [
      p.order_code,
      `Table ${p.table_number}`,
      p.total_price,
      p.payment_method,
      p.payment_status,
      p.confirmed_by_name || '-',
      p.created_at,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agam-mustika-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadQR = () => {
    const canvas = document.getElementById('table-qr-canvas');
    if (!canvas || !qrModalTable) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR-Table-${qrModalTable.table_number}.png`;
    a.click();
  };

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'recap', label: 'Revenue Recap', icon: BarChart3 },
    { key: 'orders', label: 'Orders', icon: ShoppingBag },
    { key: 'menus', label: 'Menus', icon: Coffee },
    { key: 'categories', label: 'Categories', icon: Tags },
    { key: 'tables', label: 'Tables & QR', icon: QrCode },
    { key: 'staff', label: 'Staff Accounts', icon: Users },
    { key: 'transactions', label: 'Transactions', icon: CreditCard },
    { key: 'complaints', label: 'Complaints', icon: AlertTriangle, badge: summary.openComplaints },
  ];

  return (
    <StaffLayout
      title="Admin Dashboard"
      subtitle="Manage restaurant operations, menus, tables, staff, and reports"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FFFCF6] border border-[#E4DED2] p-5">
              <p className="text-xs uppercase tracking-wider text-[#77766F]">Today&apos;s Orders</p>
              <p className="font-serif text-3xl text-[#174B38] mt-1">{summary.todayOrders}</p>
            </div>
            <div className="bg-[#FFFCF6] border border-[#E4DED2] p-5">
              <p className="text-xs uppercase tracking-wider text-[#77766F]">Today&apos;s Revenue</p>
              <p className="font-serif text-3xl text-[#174B38] mt-1">{formatRupiah(summary.todayRevenue)}</p>
            </div>
            <div className="bg-[#FFFCF6] border border-[#E4DED2] p-5">
              <p className="text-xs uppercase tracking-wider text-[#77766F]">Pending Payments</p>
              <p className="font-serif text-3xl text-[#252923] mt-1">{summary.pendingPayments}</p>
            </div>
            <div className="bg-[#FFFCF6] border border-[#E4DED2] p-5">
              <p className="text-xs uppercase tracking-wider text-[#77766F]">Open Complaints</p>
              <p className="font-serif text-3xl text-[#F04438] mt-1">{summary.openComplaints}</p>
            </div>
          </div>

          <div className="bg-[#FFFCF6] border border-[#E4DED2] p-5">
            <h2 className="font-serif text-xl text-[#174B38] mb-4">Recent Orders</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4DED2] text-xs uppercase tracking-wider text-[#77766F]">
                    <th className="py-2.5 px-3">Order Code</th>
                    <th className="py-2.5 px-3">Table</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Payment</th>
                    <th className="py-2.5 px-3">Order Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DED2]">
                  {orders.slice(0, 8).map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 px-3 font-semibold text-[#174B38]">{o.order_code}</td>
                      <td className="py-2.5 px-3">Table {o.table_number}</td>
                      <td className="py-2.5 px-3">{formatRupiah(Number(o.total_price))}</td>
                      <td className="py-2.5 px-3"><StatusBadge status={o.payment_status} /></td>
                      <td className="py-2.5 px-3"><StatusBadge status={o.order_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'recap' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {['daily', 'weekly', 'monthly'].map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setRecapPeriod(period)}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border ${
                  recapPeriod === period
                    ? 'bg-[#174B38] text-[#FFFCF6] border-[#174B38]'
                    : 'bg-[#FFFCF6] text-[#77766F] border-[#E4DED2] hover:border-[#174B38]'
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          <div className="bg-[#FFFCF6] border border-[#E4DED2] p-5">
            <h2 className="font-serif text-xl text-[#174B38] mb-4 capitalize">
              {recapPeriod} Revenue Recap
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4DED2] text-xs uppercase tracking-wider text-[#77766F]">
                    <th className="py-2.5 px-3">Period</th>
                    <th className="py-2.5 px-3">Total Orders</th>
                    <th className="py-2.5 px-3">Total Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DED2]">
                  {(recapPeriod === 'daily'
                    ? summary.dailyRecap
                    : recapPeriod === 'weekly'
                    ? summary.weeklyRecap
                    : summary.monthlyRecap
                  )?.map((row) => (
                    <tr key={row.period}>
                      <td className="py-2.5 px-3 font-medium text-[#252923]">{row.period}</td>
                      <td className="py-2.5 px-3">{row.totalOrders}</td>
                      <td className="py-2.5 px-3 font-semibold text-[#174B38]">
                        {formatRupiah(row.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="bg-[#FFFCF6] border border-[#E4DED2] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4DED2] bg-[#F5EFE5] text-xs uppercase tracking-wider text-[#77766F]">
                <th className="py-3 px-4">Order Code</th>
                <th className="py-3 px-4">Table</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DED2]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-semibold text-[#174B38]">{o.order_code}</td>
                  <td className="py-3 px-4">Table {o.table_number}</td>
                  <td className="py-3 px-4 text-xs text-[#77766F]">
                    {o.items?.map((i) => `${i.quantity}x ${i.menu_name}`).join(', ')}
                  </td>
                  <td className="py-3 px-4 font-medium">{formatRupiah(Number(o.total_price))}</td>
                  <td className="py-3 px-4"><StatusBadge status={o.payment_status} /></td>
                  <td className="py-3 px-4"><StatusBadge status={o.order_status} /></td>
                  <td className="py-3 px-4 text-xs text-[#77766F]">{formatOrderDate(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'menus' && (
        <div className="space-y-6">
          <form onSubmit={handleAddMenu} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Category</label>
              <select
                value={menuForm.category_id}
                onChange={(e) => setMenuForm({ ...menuForm, category_id: e.target.value })}
                required
                className="w-full px-3 py-2 border border-[#E4DED2] bg-[#FFFCF6] text-sm"
              >
                <option value="">Select</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.category_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Menu Name</label>
              <input
                type="text"
                value={menuForm.menu_name}
                onChange={(e) => setMenuForm({ ...menuForm, menu_name: e.target.value })}
                required
                className="w-full px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Price (IDR)</label>
              <input
                type="number"
                value={menuForm.price}
                onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                required
                className="w-full px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Description</label>
              <input
                type="text"
                value={menuForm.description}
                onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setMenuImage(e.target.files?.[0] || null)}
                className="w-full text-xs text-[#252923] file:mr-2 file:py-1.5 file:px-2.5 file:border-0 file:text-xs file:font-semibold file:bg-[#EDE2CC] file:text-[#174B38]"
              />
            </div>
            <button type="submit" className="flex items-center justify-center gap-1.5 py-2.5 px-4 bg-[#174B38] text-[#FFFCF6] text-xs font-semibold">
              <Plus className="w-4 h-4" />
              <span>Add Menu</span>
            </button>
          </form>

          <div className="bg-[#FFFCF6] border border-[#E4DED2] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4DED2] bg-[#F5EFE5] text-xs uppercase tracking-wider text-[#77766F]">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DED2]">
                {menus.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 px-4 font-semibold">
                      <div className="flex items-center gap-3">
                        {m.image && (
                          <img
                            src={m.image.startsWith('http') ? m.image : `${BACKEND_BASE_URL}${m.image}`}
                            alt={m.menu_name}
                            className="w-10 h-10 object-cover border border-[#E4DED2] bg-[#F5EFE5]"
                          />
                        )}
                        <span>{m.menu_name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#77766F]">{m.category_name}</td>
                    <td className="py-3 px-4">{formatRupiah(Number(m.price))}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleMenuAvail(m)}
                        className={`px-2.5 py-0.5 text-xs font-semibold ${
                          m.availability ? 'bg-[#174B38]/15 text-[#174B38]' : 'bg-[#EDE2CC] text-[#77766F]'
                        }`}
                      >
                        {m.availability ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button type="button" onClick={() => handleDeleteMenu(m.id)} className="text-[#F04438] hover:underline text-xs inline-flex items-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-6 max-w-2xl">
          <form onSubmit={handleAddCategory} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 flex gap-3">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category name"
              required
              className="flex-1 px-3 py-2 border border-[#E4DED2] text-sm"
            />
            <button type="submit" className="px-5 py-2 bg-[#174B38] text-[#FFFCF6] text-xs font-semibold">
              Add Category
            </button>
          </form>
          <div className="bg-[#FFFCF6] border border-[#E4DED2] divide-y divide-[#E4DED2]">
            {categories.map((c) => (
              <div key={c.id} className="px-4 py-3 flex items-center justify-between text-sm">
                <span className="font-medium">{c.category_name}</span>
                <button type="button" onClick={() => handleDeleteCategory(c.id)} className="text-xs text-[#F04438] hover:underline">
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'tables' && (
        <div className="space-y-6">
          <form onSubmit={handleAddTable} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Table Number</label>
              <input
                type="text"
                value={tableForm.table_number}
                onChange={(e) => setTableForm({ ...tableForm, table_number: e.target.value })}
                placeholder="e.g. 06"
                required
                className="px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Table Code</label>
              <input
                type="text"
                value={tableForm.table_code}
                onChange={(e) => setTableForm({ ...tableForm, table_code: e.target.value })}
                placeholder="e.g. TBL-06"
                required
                className="px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-[#174B38] text-[#FFFCF6] text-xs font-semibold">
              Add Table
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tables.map((t) => (
              <div key={t.id} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 flex items-center justify-between">
                <div>
                  <p className="font-serif text-xl text-[#174B38]">Table {t.table_number}</p>
                  <p className="text-xs text-[#77766F] mb-2">Code: {t.table_code}</p>
                  <StatusBadge status={t.status} />
                </div>
                <div className="flex flex-col gap-2 items-end">
                  <button
                    type="button"
                    onClick={() => setQrModalTable(t)}
                    className="px-3 py-1.5 bg-[#174B38] text-[#FFFCF6] text-xs font-semibold flex items-center gap-1"
                  >
                    <QrCode className="w-3.5 h-3.5" /> QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleTableStatus(t)}
                    className="text-xs text-[#77766F] hover:text-[#252923] underline"
                  >
                    Toggle Status
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="space-y-6">
          <form onSubmit={handleAddUser} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Full Name</label>
              <input
                type="text"
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                required
                className="w-full px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Username</label>
              <input
                type="text"
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                required
                className="w-full px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Password</label>
              <input
                type="password"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                required
                minLength={6}
                className="w-full px-3 py-2 border border-[#E4DED2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#77766F] mb-1">Role</label>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="w-full px-3 py-2 border border-[#E4DED2] bg-[#FFFCF6] text-sm"
              >
                <option value="admin">Admin</option>
                <option value="cashier">Cashier</option>
                <option value="kitchen">Kitchen</option>
                <option value="waiter">Waiter</option>
              </select>
            </div>
            <button type="submit" className="py-2.5 px-4 bg-[#174B38] text-[#FFFCF6] text-xs font-semibold">
              Create Staff
            </button>
          </form>

          <div className="bg-[#FFFCF6] border border-[#E4DED2] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4DED2] bg-[#F5EFE5] text-xs uppercase tracking-wider text-[#77766F]">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DED2]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-semibold">{u.name}</td>
                    <td className="py-3 px-4 text-[#77766F]">{u.username}</td>
                    <td className="py-3 px-4 uppercase text-xs font-semibold text-[#174B38]">{u.role}</td>
                    <td className="py-3 px-4 text-right">
                      <button type="button" onClick={() => handleDeleteUser(u.id)} className="text-xs text-[#F04438] hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="bg-[#FFFCF6] border border-[#E4DED2] p-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#77766F] mb-1">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 border border-[#E4DED2] text-sm bg-[#FFFCF6]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#77766F] mb-1">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-[#E4DED2] text-sm bg-[#FFFCF6]"
                />
              </div>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="px-3 py-2 text-xs text-[#77766F] hover:text-[#252923] underline"
                >
                  Reset
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-[#174B38] hover:bg-[#245B45] text-[#FFFCF6] text-xs font-semibold"
            >
              Export CSV ({filteredPayments.length})
            </button>
          </div>

          <div className="bg-[#FFFCF6] border border-[#E4DED2] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4DED2] bg-[#F5EFE5] text-xs uppercase tracking-wider text-[#77766F]">
                  <th className="py-3 px-4">Order Code</th>
                  <th className="py-3 px-4">Table</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Confirmed By</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DED2]">
                {filteredPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-semibold text-[#174B38]">{p.order_code}</td>
                    <td className="py-3 px-4">Table {p.table_number}</td>
                    <td className="py-3 px-4">{formatRupiah(Number(p.total_price))}</td>
                    <td className="py-3 px-4">{p.payment_method}</td>
                    <td className="py-3 px-4"><StatusBadge status={p.payment_status} /></td>
                    <td className="py-3 px-4 text-[#77766F]">{p.confirmed_by_name || '-'}</td>
                    <td className="py-3 px-4 text-xs text-[#77766F]">{formatOrderDate(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="space-y-3">
          {complaints.length === 0 ? (
            <div className="bg-[#FFFCF6] border border-[#E4DED2] p-8 text-center text-sm text-[#77766F]">
              No customer complaints reported.
            </div>
          ) : (
            complaints.map((c) => (
              <div key={c.id} className="bg-[#FFFCF6] border border-[#E4DED2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm text-[#174B38]">{c.order_code}</span>
                    <span className="text-xs text-[#77766F]">· Table {c.table_number}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-sm text-[#252923]">{c.complaint_message}</p>
                  <p className="text-xs text-[#77766F] mt-1">
                    Reported by {c.waiter_name} · {formatOrderDate(c.created_at)}
                  </p>
                </div>
                {c.status === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() => handleResolveComplaint(c.id)}
                    className="px-4 py-2 bg-[#174B38] text-[#FFFCF6] text-xs font-semibold shrink-0"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {qrModalTable && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setQrModalTable(null)}>
          <div className="bg-[#FFFCF6] border border-[#E4DED2] p-6 max-w-sm w-full text-center space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-serif text-2xl text-[#174B38]">Table {qrModalTable.table_number}</h3>
            <div className="flex justify-center p-4 bg-white border border-[#E4DED2]">
              <QRCodeCanvas
                id="table-qr-canvas"
                value={`${window.location.origin}/?table=${qrModalTable.table_code}`}
                size={200}
                fgColor="#174B38"
              />
            </div>
            <p className="text-xs text-[#77766F] break-all">
              {`${window.location.origin}/?table=${qrModalTable.table_code}`}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleDownloadQR} className="w-full py-2 bg-[#245B45] text-[#FFFCF6] text-xs font-semibold">
                Download PNG
              </button>
              <button type="button" onClick={() => setQrModalTable(null)} className="w-full py-2 bg-[#174B38] text-[#FFFCF6] text-xs font-semibold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
