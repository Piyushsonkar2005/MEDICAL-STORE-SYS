import React from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiArrowRight, FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { EmptyState, LoadingSpinner } from '../components/LoadingSpinner';
import { formatINR, resolveAssetUrl } from '../utils/formatters';

export default function CartPage() {
  const { items, summary, cartLoading, updateQuantity, removeFromCart } = useCart();

  if (cartLoading) return <LoadingSpinner label="Loading your cart..." />;

  if (items.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14">
        <EmptyState
          icon={FiShoppingBag}
          title="Your medical cart is empty"
          description="Browse genuine medicines, wellness supplements, and healthcare essentials to start your order."
          action={
            <Link to="/medicines" className="btn-primary">
              Browse Medicines
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6">
        Shopping Cart ({summary.itemsCount} item{summary.itemsCount === 1 ? '' : 's'})
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {summary.requiresPrescription && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-900">
              <FiAlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Prescription Required Notice</p>
                <p className="text-xs mt-0.5">
                  One or more items in your cart require a valid doctor prescription. You can attach or upload it at checkout for pharmacist verification.
                </p>
              </div>
            </div>
          )}

          {items.map((item) => (
            <div key={item._id} className="card-surface p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <img
                src={resolveAssetUrl(item.medicine.image)}
                alt={item.medicine.name}
                className="w-24 h-20 rounded-xl object-cover bg-[#F5F8FC] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <Link
                  to={`/medicines/${item.medicine._id}`}
                  className="font-bold text-slate-900 hover:text-[#0877C9] block truncate"
                >
                  {item.medicine.name}
                </Link>
                <p className="text-xs text-slate-500">
                  {item.medicine.genericName} &bull; {item.medicine.packSize}
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-xs">
                  {item.medicine.prescriptionRequired && (
                    <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 font-semibold">
                      Rx Required
                    </span>
                  )}
                  <span className="text-slate-500">Max available: {item.maxStock}</span>
                </div>
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="flex items-center border border-slate-200 rounded-xl">
                  <button
                    type="button"
                    disabled={item.quantity <= 1}
                    onClick={() => updateQuantity(item._id, item.quantity - 1)}
                    className="px-3 py-1.5 font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    -
                  </button>
                  <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.maxStock}
                    onClick={() => updateQuantity(item._id, item.quantity + 1)}
                    className="px-3 py-1.5 font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                <div className="text-right min-w-[85px]">
                  <div className="font-bold text-slate-900">{formatINR(item.lineTotal)}</div>
                  {item.lineMrp > item.lineTotal && (
                    <div className="text-xs text-slate-400 line-through">{formatINR(item.lineMrp)}</div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item._id)}
                  aria-label="Remove item"
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="card-surface p-6 space-y-4 sticky top-24">
            <h2 className="text-lg font-bold text-slate-900">Bill Summary</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Total MRP</span>
                <span>{formatINR(summary.mrpTotal)}</span>
              </div>
              <div className="flex justify-between text-[#16A36A] font-medium">
                <span>Medicine Discount</span>
                <span>- {formatINR(summary.discount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal (Incl. {formatINR(summary.taxAmount)} GST)</span>
                <span>{formatINR(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charges</span>
                <span>
                  {summary.deliveryCharge === 0 ? (
                    <span className="text-[#16A36A] font-semibold">FREE</span>
                  ) : (
                    formatINR(summary.deliveryCharge)
                  )}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-bold text-slate-900">
                <span>Final Amount</span>
                <span className="text-[#0877C9]">{formatINR(summary.finalAmount)}</span>
              </div>
            </div>

            {summary.deliveryCharge > 0 && (
              <p className="text-xs text-slate-500 bg-[#F5F8FC] rounded-xl p-2.5">
                Add {formatINR(summary.freeDeliveryThreshold - summary.subtotal)} more for FREE delivery!
              </p>
            )}

            <Link to="/checkout" className="btn-primary w-full py-3">
              <span>Proceed to Checkout</span>
              <FiArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
