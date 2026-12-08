import React, { useCallback, useEffect, useState } from 'react';
import { FiDownload, FiEye, FiX } from 'react-icons/fi';
import api, { downloadProtectedFile } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, formatINR } from '../utils/formatters';

const STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Refunded',
];

export default function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null); // { order, items, payment }
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const q = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const { data } = await api.get(`/orders${q}`);
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const inspectOrder = async (orderId) => {
    try {
      const { data } = await api.get(`/orders/${orderId}`);
      setSelected(data);
      setNextStatus(data.order.orderStatus);
      setNote('');
    } catch {
      toast.error('Failed to load order details');
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selected) return;
    try {
      const { data } = await api.put(`/orders/${selected.order._id}/status`, {
        orderStatus: nextStatus,
        note,
      });
      toast.success(data.message);
      setSelected(null);
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Order Management</h1>
          <p className="text-sm text-slate-500">
            Review orders, enforce prescription verification before dispatch, process refunds, and generate GST invoices
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-48"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading orders..." />
      ) : orders.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No orders match this filter.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8FC] text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="p-3.5">Order #</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Payment</th>
                <th className="p-3.5">Rx</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o._id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-bold text-slate-900">{o.orderNumber}</td>
                  <td className="p-3.5">
                    <div className="font-medium text-slate-800">{o.customerDetails?.name}</div>
                    <div className="text-xs text-slate-500">{o.customerDetails?.mobile}</div>
                  </td>
                  <td className="p-3.5 text-xs text-slate-500">{formatDateTime(o.createdAt)}</td>
                  <td className="p-3.5 font-bold">{formatINR(o.totalAmount)}</td>
                  <td className="p-3.5">
                    <div className="text-xs font-semibold mb-0.5">{o.paymentMethod}</div>
                    <StatusBadge status={o.paymentStatus} />
                  </td>
                  <td className="p-3.5"><StatusBadge status={o.prescriptionStatus} /></td>
                  <td className="p-3.5"><StatusBadge status={o.orderStatus} /></td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => downloadProtectedFile(`/orders/${o._id}/invoice`, `Invoice-${o.orderNumber}.pdf`)}
                      className="inline-flex p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0877C9]"
                      title="Download Invoice"
                    >
                      <FiDownload className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => inspectOrder(o._id)}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <FiEye className="w-3.5 h-3.5" /> Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Detail & Status Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="card-surface w-full max-w-2xl p-6 space-y-5 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl font-bold text-slate-900">Order #{selected.order.orderNumber}</h2>
              <p className="text-xs text-slate-500">
                {selected.order.customerDetails?.name} &bull; {selected.order.customerDetails?.email} &bull;{' '}
                {selected.order.customerDetails?.mobile}
              </p>
            </div>

            {selected.order.requiresPrescription && selected.order.prescriptionStatus !== 'APPROVED' && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 font-medium">
                Pharmacist Gate: This order contains prescription medicines (Rx status: {selected.order.prescriptionStatus}).
                Approve the prescription in the Prescriptions tab before confirming or dispatching.
              </div>
            )}

            <div className="rounded-xl bg-[#F5F8FC] p-4 space-y-2 text-sm">
              {selected.items.map((it) => (
                <div key={it._id} className="flex justify-between">
                  <span>
                    {it.medicineName} &times; {it.quantity}
                  </span>
                  <span className="font-semibold">{formatINR(it.lineTotal)}</span>
                </div>
              ))}
              <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-[#0877C9]">
                <span>Total ({selected.order.paymentMethod} - {selected.order.paymentStatus})</span>
                <span>{formatINR(selected.order.totalAmount)}</span>
              </div>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-3 border-t border-slate-100 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Update Order Status</label>
                  <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="input-field">
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status Note</label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional dispatch or refund note"
                    className="input-field"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSelected(null)} className="btn-secondary">Close</button>
                <button type="submit" className="btn-primary">Save Order Status</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
