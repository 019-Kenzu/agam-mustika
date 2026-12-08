import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import CartDrawer from './components/CartDrawer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/staff/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Checkout from './pages/Checkout';
import CustomerHome from './pages/CustomerHome';
import Payment from './pages/Payment';
import Tracking from './pages/Tracking';
import AdminDashboard from './pages/staff/AdminDashboard';
import CashierDashboard from './pages/staff/CashierDashboard';
import KitchenDashboard from './pages/staff/KitchenDashboard';
import StaffLogin from './pages/staff/StaffLogin';
import WaiterDashboard from './pages/staff/WaiterDashboard';

function AppRoutes() {
  const location = useLocation();
  const isStaffRoute = location.pathname.startsWith('/staff');

  if (isStaffRoute) {
    return (
      <Routes>
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route
          path="/staff/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/cashier"
          element={
            <ProtectedRoute allowedRole="cashier">
              <CashierDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/kitchen"
          element={
            <ProtectedRoute allowedRole="kitchen">
              <KitchenDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/waiter"
          element={
            <ProtectedRoute allowedRole="waiter">
              <WaiterDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFCF6] text-[#252923]">
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<CustomerHome />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment/:orderId" element={<Payment />} />
          <Route path="/tracking" element={<Tracking />} />
          <Route path="/tracking/:orderId" element={<Tracking />} />
        </Routes>
      </div>
      <footer className="bg-[#174B38] text-[#FFFCF6] py-10 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-serif text-xl tracking-tight">AGAM MUSTIKA</p>
            <p className="text-xs tracking-[0.18em] text-[#EDE2CC] uppercase mt-0.5">
              Coffee &amp; Eatery · Table Ordering
            </p>
          </div>
          <p className="text-xs text-[#EDE2CC]/80">
            © {new Date().getFullYear()} Agam Mustika. All rights reserved.
          </p>
        </div>
      </footer>
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppRoutes />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
