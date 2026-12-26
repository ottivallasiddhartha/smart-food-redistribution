import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Package, Building2, AlertCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';
import SmartMatchBadge from './SmartMatchBadge';

export default function FoodCard({ listing }) {
  if (!listing) return null;

  const now = new Date();
  const availableUntil = new Date(listing.availableUntil);
  const diffMs = availableUntil - now;
  const isExpired = diffMs <= 0;

  // Format remaining time
  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const minutesLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  let timeString = 'Expired';
  let urgent = false;
  if (!isExpired) {
    if (hoursLeft > 24) {
      const days = Math.floor(hoursLeft / 24);
      timeString = `${days} day${days > 1 ? 's' : ''} left`;
    } else if (hoursLeft > 0) {
      timeString = `${hoursLeft}h ${minutesLeft}m remaining`;
      if (hoursLeft < 3) urgent = true;
    } else {
      timeString = `${minutesLeft}m remaining`;
      urgent = true;
    }
  }

  // Fallback category images
  const defaultImages = {
    'Cooked Meals': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    'Vegetables': 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
    'Fruits': 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=600&q=80',
    'Bakery': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
    'Packaged Food': 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80',
    'Groceries': 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
  };

  const imageSrc =
    listing.image && listing.image.trim() !== ''
      ? listing.image
      : defaultImages[listing.category] || defaultImages['Cooked Meals'];

  const availableQty =
    listing.remainingQuantity !== undefined ? listing.remainingQuantity : listing.quantity;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all duration-200 flex flex-col overflow-hidden group">
      {/* Card Header Image */}
      <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
        <img
          src={imageSrc}
          alt={listing.foodName}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            e.target.src = defaultImages['Cooked Meals'];
          }}
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 shadow-xs backdrop-blur-xs">
            {listing.category}
          </span>
          <StatusBadge status={listing.status} />
        </div>

        {/* Smart match score badge */}
        {listing.smartMatch && (
          <div className="absolute bottom-3 right-3 shadow-sm">
            <SmartMatchBadge matchData={listing.smartMatch} />
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-slate-900 text-lg group-hover:text-emerald-700 transition-colors line-clamp-1">
            {listing.foodName}
          </h3>

          <p className="text-slate-600 text-xs mt-1.5 line-clamp-2 leading-relaxed">
            {listing.description || 'Surplus food prepared safely and ready for community redistribution.'}
          </p>

          <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700">
              <Package className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">
                {availableQty} {listing.unit}
              </span>
            </div>

            <div
              className={`flex items-center gap-1.5 font-medium ${
                urgent ? 'text-amber-700 font-semibold' : 'text-slate-600'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>{timeString}</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-600 col-span-2">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">
                {listing.pickupLocation?.city || 'Metropolis'}
                {listing.pickupLocation?.state ? `, ${listing.pickupLocation.state}` : ''}
              </span>
            </div>

            {listing.donor && (
              <div className="flex items-center gap-1.5 text-slate-500 col-span-2 text-[11px]">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate font-medium">
                  {listing.donor.organizationName || listing.donor.name || 'Verified Donor'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Card Footer / Action */}
        <div className="mt-5 pt-3 border-t border-slate-100">
          <Link
            to={`/food/${listing._id}`}
            className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white transition-all text-center group-hover:bg-emerald-600 group-hover:text-white"
          >
            View Details & Request
          </Link>
        </div>
      </div>
    </div>
  );
}
