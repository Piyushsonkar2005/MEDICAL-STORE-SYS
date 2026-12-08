import React from 'react';
import { Link } from 'react-router-dom';
import { FiHeart, FiShoppingCart, FiTrash2 } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { EmptyState } from '../components/LoadingSpinner';
import { formatINR, resolveAssetUrl } from '../utils/formatters';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useCart();

  const handleMoveToCart = async (med) => {
    const ok = await addToCart(med._id, 1);
    if (ok) {
      await toggleWishlist(med._id);
    }
  };

  if (wishlist.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14">
        <EmptyState
          icon={FiHeart}
          title="Your wishlist is empty"
          description="Save medicines and wellness essentials you reorder frequently."
          action={
            <Link to="/medicines" className="btn-primary">
              Explore Medicines
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6">
        Saved Wishlist ({wishlist.length})
      </h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {wishlist.map((med) => (
          <div key={med._id} className="card-surface p-4 flex flex-col">
            <Link to={`/medicines/${med._id}`} className="aspect-[4/3] bg-[#F5F8FC] rounded-xl overflow-hidden mb-3">
              <img
                src={resolveAssetUrl(med.image)}
                alt={med.name}
                className="w-full h-full object-cover"
              />
            </Link>
            <Link to={`/medicines/${med._id}`} className="font-bold text-slate-900 hover:text-[#0877C9] line-clamp-1">
              {med.name}
            </Link>
            <p className="text-xs text-slate-500 mt-0.5">{med.genericName}</p>
            <div className="mt-2 font-bold text-slate-900">{formatINR(med.sellingPrice)}</div>
            <div className="mt-auto pt-4 flex gap-2">
              <button
                type="button"
                disabled={med.availableStock <= 0}
                onClick={() => handleMoveToCart(med)}
                className="btn-primary flex-1 py-2 text-xs"
              >
                <FiShoppingCart className="w-3.5 h-3.5" /> Move to Cart
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(med._id)}
                aria-label="Remove from wishlist"
                className="btn-secondary py-2 px-3 text-rose-600"
              >
                <FiTrash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
