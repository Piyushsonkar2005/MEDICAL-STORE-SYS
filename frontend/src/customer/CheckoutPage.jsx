import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiCreditCard, FiFileText, FiLock, FiShield, FiUpload } from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, summary, fetchCartAndWishlist } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedRxId, setSelectedRxId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [submitting, setSubmitting] = useState(false);

  // Inline Rx upload state
  const [rxFile, setRxFile] = useState(null);
  const [rxPatient, setRxPatient] = useState(user?.name || '');
  const [rxDoctor, setRxDoctor] = useState('');
  const [uploadingRx, setUploadingRx] = useState(false);

  // Payment gateway modal state
  const [gatewayModal, setGatewayModal] = useState(null); // { order, paymentGateway }

  const [form, setForm] = useState({
    name: user?.name || '',
    mobile: user?.phone || '',
    email: user?.email || '',
    addressLine: '',
    city: '',
    state: '',
    pinCode: '',
  });

  useEffect(() => {
    Promise.all([api.get('/addresses'), api.get('/prescriptions')])
      .then(([addrRes, rxRes]) => {
        const list = addrRes.data.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setForm({
            name: def.fullName,
            mobile: def.mobile,
            email: user?.email || '',
            addressLine: def.addressLine,
            city: def.city,
            state: def.state,
            pinCode: def.pinCode,
          });
        }
        const rxs = (rxRes.data.prescriptions || []).filter((r) => r.status !== 'REJECTED');
        setPrescriptions(rxs);
        if (rxs[0]) setSelectedRxId(rxs[0]._id);
      })
      .catch(() => {});
  }, [user]);

  const applyAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      name: addr.fullName,
      mobile: addr.mobile,
      addressLine: addr.addressLine,
      city: addr.city,
      state: addr.state,
      pinCode: addr.pinCode,
    }));
  };

  const handleInlineRxUpload = async (e) => {
    e.preventDefault();
    if (!rxFile) return toast.error('Select a prescription image or PDF');
    setUploadingRx(true);
    try {
      const fd = new FormData();
      fd.append('file', rxFile);
      fd.append('patientName', rxPatient || form.name);
      fd.append('doctorName', rxDoctor);
      const { data } = await api.post('/prescriptions', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Prescription uploaded!');
      setPrescriptions((prev) => [data.prescription, ...prev]);
      setSelectedRxId(data.prescription._id);
      setRxFile(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingRx(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error('Your cart is empty');
    if (summary.requiresPrescription && !selectedRxId) {
      return toast.error('Please upload or select a prescription for Rx medicines.');
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        customerDetails: form,
        paymentMethod,
        prescriptionId: summary.requiresPrescription ? selectedRxId : null,
      });

      if (paymentMethod === 'COD') {
        await fetchCartAndWishlist();
        toast.success(`Order ${data.order.orderNumber} placed!`);
        navigate(`/orders/${data.order._id}`, { replace: true });
      } else {
        setGatewayModal({ order: data.order, paymentGateway: data.paymentGateway });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not place order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSandboxGateway = async () => {
    if (!gatewayModal) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/payments/sandbox-complete', {
        orderId: gatewayModal.order._id,
      });
      await fetchCartAndWishlist();
      toast.success('Payment verified and order confirmed!');
      navigate(`/orders/${data.order._id}`, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0 && !gatewayModal) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-sm text-slate-500 mb-5">Add medicines before proceeding to checkout.</p>
        <button type="button" onClick={() => navigate('/medicines')} className="btn-primary">
          Browse Medicines
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6">Secure Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {/* Saved Addresses */}
          {addresses.length > 0 && (
            <div className="card-surface p-5">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Saved Delivery Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => applyAddress(addr)}
                    className="text-left rounded-xl border border-slate-200 p-3 hover:border-[#0877C9] hover:bg-[#F5F8FC] transition"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#0877C9] mb-1">
                      <span>{addr.label}</span>
                      {addr.isDefault && <span>Default</span>}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{addr.fullName}</p>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {addr.addressLine}, {addr.city}, {addr.state} - {addr.pinCode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Form */}
          <div className="card-surface p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">1. Delivery Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Address</label>
                <input
                  type="text"
                  required
                  value={form.addressLine}
                  onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                  placeholder="House/Flat No, Street, Landmark"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    pattern="[0-9]{6}"
                    value={form.pinCode}
                    onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                    placeholder="560001"
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Prescription Section */}
          {summary.requiresPrescription && (
            <div className="card-surface p-6 space-y-4 border-amber-200 bg-amber-50/30">
              <div className="flex items-center gap-2">
                <FiFileText className="w-5 h-5 text-amber-600" />
                <h2 className="text-lg font-bold text-slate-900">2. Attach Doctor Prescription (Mandatory)</h2>
              </div>
              <p className="text-xs text-slate-600">
                Your order includes Rx medicines. Our licensed pharmacist will verify your prescription before dispatch.
              </p>

              {prescriptions.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">Select Uploaded Prescription</label>
                  <select
                    value={selectedRxId}
                    onChange={(e) => setSelectedRxId(e.target.value)}
                    className="input-field"
                  >
                    <option value="">-- Choose Prescription --</option>
                    {prescriptions.map((rx) => (
                      <option key={rx._id} value={rx._id}>
                        {rx.patientName} ({rx.fileName}) — {rx.status}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FiUpload className="w-4 h-4 text-[#0877C9]" /> Or Upload New Prescription (JPG, PNG, PDF)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Patient Name"
                    value={rxPatient}
                    onChange={(e) => setRxPatient(e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Doctor Name (optional)"
                    value={rxDoctor}
                    onChange={(e) => setRxDoctor(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                    className="text-xs text-slate-600"
                  />
                  <button
                    type="button"
                    disabled={uploadingRx || !rxFile}
                    onClick={handleInlineRxUpload}
                    className="btn-secondary py-2 text-xs"
                  >
                    {uploadingRx ? 'Uploading...' : 'Upload & Attach'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Payment Options */}
          <div className="card-surface p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {summary.requiresPrescription ? '3.' : '2.'} Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'COD', title: 'Cash on Delivery', desc: 'Pay by cash or UPI upon doorstep delivery' },
                { id: 'UPI', title: 'UPI Instant Pay', desc: 'GPay, PhonePe, Paytm, BHIM via Razorpay' },
                { id: 'CARD', title: 'Debit / Credit Card', desc: 'Visa, Mastercard, RuPay secure checkout' },
                { id: 'RAZORPAY', title: 'Razorpay Gateway', desc: 'Netbanking, Wallets & Cards (INR)' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`cursor-pointer rounded-xl border p-4 flex items-start gap-3 transition ${
                    paymentMethod === opt.id
                      ? 'border-[#0877C9] bg-[#E8F4FD]/60'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="mt-1"
                  />
                  <div>
                    <div className="font-semibold text-sm text-slate-900">{opt.title}</div>
                    <div className="text-xs text-slate-500">{opt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-4">
          <div className="card-surface p-6 space-y-4 sticky top-24">
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item._id} className="flex justify-between text-sm py-1.5 border-b border-slate-100">
                  <div className="pr-2">
                    <p className="font-medium text-slate-800 line-clamp-1">{item.medicine.name}</p>
                    <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                  </div>
                  <span className="font-semibold text-slate-900 shrink-0">{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm pt-2">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal (Incl. GST)</span>
                <span>{formatINR(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#16A36A]">
                <span>Total Savings</span>
                <span>- {formatINR(summary.discount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge</span>
                <span>{summary.deliveryCharge === 0 ? 'FREE' : formatINR(summary.deliveryCharge)}</span>
              </div>
              <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-bold text-slate-900">
                <span>Payable Amount</span>
                <span className="text-[#0877C9]">{formatINR(summary.finalAmount)}</span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-accent w-full py-3 text-base">
              <FiLock className="w-4 h-4" />
              <span>{submitting ? 'Processing...' : `Place Order (${formatINR(summary.finalAmount)})`}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Razorpay / Payment Gateway Verification Modal */}
      {gatewayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="card-surface w-full max-w-md p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#0877C9] text-white flex items-center justify-center">
                <FiCreditCard className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Complete {gatewayModal.order.paymentMethod} Payment</h3>
                <p className="text-xs text-slate-500">Order #{gatewayModal.order.orderNumber}</p>
              </div>
            </div>

            <div className="rounded-xl bg-[#F5F8FC] p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Gateway Order ID</span>
                <span className="font-mono text-xs text-slate-800">{gatewayModal.paymentGateway?.gatewayOrderId}</span>
              </div>
              <div className="flex justify-between font-bold text-base">
                <span>Amount</span>
                <span className="text-[#0877C9]">{formatINR(gatewayModal.order.totalAmount)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#16A36A] pt-1">
                <FiShield className="w-4 h-4" />
                <span>HMAC-SHA256 signature verification enforced before stock deduction</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSandboxGateway}
                className="btn-accent w-full py-3"
              >
                <FiCheckCircle className="w-4 h-4" />
                <span>{submitting ? 'Verifying Signature...' : 'Authorize & Complete Payment'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/orders/${gatewayModal.order._id}`)}
                className="btn-secondary w-full"
              >
                Pay Later / View Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
