import React from 'react';

const STYLE_MAP = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-100 text-sky-800 border-sky-200',
  Processing: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Shipped: 'bg-blue-100 text-blue-800 border-blue-200',
  'Out for Delivery': 'bg-cyan-100 text-cyan-800 border-cyan-200',
  Delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  Refunded: 'bg-slate-200 text-slate-700 border-slate-300',
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  FAILED: 'bg-rose-100 text-rose-800 border-rose-200',
  REFUNDED: 'bg-slate-200 text-slate-700 border-slate-300',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
  NOT_REQUIRED: 'bg-slate-100 text-slate-600 border-slate-200',
  ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  EXPIRED: 'bg-rose-100 text-rose-800 border-rose-200',
  DEPLETED: 'bg-slate-100 text-slate-600 border-slate-200',
  OPEN: 'bg-amber-100 text-amber-800 border-amber-200',
  IN_PROGRESS: 'bg-sky-100 text-sky-800 border-sky-200',
  RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CLOSED: 'bg-slate-200 text-slate-700 border-slate-300',
};

export default function StatusBadge({ status }) {
  const cls = STYLE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status}
    </span>
  );
}
