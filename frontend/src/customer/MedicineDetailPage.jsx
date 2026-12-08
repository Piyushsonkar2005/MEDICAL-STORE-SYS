import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  FiArrowLeft,
  FiCheckCircle,
  FiFileText,
  FiHeart,
  FiShoppingCart,
  FiStar,
} from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { formatDate, formatINR, resolveAssetUrl } from '../utils/formatters';

export default function MedicineDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const toast = useToast();

  const [medicine, setMedicine] = useState(null);
  const [batches, setBatches] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/medicines/${id}`);
      setMedicine(data.medicine);
      setBatches(data.batches || []);
      setReviews(data.reviews || []);
    } catch {
      setMedicine(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        medicineId: medicine._id,
        rating,
        title,
        comment,
      });
      toast.success(data.message);
      setTitle('');
      setComment('');
      fetchDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to post review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading medicine details..." />;
  if (!medicine) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold mb-3">Medicine not found</h1>
        <Link to="/medicines" className="btn-primary">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const outOfStock = medicine.availableStock <= 0 || medicine.isExpired;
  const inWishlist = isInWishlist(medicine._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <Link to="/medicines" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0877C9] hover:underline">
        <FiArrowLeft className="w-4 h-4" /> Back to Medicines
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Image */}
        <div className="lg:col-span-5 card-surface p-6 flex items-center justify-center bg-[#F5F8FC]">
          <img
            src={resolveAssetUrl(medicine.image)}
            alt={medicine.name}
            className="w-full max-h-96 object-contain rounded-xl"
          />
        </div>

        {/* Info */}
        <div className="lg:col-span-7 card-surface p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#E8F4FD] text-[#0877C9] px-3 py-1 text-xs font-bold">
              {medicine.category?.name || 'Healthcare'}
            </span>
            {medicine.prescriptionRequired ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">
                <FiFileText className="w-3.5 h-3.5" /> Prescription Required
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
                Over-the-Counter (OTC)
              </span>
            )}
            {medicine.averageRating > 0 && (
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-600 ml-auto">
                <FiStar className="fill-amber-400 text-amber-400" /> {medicine.averageRating} ({medicine.reviewCount} reviews)
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{medicine.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              Composition: <span className="font-medium text-slate-700">{medicine.genericName}</span>
            </p>
            <p className="text-sm text-slate-500">
              Brand: <span className="font-medium text-slate-700">{medicine.brandName}</span> &bull; Manufacturer:{' '}
              <span className="font-medium text-slate-700">{medicine.manufacturer}</span>
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F8FC] p-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900">
              {formatINR(medicine.sellingPrice)}
            </span>
            {medicine.mrp > medicine.sellingPrice && (
              <>
                <span className="text-base text-slate-400 line-through">{formatINR(medicine.mrp)}</span>
                <span className="rounded-lg bg-[#16A36A] text-white text-xs font-bold px-2.5 py-1">
                  Save {medicine.discountPercent}%
                </span>
              </>
            )}
            <span className="text-xs text-slate-500 ml-auto">
              Inclusive of {medicine.gstPercent || 12}% GST &bull; {medicine.packSize}
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{medicine.description}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 p-3">
              <span className="text-slate-400 block">Availability</span>
              <span className={`font-bold text-sm ${outOfStock ? 'text-rose-600' : 'text-[#16A36A]'}`}>
                {outOfStock ? 'Unavailable' : `${medicine.availableStock} Units`}
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <span className="text-slate-400 block">FEFO Batch</span>
              <span className="font-semibold text-slate-900 text-sm">{medicine.batchNumber}</span>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <span className="text-slate-400 block">Mfg Date</span>
              <span className="font-semibold text-slate-900 text-sm">{formatDate(medicine.manufacturingDate)}</span>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <span className="text-slate-400 block">Valid Expiry</span>
              <span className="font-semibold text-slate-900 text-sm">{formatDate(medicine.expiryDate)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-slate-200 rounded-xl bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 font-bold text-slate-600 hover:bg-slate-50 rounded-l-xl"
              >
                -
              </button>
              <span className="px-4 font-semibold text-sm">{qty}</span>
              <button
                type="button"
                disabled={qty >= medicine.availableStock}
                onClick={() => setQty((q) => Math.min(medicine.availableStock, q + 1))}
                className="px-3.5 py-2.5 font-bold text-slate-600 hover:bg-slate-50 rounded-r-xl disabled:opacity-40"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(medicine._id, qty)}
              className="btn-primary flex-1 py-3"
            >
              <FiShoppingCart className="w-4 h-4" />
              <span>{outOfStock ? 'Out of Stock / Expired' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(medicine._id)}
              className={`btn-secondary py-3 ${inWishlist ? 'text-rose-600 border-rose-200 bg-rose-50' : ''}`}
            >
              <FiHeart className="w-4 h-4" />
              <span>{inWishlist ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>

          {batches.length > 0 && (
            <div className="pt-2 text-xs text-slate-500 flex items-center gap-1.5">
              <FiCheckCircle className="w-4 h-4 text-[#16A36A]" />
              <span>
                {batches.length} verified active batch(es) in stock. Dispatched via First-Expiry-First-Out (FEFO).
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 card-surface p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No reviews yet for this medicine.</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="border-b border-slate-100 pb-4 last:border-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-sm text-slate-900">{rev.userName}</span>
                      <span className="ml-2 text-[11px] font-semibold text-[#16A36A] bg-emerald-50 px-2 py-0.5 rounded-full">
                        Verified Purchaser
                      </span>
                    </div>
                    <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                      <FiStar className="fill-amber-400 text-amber-400" /> {rev.rating}/5
                    </span>
                  </div>
                  {rev.title && <p className="font-semibold text-sm text-slate-800 mt-1">{rev.title}</p>}
                  <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 card-surface p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-1">Write a Review</h2>
          <p className="text-xs text-slate-500 mb-4">
            Only customers with a verified purchase of this medicine can submit a review.
          </p>
          {isAuthenticated ? (
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Rating</label>
                <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="input-field">
                  <option value={5}>5 Stars - Excellent</option>
                  <option value={4}>4 Stars - Good</option>
                  <option value={3}>3 Stars - Average</option>
                  <option value={2}>2 Stars - Fair</option>
                  <option value={1}>1 Star - Poor</option>
                </select>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Review headline (optional)"
                className="input-field"
              />
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with effectiveness, packaging, or delivery..."
                className="input-field"
              />
              <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
              </button>
            </form>
          ) : (
            <Link to="/login" className="btn-primary w-full">
              Sign in to Review
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
