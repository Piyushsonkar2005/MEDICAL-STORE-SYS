import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertOctagon,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiFileText,
  FiPackage,
  FiShoppingBag,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi';
import api from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatINR } from '../utils/formatters';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then(({ data }) => setStats(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading pharmacy analytics..." />;
  if (!stats) return null;

  const { kpis, recentOrders, monthlySales, bestSellingMedicines, alerts } = stats;
  const maxRev = Math.max(100, ...monthlySales.map((m) => m.revenue));

  const kpiCards = [
    { label: 'Total Revenue', value: formatINR(kpis.totalRevenue), icon: FiDollarSign, tone: 'bg-sky-50 text-[#0877C9]' },
    { label: 'Total Orders', value: kpis.totalOrders, icon: FiShoppingBag, tone: 'bg-emerald-50 text-[#16A36A]' },
    { label: 'Total Customers', value: kpis.totalCustomers, icon: FiUsers, tone: 'bg-indigo-50 text-indigo-600' },
    { label: 'Total Medicines', value: kpis.totalMedicines, icon: FiPackage, tone: 'bg-cyan-50 text-cyan-700' },
    { label: 'Pending Orders', value: kpis.pendingOrders, icon: FiClock, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Completed Orders', value: kpis.completedOrders, icon: FiCheckCircle, tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Low Stock Meds', value: kpis.lowStockCount, icon: FiAlertTriangle, tone: 'bg-amber-50 text-amber-700' },
    { label: 'Out of Stock', value: kpis.outOfStockCount, icon: FiAlertOctagon, tone: 'bg-rose-50 text-rose-600' },
    { label: 'Expired Batches', value: kpis.expiredCount, icon: FiAlertOctagon, tone: 'bg-rose-50 text-rose-700' },
    { label: 'Pending Rx Review', value: kpis.pendingPrescriptions, icon: FiFileText, tone: 'bg-sky-50 text-[#0877C9]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pharmacy Overview</h1>
          <p className="text-sm text-slate-500">Real-time revenue, inventory health, expiry alerts, and order pipeline</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/medicines" className="btn-primary text-xs">
            + Add Medicine
          </Link>
          <Link to="/admin/reports" className="btn-secondary text-xs">
            Download Reports
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpiCards.map((card) => (
          <div key={card.label} className="card-surface p-4 flex items-center gap-3.5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 leading-tight">{card.label}</div>
              <div className="text-lg font-extrabold text-slate-900 truncate">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts + Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card-surface p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <FiTrendingUp className="text-[#0877C9]" /> Monthly Sales &amp; Revenue
              </h2>
              <p className="text-xs text-slate-500">Last 6 months valid order revenue (INR)</p>
            </div>
          </div>

          <div className="h-56 flex items-end gap-4 pt-6 border-b border-slate-200 pb-2">
            {monthlySales.map((m) => {
              const pct = Math.max(6, Math.round((m.revenue / maxRev) * 100));
              return (
                <div key={m.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">{formatINR(m.revenue)}</span>
                  <div
                    className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-[#0877C9] to-[#16A36A] transition-all"
                    style={{ height: `${pct}%` }}
                    title={`${m.month}: ${formatINR(m.revenue)} (${m.orders} orders)`}
                  />
                  <span className="text-xs font-medium text-slate-500">{m.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 card-surface p-6">
          <h2 className="font-bold text-slate-900 mb-4">Best-Selling Medicines</h2>
          <div className="space-y-3">
            {bestSellingMedicines.map((med) => (
              <div key={med._id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-slate-900 truncate">{med.name}</p>
                  <p className="text-xs text-slate-500">
                    {med.brandName} &bull; Stock: {med.availableStock}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-[#16A36A] bg-emerald-50 px-2.5 py-1 rounded-full">
                    {med.soldCount || 0} sold
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 card-surface p-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-[#0877C9] hover:underline">
              Manage All Orders &rarr;
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No orders placed yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-slate-200">
                  <th className="pb-2">Order #</th>
                  <th className="pb-2">Customer</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Payment</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td className="py-2.5 font-semibold text-slate-900">{o.orderNumber}</td>
                    <td className="py-2.5 text-slate-600">{o.customerDetails?.name}</td>
                    <td className="py-2.5 font-semibold">{formatINR(o.totalAmount)}</td>
                    <td className="py-2.5"><StatusBadge status={o.paymentStatus} /></td>
                    <td className="py-2.5"><StatusBadge status={o.orderStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="lg:col-span-4 card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Inventory Alerts</h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-[#0877C9] hover:underline">
              View All
            </Link>
          </div>

          {alerts.expiredBatches.length > 0 && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs space-y-1">
              <p className="font-bold text-rose-800">Expired Batches (Blocked from Sale)</p>
              {alerts.expiredBatches.map((b) => (
                <p key={b._id} className="text-rose-700">
                  Batch {b.batchNumber} ({b.quantityAvailable} units) — Expired {formatDate(b.expiryDate)}
                </p>
              ))}
            </div>
          )}

          {alerts.lowStock.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs space-y-1">
              <p className="font-bold text-amber-800">Low Stock Medicines</p>
              {alerts.lowStock.map((m) => (
                <p key={m._id} className="text-amber-700">
                  {m.name}: {m.availableStock} left (min {m.minStockLevel})
                </p>
              ))}
            </div>
          )}

          {alerts.outOfStock.length === 0 && alerts.lowStock.length === 0 && alerts.expiredBatches.length === 0 && (
            <p className="text-sm text-[#16A36A] font-medium">All inventory levels and expiry dates are healthy.</p>
          )}
        </div>
      </div>
    </div>
  );
}
