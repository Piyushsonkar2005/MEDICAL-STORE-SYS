import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FiActivity,
  FiBarChart2,
  FiBell,
  FiBox,
  FiExternalLink,
  FiFileText,
  FiGrid,
  FiLayers,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSettings,
  FiShoppingBag,
  FiTruck,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin', end: true, label: 'Dashboard', icon: FiActivity },
  { to: '/admin/medicines', label: 'Medicines', icon: FiPackage },
  { to: '/admin/inventory', label: 'Inventory & Expiry', icon: FiBox },
  { to: '/admin/orders', label: 'Orders', icon: FiShoppingBag },
  { to: '/admin/prescriptions', label: 'Prescriptions', icon: FiFileText },
  { to: '/admin/customers', label: 'Customers', icon: FiUsers },
  { to: '/admin/categories', label: 'Categories', icon: FiGrid },
  { to: '/admin/suppliers', label: 'Suppliers & Purchases', icon: FiTruck },
  { to: '/admin/reports', label: 'Reports & Export', icon: FiBarChart2 },
  { to: '/admin/settings', label: 'Settings & Audit', icon: FiSettings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    api
      .get('/notifications')
      .then(({ data }) => setUnreadCount(data.unreadCount || 0))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <Link to="/admin" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0877C9] flex items-center justify-center text-white font-bold">
              +
            </div>
            <div>
              <span className="font-bold text-white text-base block leading-none">MedCare</span>
              <span className="text-[10px] text-[#4ADE80] font-semibold uppercase tracking-wider">
                Pharmacy Admin
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#0877C9] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <Link
            to="/"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-800/80 text-xs font-semibold text-sky-300 hover:bg-slate-800"
          >
            <span>Customer Storefront</span>
            <FiExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-950/50"
          >
            <FiLogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
            >
              <FiMenu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <FiLayers className="w-4 h-4 text-[#0877C9]" />
              <span className="font-semibold text-slate-800">Medical Store Operations</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/admin/inventory"
              className="relative p-2 rounded-xl bg-[#F5F8FC] text-slate-600 hover:text-[#0877C9]"
              title="Inventory & Store Alerts"
            >
              <FiBell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
            <div className="text-right hidden sm:block">
              <div className="text-sm font-bold text-slate-900">{user?.name}</div>
              <div className="text-[11px] font-semibold text-[#16A36A]">Administrator / Pharmacist</div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
