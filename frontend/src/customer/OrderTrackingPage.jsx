import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiDownload, FiEye, FiPackage } from 'react-icons/fi';
import api, { downloadProtectedFile } from '../services/api';
import { EmptyState, LoadingSpinner } from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, formatINR } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export default function OrderTrackingPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/orders')
      .then(({ data }) => setOrders(data.orders || []))
      .finally(() => setLoading(false));
  }, []);

  const handleInvoice = async (order) => {
    try {
      await downloadProtectedFile(`/orders/${order._id}/invoice`, `Invoice-${order.orderNumber}.pdf`);
    } catch {
      toast.error('Failed to download invoice PDF');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your orders..." />;

  if (orders.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14">
        <EmptyState
          icon={FiPackage}
          title="No orders placed yet"
          description="Your medicine orders, invoices, and real-time tracking timeline will appear here."
          action={
            <Link to="/medicines" className="btn-primary">
              Start Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">My Orders &amp; Tracking</h1>
        <p className="text-sm text-slate-500">Track delivery progress, prescription verification, and GST invoices</p>
      </div>

      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order._id} className="card-surface p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-bold text-slate-900 text-base">{order.orderNumber}</span>
                <StatusBadge status={order.orderStatus} />
                <StatusBadge status={order.paymentStatus} />
                {order.requiresPrescription && (
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    Rx: {order.prescriptionStatus}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Placed on {formatDateTime(order.createdAt)} &bull; {order.itemsCount} item(s) &bull; Method: {order.paymentMethod}
              </p>
              <p className="text-xs text-slate-600">
                Delivering to: {order.customerDetails?.city}, {order.customerDetails?.state} ({order.customerDetails?.pinCode})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-right mr-2">
                <span className="text-xs text-slate-400 block">Total</span>
                <span className="text-lg font-extrabold text-[#0877C9]">{formatINR(order.totalAmount)}</span>
              </div>
              <button
                type="button"
                onClick={() => handleInvoice(order)}
                className="btn-secondary py-2 px-3 text-xs"
              >
                <FiDownload className="w-3.5 h-3.5" /> Invoice
              </button>
              <Link to={`/orders/${order._id}`} className="btn-primary py-2 px-3.5 text-xs">
                <FiEye className="w-3.5 h-3.5" /> Track Order
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
