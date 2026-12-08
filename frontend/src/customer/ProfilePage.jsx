import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiMapPin, FiMessageSquare, FiPlus, FiTrash2, FiUser } from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';

export default function ProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: user?.name || '',
    mobile: user?.phone || '',
    addressLine: '',
    city: '',
    state: '',
    pinCode: '',
    isDefault: true,
  });
  const [complaints, setComplaints] = useState([]);
  const [complaintForm, setComplaintForm] = useState({ subject: '', message: '' });

  useEffect(() => {
    Promise.all([api.get('/addresses'), api.get('/complaints')])
      .then(([aRes, cRes]) => {
        setAddresses(aRes.data.addresses || []);
        setComplaints(cRes.data.complaints || []);
      })
      .catch(() => {});
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', profile);
      updateLocalUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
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

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/addresses', newAddr);
      setAddresses((prev) => [data.address, ...prev]);
      setNewAddr({
        label: 'Home',
        fullName: user?.name || '',
        mobile: user?.phone || '',
        addressLine: '',
        city: '',
        state: '',
        pinCode: '',
        isDefault: false,
      });
      toast.success('Address saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add address');
    }
  };

  const handleDeleteAddress = async (id) => {
    await api.delete(`/addresses/${id}`);
    setAddresses((prev) => prev.filter((a) => a._id !== id));
    toast.info('Address deleted');
  };

  const handleComplaint = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/complaints', complaintForm);
      setComplaints((prev) => [data.complaint, ...prev]);
      setComplaintForm({ subject: '', message: '' });
      toast.success('Support ticket submitted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit ticket');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">My Account</h1>
          <p className="text-sm text-slate-500">Manage personal profile, saved addresses, security, and support</p>
        </div>
        <div className="flex gap-2">
          <Link to="/orders" className="btn-secondary text-xs">Order History</Link>
          <Link to="/wishlist" className="btn-secondary text-xs">Wishlist</Link>
          <Link to="/prescriptions" className="btn-secondary text-xs">Prescriptions</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Info */}
        <form onSubmit={handleProfileSave} className="card-surface p-6 space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <FiUser className="text-[#0877C9]" /> Personal Information
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email (Read-only)</label>
            <input type="email" disabled value={user?.email || ''} className="input-field bg-slate-50 text-slate-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mobile Number</label>
            <input
              type="tel"
              required
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary">Save Profile</button>
        </form>

        {/* Change Password */}
        <form onSubmit={handlePasswordChange} className="card-surface p-6 space-y-4">
          <h2 className="font-bold text-slate-900">Change Password</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-secondary">Update Password</button>
        </form>
      </div>

      {/* Saved Addresses */}
      <div className="card-surface p-6 space-y-5">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <FiMapPin className="text-[#16A36A]" /> Saved Addresses
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {addresses.map((addr) => (
            <div key={addr._id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#0877C9] mb-1">
                  <span>{addr.label}</span>
                  {addr.isDefault && <span className="bg-emerald-50 text-[#16A36A] px-2 py-0.5 rounded-full">Default</span>}
                </div>
                <p className="font-semibold text-sm text-slate-900">{addr.fullName}</p>
                <p className="text-xs text-slate-600 mt-1">
                  {addr.addressLine}, {addr.city}, {addr.state} - {addr.pinCode}
                </p>
                <p className="text-xs text-slate-500 mt-1">Mobile: {addr.mobile}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteAddress(addr._id)}
                className="mt-3 text-xs text-rose-600 font-semibold flex items-center gap-1 hover:underline self-start"
              >
                <FiTrash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddAddress} className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Label (Home / Office)"
            value={newAddr.label}
            onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Recipient Name"
            value={newAddr.fullName}
            onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
            className="input-field"
          />
          <input
            type="tel"
            required
            placeholder="Mobile (10 digits)"
            value={newAddr.mobile}
            onChange={(e) => setNewAddr({ ...newAddr, mobile: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Street Address"
            value={newAddr.addressLine}
            onChange={(e) => setNewAddr({ ...newAddr, addressLine: e.target.value })}
            className="input-field sm:col-span-3"
          />
          <input
            type="text"
            required
            placeholder="City"
            value={newAddr.city}
            onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="State"
            value={newAddr.state}
            onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
            className="input-field"
          />
          <div className="flex gap-2">
            <input
              type="text"
              required
              pattern="[0-9]{6}"
              placeholder="PIN Code"
              value={newAddr.pinCode}
              onChange={(e) => setNewAddr({ ...newAddr, pinCode: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-accent shrink-0">
              <FiPlus className="w-4 h-4" /> Add
            </button>
          </div>
        </form>
      </div>

      {/* Complaints / Support */}
      <div className="card-surface p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleComplaint} className="lg:col-span-5 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <FiMessageSquare className="text-[#0877C9]" /> Customer Support / Complaint
          </h2>
          <input
            type="text"
            required
            placeholder="Subject (e.g. Delivery delay or damaged strip)"
            value={complaintForm.subject}
            onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={3}
            required
            placeholder="Describe your issue..."
            value={complaintForm.message}
            onChange={(e) => setComplaintForm({ ...complaintForm, message: e.target.value })}
            className="input-field"
          />
          <button type="submit" className="btn-primary">Submit Ticket</button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          <h3 className="font-bold text-sm text-slate-700">My Support Tickets</h3>
          {complaints.length === 0 ? (
            <p className="text-sm text-slate-500">No support tickets submitted.</p>
          ) : (
            complaints.map((c) => (
              <div key={c._id} className="rounded-xl bg-[#F5F8FC] p-3.5 border border-slate-200/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900">{c.subject}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-xs text-slate-600 mt-1">{c.message}</p>
                {c.adminResponse && (
                  <p className="text-xs text-[#0877C9] font-medium mt-1.5">
                    Pharmacy Reply: {c.adminResponse}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
