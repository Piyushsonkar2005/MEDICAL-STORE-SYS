import React from 'react';
import { Link } from 'react-router-dom';
import { FiMail, FiMapPin, FiPhone, FiShield } from 'react-icons/fi';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { settings } = useStore();

  return (
    <footer className="bg-slate-900 text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#0877C9] flex items-center justify-center text-white font-bold">
              +
            </div>
            <span className="font-bold text-white text-lg">
              {settings.storeName || 'MedCare Pharmacy'}
            </span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed mb-4">
            {settings.storeTagline ||
              'Licensed Indian pharmacy delivering authentic medicines with FEFO batch quality and pharmacist verification.'}
          </p>
          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-emerald-400">
            <FiShield className="w-4 h-4" />
            <span>DL: {settings.drugLicenseNumber || 'KA-BLR-20B-21B-2026'}</span>
          </div>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-3">Customer Care</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/medicines" className="hover:text-white">Browse Medicines</Link></li>
            <li><Link to="/prescriptions" className="hover:text-white">Upload Prescription</Link></li>
            <li><Link to="/orders" className="hover:text-white">Track Orders</Link></li>
            <li><Link to="/wishlist" className="hover:text-white">Saved Wishlist</Link></li>
            <li><Link to="/profile" className="hover:text-white">My Account &amp; Support</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-3">Store &amp; Compliance</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>GSTIN: {settings.gstNumber || '29AABCM1234F1Z5'}</li>
            <li>Pharmacist: {settings.pharmacistName || 'Dr. Aarav Sharma'}</li>
            <li>FEFO Batch Quality Guarantee</li>
            <li>No Expired Medicine Dispensing</li>
            <li>
              <Link to="/admin" className="text-[#0877C9] hover:underline">
                Admin Pharmacy Portal &rarr;
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-3">Contact Pharmacy</h3>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li className="flex items-start gap-2">
              <FiMapPin className="w-4 h-4 text-[#0877C9] shrink-0 mt-0.5" />
              <span>{settings.storeAddress}</span>
            </li>
            <li className="flex items-center gap-2">
              <FiPhone className="w-4 h-4 text-[#16A36A] shrink-0" />
              <span>{settings.contactNumber}</span>
            </li>
            <li className="flex items-center gap-2">
              <FiMail className="w-4 h-4 text-[#0877C9] shrink-0" />
              <span>{settings.emailAddress}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 px-4 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} {settings.storeName || 'MedCare Pharmacy'}. All rights reserved.
      </div>
    </footer>
  );
}
