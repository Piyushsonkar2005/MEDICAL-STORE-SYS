import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiFilter, FiSearch } from 'react-icons/fi';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import { useDebounce } from '../hooks/useDebounce';
import MedicineCard from '../components/MedicineCard';
import { EmptyState, LoadingSpinner } from '../components/LoadingSpinner';

export default function MedicinesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [rxFilter, setRxFilter] = useState('');
  const [page, setPage] = useState(1);

  const [medicines, setMedicines] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || '');
    if (searchParams.get('sort')) setSort(searchParams.get('sort'));
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (category) params.set('category', category);
    if (sort) params.set('sort', sort);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (inStockOnly) params.set('inStock', 'true');
    if (rxFilter) params.set('prescriptionRequired', rxFilter);
    if (searchParams.get('featured') === 'true') params.set('featured', 'true');
    params.set('page', String(page));
    params.set('limit', '12');

    api
      .get(`/medicines?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        setMedicines(data.medicines || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, category, sort, minPrice, maxPrice, inStockOnly, rxFilter, page, searchParams]);

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setSort('popular');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setRxFilter('');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Pharmacy Catalog</h1>
          <p className="text-sm text-slate-500">
            Showing {total} verified medicine{total === 1 ? '' : 's'} with active expiry checks
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, brand, or salt..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort medicines"
            className="input-field w-44"
          >
            <option value="popular">Best Selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
            <option value="newest">Recently Added</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3">
          <div className="card-surface p-5 space-y-5 sticky top-24">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                <FiFilter className="w-4 h-4 text-[#0877C9]" /> Filters
              </span>
              <button type="button" onClick={resetFilters} className="text-xs font-semibold text-[#0877C9] hover:underline">
                Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="input-field"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name} ({c.medicineCount || 0})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Price Range (INR)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="input-field"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Prescription Type
              </label>
              <select value={rxFilter} onChange={(e) => setRxFilter(e.target.value)} className="input-field">
                <option value="">All (Rx &amp; OTC)</option>
                <option value="false">OTC (No Prescription)</option>
                <option value="true">Prescription Required (Rx)</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 rounded text-[#0877C9]"
              />
              <span>In-stock medicines only</span>
            </label>
          </div>
        </aside>

        {/* Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <LoadingSpinner label="Searching medicines..." />
          ) : medicines.length === 0 ? (
            <EmptyState
              icon={FiSearch}
              title="No matching medicines found"
              description="Try adjusting your search keywords, category, or price filters."
              action={
                <button type="button" onClick={resetFilters} className="btn-primary">
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {medicines.map((med) => (
                  <MedicineCard key={med._id} medicine={med} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-secondary py-2 px-3.5"
                  >
                    Previous
                  </button>
                  <span className="text-sm font-medium text-slate-600 px-3">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary py-2 px-3.5"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
