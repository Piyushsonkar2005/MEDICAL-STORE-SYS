import React, { useEffect, useState } from 'react';
import { FiLock, FiSave, FiShield } from 'react-icons/fi';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function AdminSettings() {
  const { settings, refreshStore } = useStore();
  const toast = useToast();
  const [form, setForm] = useState(settings);
  const [logoFile, setLogoFile] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    setForm(settings);
    api
      .get('/admin/audit-logs')
      .then(({ data }) => setAuditLogs(data.logs || []))
      .catch(() => {});
  }, [settings]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      const fields = [
        'storeName',
        'storeTagline',
        'storeAddress',
        'contactNumber',
        'emailAddress',
        'drugLicenseNumber',
        'gstNumber',
        'defaultGstPercent',
        'deliveryCharge',
        'freeDeliveryThreshold',
        'pharmacistName',
        'codEnabled',
        'upiEnabled',
        'cardEnabled',
        'razorpayEnabled',
      ];
      fields.forEach((f) => {
        if (form[f] !== undefined) fd.append(f, String(form[f]));
      });
      if (logoFile) fd.append('storeLogo', logoFile);

      await api.put('/admin/settings', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Store settings saved');
      refreshStore();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password update failed');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Store Settings &amp; Security</h1>
        <p className="text-sm text-slate-500">Configure pharmacy branding, GST rules, delivery fees, payment options, and audit logs</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveSettings} className="lg:col-span-8 card-surface p-6 space-y-4">
          <h2 className="font-bold text-slate-900">Store &amp; GST Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Store Name</label>
              <input value={form.storeName || ''} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Store Logo</label>
              <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="input-field py-1.5 text-xs" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Store Address</label>
              <input value={form.storeAddress || ''} onChange={(e) => setForm({ ...form, storeAddress: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Number</label>
              <input value={form.contactNumber || ''} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
              <input value={form.emailAddress || ''} onChange={(e) => setForm({ ...form, emailAddress: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">GSTIN</label>
              <input value={form.gstNumber || ''} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Drug License Number</label>
              <input value={form.drugLicenseNumber || ''} onChange={(e) => setForm({ ...form, drugLicenseNumber: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Charge (INR)</label>
              <input type="number" value={form.deliveryCharge ?? 49} onChange={(e) => setForm({ ...form, deliveryCharge: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Free Delivery Threshold (INR)</label>
              <input type="number" value={form.freeDeliveryThreshold ?? 499} onChange={(e) => setForm({ ...form, freeDeliveryThreshold: e.target.value })} className="input-field" />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-2 text-sm">
            {[
              ['codEnabled', 'Cash on Delivery'],
              ['upiEnabled', 'UPI'],
              ['cardEnabled', 'Cards'],
              ['razorpayEnabled', 'Razorpay'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <button type="submit" className="btn-primary">
            <FiSave className="w-4 h-4" /> Save Settings
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="lg:col-span-4 card-surface p-6 space-y-4 self-start">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <FiLock className="text-[#0877C9]" /> Admin Password Change
          </h2>
          <input
            type="password"
            required
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="input-field"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="input-field"
          />
          <button type="submit" className="btn-secondary w-full">Update Password</button>
        </form>
      </div>

      {/* Audit Logs */}
      <div className="card-surface p-6 overflow-x-auto">
        <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
          <FiShield className="text-[#16A36A]" /> Admin Security Audit Logs
        </h2>
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F5F8FC] uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="p-3">Timestamp</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Entity</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {auditLogs.slice(0, 25).map((log) => (
              <tr key={log._id}>
                <td className="p-3 text-slate-500">{formatDateTime(log.createdAt)}</td>
                <td className="p-3 font-medium">{log.actorEmail || 'System'}</td>
                <td className="p-3 font-bold text-[#0877C9]">{log.action}</td>
                <td className="p-3">{log.entity}</td>
                <td className="p-3 text-slate-600 font-mono">{JSON.stringify(log.details || {})}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
