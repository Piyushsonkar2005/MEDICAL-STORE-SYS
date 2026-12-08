import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiDownload, FiXCircle } from 'react-icons/fi';
import api, { downloadProtectedFile } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, formatDateTime, formatINR, resolveAssetUrl } from '../utils/formatters';

const STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
      setItems(data.items || []);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`, {
        reason: 'Cancelled by customer from order tracking page',
      });
      toast.success(data.message);
      setCancelOpen(false);
      loadOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel order');
    }
  };

  if (loading) return <LoadingSpinner label="Loading order details..." />;
  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="font-bold text-lg mb-3">Order not found</p>
        <Link to="/orders" className="btn-primary">
          Back to Orders
        </Link>
      </div>
    );
  }

  const currentStepIdx = STEPS.indexOf(order.orderStatus);
  const canCancel = ['Pending', 'Confirmed', 'Processing'].includes(order.orderStatus);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0877C9] hover:underline mb-2">
            <FiArrowLeft className="w-4 h-4" /> Back to My Orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">Order #{order.orderNumber}</h1>
            <StatusBadge status={order.orderStatus} />
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="text-xs text-slate-500 mt-1">Placed on {formatDateTime(order.createdAt)}</p>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => downloadProtectedFile(`/orders/${order._id}/invoice`, `Invoice-${order.orderNumber}.pdf`)}
            className="btn-secondary"
          >
            <FiDownload className="w-4 h-4" /> Download GST Invoice
          </button>
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              <FiXCircle className="w-4 h-4" /> Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Progress Tracker */}
      {!['Cancelled', 'Refunded'].includes(order.orderStatus) && (
        <div className="card-surface p-6 overflow-x-auto">
          <h2 className="text-sm font-bold text-slate-900 mb-5">Live Fulfillment Timeline</h2>
          <div className="grid grid-cols-6 min-w-[600px] gap-2">
            {STEPS.map((step, i) => {
              const done = currentStepIdx >= i;
              return (
                <div key={step} className="flex flex-col items-center text-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-2 ${
                      done ? 'bg-[#16A36A] text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {done ? <FiCheckCircle className="w-4 h-4" /> : i + 1}
                  </div>
                  <span className={`text-xs font-semibold ${done ? 'text-slate-900' : 'text-slate-400'}`}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Items */}
          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">Ordered Medicines</h2>
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={item._id} className="py-3.5 flex items-center gap-4">
                  <img
                    src={resolveAssetUrl(item.image)}
                    alt={item.medicineName}
                    className="w-16 h-14 rounded-xl object-cover bg-[#F5F8FC]"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/medicines/${item.medicine}`}
                      className="font-semibold text-slate-900 hover:text-[#0877C9] block truncate"
                    >
                      {item.medicineName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Qty: {item.quantity} &times; {formatINR(item.unitPrice)} (GST {item.gstPercent}%)
                    </p>
                    {item.batchAllocations?.length > 0 && (
                      <p className="text-[11px] text-[#16A36A] mt-0.5">
                        FEFO Batch:{' '}
                        {item.batchAllocations
                          .map((b) => `${b.batchNumber} (Exp ${formatDate(b.expiryDate)})`)
                          .join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-slate-900">{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* History Log */}
          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-slate-900 mb-3">Status Activity Log</h2>
            <div className="space-y-2.5 text-sm">
              {(order.statusHistory || []).map((entry, idx) => (
                <div key={idx} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2 last:border-0">
                  <div>
                    <span className="font-semibold text-slate-900">{entry.status}</span>
                    {entry.note && <p className="text-xs text-slate-500">{entry.note}</p>}
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{formatDateTime(entry.timestamp)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="card-surface p-6 space-y-3 text-sm">
            <h2 className="text-base font-bold text-slate-900">Delivery &amp; Payment</h2>
            <p className="font-semibold text-slate-800">{order.customerDetails?.name}</p>
            <p className="text-slate-600 text-xs leading-relaxed">
              {order.customerDetails?.addressLine}, {order.customerDetails?.city},{' '}
              {order.customerDetails?.state} - {order.customerDetails?.pinCode}
            </p>
            <p className="text-xs text-slate-600">Mobile: {order.customerDetails?.mobile}</p>
            <hr className="border-slate-100" />
            <div className="flex justify-between text-slate-600">
              <span>Payment Method</span>
              <span className="font-semibold text-slate-900">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Prescription Status</span>
              <StatusBadge status={order.prescriptionStatus} />
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST Included</span>
              <span>{formatINR(order.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery</span>
              <span>{order.deliveryCharge === 0 ? 'FREE' : formatINR(order.deliveryCharge)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-[#0877C9] pt-2 border-t border-slate-100">
              <span>Grand Total</span>
              <span>{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={cancelOpen}
        danger
        title="Cancel This Order?"
        message="Eligible stock will be automatically restored to pharmacy inventory and any online payment will be marked for refund."
        confirmLabel="Yes, Cancel Order"
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
