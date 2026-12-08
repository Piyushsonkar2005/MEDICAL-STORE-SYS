import React from 'react';
import { Link } from 'react-router-dom';
import { FiHeart, FiShoppingCart, FiStar } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { formatDate, formatINR, resolveAssetUrl } from '../utils/formatters';

export default function MedicineCard({ medicine }) {
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const inWishlist = isInWishlist(medicine._id);
  const outOfStock = medicine.availableStock <= 0 || medicine.isExpired;

  return (
    <div className="card-surface flex flex-col overflow-hidden transition hover:shadow-md hover:border-[#0877C9]/40 group">
      <div className="relative aspect-[4/3] bg-[#F5F8FC] overflow-hidden">
        <Link to={`/medicines/${medicine._id}`} className="block w-full h-full">
          <img
            src={resolveAssetUrl(medicine.image)}
            alt={medicine.name}
            className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {medicine.prescriptionRequired ? (
            <span className="rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 text-[11px] font-bold">
              Rx Required
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold">
              OTC
            </span>
          )}
          {medicine.discountPercent > 0 && (
            <span className="rounded-full bg-[#16A36A] text-white px-2 py-0.5 text-[11px] font-bold">
              {medicine.discountPercent}% OFF
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(medicine._id)}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition ${
            inWishlist
              ? 'bg-rose-500 text-white'
              : 'bg-white/90 text-slate-500 hover:text-rose-500'
          }`}
        >
          <FiHeart className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
          <span className="truncate font-medium text-[#0877C9]">
            {medicine.category?.name || 'Healthcare'}
          </span>
          {medicine.averageRating > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
              <FiStar className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {medicine.averageRating}
            </span>
          )}
        </div>

        <Link
          to={`/medicines/${medicine._id}`}
          className="font-semibold text-slate-900 text-base leading-snug hover:text-[#0877C9] line-clamp-1"
        >
          {medicine.name}
        </Link>
        <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
          {medicine.genericName} &bull; {medicine.packSize}
        </p>

        <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Mfr: {medicine.brandName}</span>
          <span>Exp: {formatDate(medicine.expiryDate)}</span>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {formatINR(medicine.sellingPrice)}
              </span>
              {medicine.mrp > medicine.sellingPrice && (
                <span className="text-xs text-slate-400 line-through">
                  {formatINR(medicine.mrp)}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-medium ${
                outOfStock
                  ? 'text-rose-600'
                  : medicine.availableStock <= (medicine.minStockLevel || 10)
                  ? 'text-amber-600'
                  : 'text-[#16A36A]'
              }`}
            >
              {outOfStock
                ? medicine.isExpired
                  ? 'Expired / Unavailable'
                  : 'Out of Stock'
                : `${medicine.availableStock} in stock`}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(medicine._id, 1)}
            className="btn-primary py-2 px-3 text-xs"
          >
            <FiShoppingCart className="w-3.5 h-3.5" />
            <span>{outOfStock ? 'Unavailable' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
