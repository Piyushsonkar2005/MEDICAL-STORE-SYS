import React from 'react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-9 h-9 rounded-full border-3 border-slate-200 border-t-[#0877C9] animate-spin" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card-surface p-10 text-center flex flex-col items-center justify-center max-w-lg mx-auto">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#E8F4FD] text-[#0877C9] flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1.5 mb-5">{description}</p>}
      {action}
    </div>
  );
}
