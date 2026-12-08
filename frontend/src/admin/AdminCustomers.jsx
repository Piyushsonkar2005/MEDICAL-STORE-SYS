import React, { useCallback, useEffect, useState } from 'react';
import { FiEye, FiLock, FiMessageSquare, FiUnlock, FiX } from 'react-icons/fi';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, formatINR } from '../utils/formatters';

export default function AdminCustomers() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileModal, setProfileModal] = useState(null);
  const [replyMap, setReplyMap] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [custRes, compRes] = await Promise.all([api.get('/customers'), api.get('/complaints')]);
      setCustomers(custRes.data.customers || []);
      setComplaints(compRes.data.complaints || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleBlock = async (cust) => {
    try {
      const { data } = await api.put(`/customers/${cust._id}`, { isBlocked: !cust.isBlocked });
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const viewCustomer = async (id) => {
    const { data } = await api.get(`/customers/${id}`);
    setProfileModal(data);
  };

  const handleComplaintUpdate = async (c, status) => {
    try {
      await api.put(`/complaints/${c._id}`, {
        status,
        adminResponse: replyMap[c._id] || c.adminResponse || 'Reviewed by MedCare support.',
      });
      toast.success('Complaint updated');
      loadData();
    } catch {
      toast.error('Failed to update complaint');
    }
  };

  if (loading) return <LoadingSpinner label="Loading customer records..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customer Management</h1>
        <p className="text-sm text-slate-500">View registered profiles, order history, block/unblock accounts, and resolve complaints</p>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F8FC] text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Contact</th>
              <th className="p-3.5">Orders</th>
              <th className="p-3.5">Total Spent</th>
              <th className="p-3.5">Account Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="p-3.5 font-semibold text-slate-900">{c.name}</td>
                <td className="p-3.5 text-xs text-slate-600">
                  <div>{c.email}</div>
                  <div>{c.phone}</div>
                </td>
                <td className="p-3.5">{c.ordersCount || 0}</td>
                <td className="p-3.5 font-bold">{formatINR(c.totalSpent)}</td>
                <td className="p-3.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      c.isBlocked ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {c.isBlocked ? 'Blocked' : 'Active'}
                  </span>
                </td>
                <td className="p-3.5 text-right space-x-2">
                  <button type="button" onClick={() => viewCustomer(c._id)} className="btn-secondary py-1.5 px-3 text-xs">
                    <FiEye className="w-3.5 h-3.5" /> Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBlock(c)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                      c.isBlocked
                        ? 'border-emerald-200 text-emerald-700 bg-emerald-50'
                        : 'border-rose-200 text-rose-700 bg-rose-50'
                    }`}
                  >
                    {c.isBlocked ? <FiUnlock className="w-3.5 h-3.5" /> : <FiLock className="w-3.5 h-3.5" />}
                    {c.isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Customer Complaints */}
      <div className="card-surface p-6 space-y-4">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <FiMessageSquare className="text-[#0877C9]" /> Customer Complaints &amp; Support
        </h2>
        {complaints.length === 0 ? (
          <p className="text-sm text-slate-500">No complaints logged.</p>
        ) : (
          <div className="space-y-3">
            {complaints.map((comp) => (
              <div key={comp._id} className="rounded-xl bg-[#F5F8FC] p-4 border border-slate-200/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-slate-900">{comp.subject}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      by {comp.user?.name} ({comp.user?.email})
                    </span>
                  </div>
                  <StatusBadge status={comp.status} />
                </div>
                <p className="text-sm text-slate-700">{comp.message}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Write admin response..."
                    value={replyMap[comp._id] ?? comp.adminResponse ?? ''}
                    onChange={(e) => setReplyMap({ ...replyMap, [comp._id]: e.target.value })}
                    className="input-field flex-1 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleComplaintUpdate(comp, 'IN_PROGRESS')}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    In Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => handleComplaintUpdate(comp, 'RESOLVED')}
                    className="btn-accent py-1.5 px-3 text-xs"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="card-surface w-full max-w-xl p-6 space-y-4 relative max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setProfileModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <FiX className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900">{profileModal.customer.name}</h2>
            <p className="text-xs text-slate-500">
              {profileModal.customer.email} &bull; {profileModal.customer.phone}
            </p>
            <h3 className="font-bold text-sm text-slate-800 pt-2">Order History ({profileModal.orders.length})</h3>
            {profileModal.orders.length === 0 ? (
              <p className="text-xs text-slate-500">No orders placed yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {profileModal.orders.map((o) => (
                  <div key={o._id} className="flex items-center justify-between bg-[#F5F8FC] p-2.5 rounded-lg">
                    <div>
                      <span className="font-bold">{o.orderNumber}</span>
                      <span className="ml-2 text-slate-500">{formatDateTime(o.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{formatINR(o.totalAmount)}</span>
                      <StatusBadge status={o.orderStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
