import { Bell, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { enableSound, useSoundReady } from '../../utils/sound';

export default function StaffLayout({ title, subtitle, navItems = [], activeTab, onTabChange, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const soundReady = useSoundReady();

  const handleLogout = () => {
    logout();
    navigate('/staff/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#174B38] text-[#FFFCF6]">
      <div className="px-6 py-6 border-b border-[#245B45]">
        <p className="font-serif text-xl tracking-tight">AGAM MUSTIKA</p>
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#EDE2CC]/80 mt-0.5">
          Staff Portal · {user?.role}
        </p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onTabChange?.(item.key);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#245B45] text-[#FFFCF6]'
                  : 'text-[#EDE2CC]/80 hover:bg-[#245B45]/60 hover:text-[#FFFCF6]'
              }`}
            >
              <span className="flex items-center gap-3">
                {Icon && <Icon className="w-4 h-4" />}
                <span>{item.label}</span>
              </span>
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#F04438] text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#245B45]">
        <div className="mb-3 px-2">
          <p className="text-sm font-semibold text-[#FFFCF6] truncate">{user?.name}</p>
          <p className="text-xs text-[#EDE2CC]/70 capitalize">{user?.role}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-medium bg-[#245B45] hover:bg-[#F04438] text-[#FFFCF6] transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5EFE5] text-[#252923]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E4DED2]">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-[#FFFCF6] border-b border-[#E4DED2] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 border border-[#E4DED2] text-[#252923]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h1 className="font-serif text-2xl text-[#174B38] leading-tight">{title}</h1>
              {subtitle && <p className="text-xs text-[#77766F] mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-xs text-[#77766F]">
            <span className="px-2.5 py-1 bg-[#EDE2CC] text-[#174B38] font-semibold uppercase tracking-wider">
              {user?.role}
            </span>
          </div>
        </header>

        {!soundReady && (
          <button
            type="button"
            onClick={enableSound}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#F04438] text-white cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            Suara notifikasi mati. Klik di sini untuk mengaktifkan.
          </button>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
