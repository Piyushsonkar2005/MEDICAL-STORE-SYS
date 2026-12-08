import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiAward,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiPhoneCall,
  FiShield,
  FiStar,
  FiTruck,
} from 'react-icons/fi';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import MedicineCard from '../components/MedicineCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { resolveAssetUrl } from '../utils/formatters';

export default function HomePage() {
  const { categories, settings } = useStore();
  const [featured, setFeatured] = useState([]);
  const [bestSelling, setBestSelling] = useState([]);
  const [offers, setOffers] = useState([]);
  const [recent, setRecent] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [featRes, bestRes, offerRes, recRes, revRes] = await Promise.all([
          api.get('/medicines?featured=true&limit=4'),
          api.get('/medicines?sort=popular&limit=4'),
          api.get('/medicines?sort=discount&limit=4'),
          api.get('/medicines?sort=newest&limit=4'),
          api.get('/reviews/recent'),
        ]);
        if (!active) return;
        setFeatured(featRes.data.medicines || []);
        setBestSelling(bestRes.data.medicines || []);
        setOffers(offerRes.data.medicines || []);
        setRecent(recRes.data.medicines || []);
        setReviews(revRes.data.reviews || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-14 pb-10">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#0877C9] via-[#065A99] to-[#0B4675] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide">
              <FiShield className="w-4 h-4 text-[#4ADE80]" />
              <span>100% Authentic &bull; FEFO Batch Verified &bull; GST Invoiced</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
              Your Trusted Digital Pharmacy &amp; Healthcare Store
            </h1>
            <p className="text-sky-100 text-base sm:text-lg max-w-2xl leading-relaxed">
              Order genuine prescription and OTC medicines with guaranteed expiry checks, pharmacist
              prescription verification, and doorstep delivery across India.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/medicines" className="btn-accent py-3 px-6 text-base shadow-lg">
                <span>Browse Medicines</span>
                <FiArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/prescriptions"
                className="inline-flex items-center gap-2 rounded-xl bg-white text-[#0877C9] px-6 py-3 text-base font-semibold hover:bg-sky-50 transition"
              >
                <FiFileText className="w-4 h-4" />
                <span>Upload Prescription</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {[
              { icon: FiCheckCircle, title: 'Zero Expired Stock', sub: 'Automated batch expiry blocking' },
              { icon: FiFileText, title: 'Pharmacist Reviewed', sub: 'Strict manual Rx verification' },
              { icon: FiTruck, title: 'Express Delivery', sub: `Free over ₹${settings.freeDeliveryThreshold || 499}` },
              { icon: FiAward, title: 'Up to 20% Savings', sub: 'Transparent MRP & GST invoices' },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-4 space-y-2"
              >
                <item.icon className="w-6 h-6 text-[#4ADE80]" />
                <h2 className="font-bold text-sm">{item.title}</h2>
                <p className="text-xs text-sky-100/90">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Product Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Shop by Category</h2>
            <p className="text-sm text-slate-500">Explore curated medical &amp; wellness essentials</p>
          </div>
          <Link to="/medicines" className="text-sm font-semibold text-[#0877C9] hover:underline flex items-center gap-1">
            View All <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {categories.slice(0, 10).map((cat) => (
            <Link
              key={cat._id}
              to={`/medicines?category=${cat.slug}`}
              className="card-surface p-4 flex flex-col items-center text-center hover:border-[#0877C9] hover:shadow-md transition"
            >
              <img
                src={resolveAssetUrl(cat.image)}
                alt={cat.name}
                className="w-16 h-16 rounded-xl object-cover mb-3 bg-[#F5F8FC]"
              />
              <span className="font-semibold text-sm text-slate-900 line-clamp-1">{cat.name}</span>
              <span className="text-xs text-slate-500 mt-0.5">{cat.medicineCount || 0} items</span>
            </Link>
          ))}
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Loading pharmacy catalog..." />
      ) : (
        <>
          {/* Featured Medicines */}
          <ProductSection
            title="Featured Medicines"
            subtitle="Doctor-trusted daily & chronic care essentials"
            link="/medicines?featured=true"
            items={featured}
          />

          {/* Special Offers */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-r from-[#E7F8F0] via-[#F5F8FC] to-[#E8F4FD] border border-emerald-200/60 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <span className="inline-block rounded-full bg-[#16A36A] text-white text-xs font-bold px-3 py-1 mb-2">
                    SPECIAL OFFERS
                  </span>
                  <h2 className="text-2xl font-bold text-slate-900">Top Pharmacy Savings</h2>
                </div>
                <Link to="/medicines?sort=discount" className="btn-accent">
                  Shop All Offers
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {offers.map((m) => (
                  <MedicineCard key={m._id} medicine={m} />
                ))}
              </div>
            </div>
          </section>

          {/* Best-Selling Products */}
          <ProductSection
            title="Best-Selling Products"
            subtitle="Most ordered medicines & healthcare devices"
            link="/medicines?sort=popular"
            items={bestSelling}
          />

          {/* Recently Added */}
          <ProductSection
            title="Recently Added Products"
            subtitle="Fresh inventory batches just stocked in our pharmacy"
            link="/medicines?sort=newest"
            items={recent}
          />
        </>
      )}

      {/* Customer Reviews & Contact Info */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 card-surface p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 mb-1">Verified Customer Reviews</h2>
          <p className="text-sm text-slate-500 mb-5">Reviews submitted strictly by verified purchasers</p>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              Be the first verified customer to review an order! Reviews appear automatically after order purchase.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="rounded-xl bg-[#F5F8FC] p-4 border border-slate-200/60">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">{rev.userName}</span>
                    <span className="inline-flex items-center gap-1 text-amber-500 text-xs font-bold">
                      <FiStar className="fill-amber-400" /> {rev.rating}/5
                    </span>
                  </div>
                  <p className="text-xs text-[#0877C9] font-medium mt-0.5">
                    {rev.medicine?.name || 'Verified Medicine'}
                  </p>
                  <p className="text-sm text-slate-600 mt-1.5">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 card-surface p-6 sm:p-8 bg-gradient-to-br from-white to-[#E8F4FD]/60 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0877C9] uppercase tracking-wider mb-2">
              <FiPhoneCall className="w-4 h-4" /> Need Pharmacist Help?
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Speak with our Pharmacy Desk</h2>
            <p className="text-sm text-slate-600 mb-6">
              Questions about dosage, prescription verification, or home delivery? Reach our licensed
              dispensing team directly.
            </p>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <FiClock className="w-4 h-4 text-[#16A36A]" />
                <span>Mon – Sun: 8:00 AM – 10:00 PM IST</span>
              </div>
              <div className="font-semibold text-slate-900">Phone: {settings.contactNumber}</div>
              <div className="text-slate-600">Email: {settings.emailAddress}</div>
              <div className="text-slate-600">{settings.storeAddress}</div>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-200/70 flex gap-3">
            <Link to="/prescriptions" className="btn-primary flex-1">
              Upload Rx
            </Link>
            <Link to="/profile" className="btn-secondary flex-1">
              Support Ticket
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function ProductSection({ title, subtitle, link, items }) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        <Link to={link} className="text-sm font-semibold text-[#0877C9] hover:underline flex items-center gap-1 shrink-0">
          See All <FiArrowRight className="w-4 h-4" />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((med) => (
          <MedicineCard key={med._id} medicine={med} />
        ))}
      </div>
    </section>
  );
}
