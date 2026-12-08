import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiFileText,
  FiHeart,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSearch,
  FiShield,
  FiShoppingCart,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { resolveAssetUrl } from '../utils/formatters';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { summary, wishlist } = useCart();
  const { settings } = useStore();
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/medicines${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      {/* Top medical strip */}
      <div className="bg-[#0877C9] text-white text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            100% Genuine Medicines &bull; Pharmacist Verified Rx &bull; Free Delivery above ₹
            {settings.freeDeliveryThreshold || 499}
          </span>
          <span className="hidden sm:inline font-medium">
            Helpline: {settings.contactNumber || '+91 80 4123 7890'}
          </span>
        </div>
      </div>

      {/* Main Nav */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          {settings.storeLogo ? (
            <img
              src={resolveAssetUrl(settings.storeLogo)}
              alt={settings.storeName}
              className="w-9 h-9 rounded-xl object-cover border border-slate-200"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0877C9] to-[#16A36A] flex items-center justify-center text-white font-bold text-lg shadow-sm">
              +
            </div>
          )}
          <div className="leading-tight">
            <span className="block font-bold text-slate-900 text-base sm:text-lg tracking-tight">
              {settings.storeName?.split('&')[0]?.trim() || 'MedCare'}
            </span>
            <span className="block text-[11px] font-medium text-[#16A36A]">
              Licensed e-Pharmacy
            </span>
          </div>
        </Link>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl relative">
          <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicines, generic salts, or brands (e.g. Dolo, Paracetamol)..."
            aria-label="Search medicines"
            className="w-full rounded-xl border border-slate-200 bg-[#F5F8FC] pl-10 pr-24 py-2 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0877C9] focus:outline-none"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[#0877C9] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#065A99]"
          >
            Search
          </button>
        </form>

        {/* Actions */}
        <nav className="hidden md:flex items-center gap-2">
          <Link
            to="/medicines"
            className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0877C9] rounded-lg hover:bg-slate-50"
          >
            Medicines
          </Link>
          <Link
            to="/prescriptions"
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0877C9] rounded-lg hover:bg-slate-50"
          >
            <FiFileText className="w-4 h-4 text-[#16A36A]" />
            <span>Upload Rx</span>
          </Link>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2 text-slate-700 hover:text-[#0877C9] rounded-xl hover:bg-slate-50"
          >
            <FiHeart className="w-5 h-5" />
            {wishlist.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F4FD] text-[#0877C9] font-semibold text-sm hover:bg-[#0877C9] hover:text-white transition"
          >
            <FiShoppingCart className="w-4 h-4" />
            <span>Cart</span>
            {summary.itemsCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#16A36A] text-white text-[11px] font-bold">
                {summary.itemsCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  <FiShield className="w-3.5 h-3.5 text-[#16A36A]" />
                  Admin Panel
                </Link>
              )}
              <Link
                to="/orders"
                className="p-2 text-slate-700 hover:text-[#0877C9] rounded-xl hover:bg-slate-50"
                title="My Orders"
              >
                <FiPackage className="w-5 h-5" />
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <FiUser className="w-4 h-4 text-[#0877C9]" />
                <span className="max-w-[90px] truncate">{user?.name?.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
                className="p-2 text-slate-500 hover:text-rose-600 rounded-xl hover:bg-rose-50"
              >
                <FiLogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <Link to="/login" className="btn-secondary py-2 px-3.5">
                Login
              </Link>
              <Link to="/register" className="btn-primary py-2 px-3.5">
                Register
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2">
          <Link to="/cart" className="relative p-2 rounded-xl bg-[#E8F4FD] text-[#0877C9]">
            <FiShoppingCart className="w-5 h-5" />
            {summary.itemsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-[#16A36A] text-white text-[10px] font-bold flex items-center justify-center">
                {summary.itemsCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="p-2 rounded-xl border border-slate-200 text-slate-700"
          >
            {mobileOpen ? <FiX className="w-5 h-5" /> : <FiMenu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicines..."
              className="input-field pl-9"
            />
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <Link to="/medicines" onClick={() => setMobileOpen(false)} className="p-2.5 rounded-xl bg-slate-50">
              All Medicines
            </Link>
            <Link to="/prescriptions" onClick={() => setMobileOpen(false)} className="p-2.5 rounded-xl bg-slate-50">
              Upload Rx
            </Link>
            <Link to="/wishlist" onClick={() => setMobileOpen(false)} className="p-2.5 rounded-xl bg-slate-50">
              Wishlist ({wishlist.length})
            </Link>
            <Link to="/orders" onClick={() => setMobileOpen(false)} className="p-2.5 rounded-xl bg-slate-50">
              My Orders
            </Link>
          </div>
          {isAuthenticated ? (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              {isAdmin && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="btn-primary flex-1">
                  Admin Dashboard
                </Link>
              )}
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1">
                Profile
              </Link>
              <button type="button" onClick={handleLogout} className="btn-secondary text-rose-600">
                Logout
              </button>
            </div>
          ) : (
            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1">
                Login
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary flex-1">
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
