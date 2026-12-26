import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  UtensilsCrossed,
  ShieldCheck,
  MapPin,
  Clock,
  Package,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

export default function CreateListing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Form states initialized with demo convenience
  const [foodName, setFoodName] = useState('Vegetable Rice & Lentil Curry');
  const [category, setCategory] = useState('Cooked Meals');
  const [description, setDescription] = useState(
    'Hot, freshly cooked steamed vegetable basmati rice with flavorful lentil curry. Hygienically packed in insulated warmers.'
  );
  const [quantity, setQuantity] = useState(20);
  const [unit, setUnit] = useState('Meals');
  const [foodCondition, setFoodCondition] = useState('Freshly Prepared');
  const [image, setImage] = useState(
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
  );

  // Default availableUntil: 8 hours from now
  const defaultUntil = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 16);
  const [availableUntil, setAvailableUntil] = useState(defaultUntil);

  // Address
  const [pickupAddress, setPickupAddress] = useState(user?.address?.street || '42 Culinary Way, Kitchen Loading Bay B');
  const [city, setCity] = useState(user?.address?.city || 'Metropolis');
  const [pickupInstructions, setPickupInstructions] = useState('Enter through Service Gate 2 and ring the kitchen doorbell.');

  // Food Safety Confirmation (Mandatory)
  const [safetyAcknowledged, setSafetyAcknowledged] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const categories = [
    'Cooked Meals',
    'Rice',
    'Vegetables',
    'Fruits',
    'Bakery',
    'Packaged Food',
    'Groceries',
    'Other',
  ];

  const units = ['Meals', 'kg', 'Portions', 'Boxes', 'Packets', 'Liters'];
  const conditions = [
    'Freshly Prepared',
    'Good Condition',
    'Sealed / Packaged',
    'Perishable - Use Soon',
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!safetyAcknowledged) {
      return setError('You must certify the food safety declaration before publishing food surplus.');
    }

    if (Number(quantity) <= 0) {
      return setError('Quantity must be greater than zero.');
    }

    if (new Date(availableUntil) <= new Date()) {
      return setError('Availability end time must be set to a future time.');
    }

    setLoading(true);

    try {
      const res = await api.post('/food', {
        foodName,
        category,
        description,
        quantity: Number(quantity),
        unit,
        availableUntil: new Date(availableUntil).toISOString(),
        foodCondition,
        image,
        safetyAcknowledged: true,
        pickupLocation: {
          address: pickupAddress,
          city,
          instructions: pickupInstructions,
        },
      });

      if (res.data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/donor/listings');
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create food listing.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/donor/listings"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors mb-3"
        >
          <ArrowLeft className="w-4 h-4" /> Back to listings
        </Link>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block">
          Donation Submission
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Create Surplus Food Listing
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          List surplus edible meals or produce to connect with verified shelters and community kitchens.
        </p>
      </div>

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Food listing published successfully! Redirecting to inventory...</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Form Container */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section: Food Identification */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              1. Food Details
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Food Name / Title *
              </label>
              <input
                type="text"
                required
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                placeholder="e.g. Vegetable Rice, Fresh Salad Portions"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Food Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Condition / State
                </label>
                <select
                  value={foodCondition}
                  onChange={(e) => setFoodCondition(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                >
                  {conditions.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Description & Handling Instructions
              </label>
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include preparation specifics, dietary notes, packaging, or reheating instructions..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
              ></textarea>
            </div>
          </div>

          {/* Section: Quantity and Timeline */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              2. Quantity & Timeline
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Quantity Available *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Measurement Unit *
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                >
                  {units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Available Until (Expiration Window) *
              </label>
              <input
                type="datetime-local"
                required
                value={availableUntil}
                onChange={(e) => setAvailableUntil(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Food must be collected before this deadline. Expired listings will be locked automatically.
              </span>
            </div>
          </div>

          {/* Section: Pickup Logistics */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              3. Pickup Logistics
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  City / Region *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Pickup Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="Street and facility number"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Pickup Instructions
              </label>
              <input
                type="text"
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                placeholder="e.g. Loading dock 2, ring intercom, bring crates"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Image URL (Optional)
              </label>
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Section: Food Safety Acknowledgment (MANDATORY) */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                  Mandatory Food Safety Certification
                </h4>
                <p className="text-[11px] text-amber-800 leading-relaxed mt-0.5">
                  Safe redistribution requires food that has been stored at safe temperatures, packaged hygienically, and prepared in clean environments.
                </p>
              </div>
            </div>

            <label className="flex items-start gap-3 p-3 bg-white rounded-xl border border-amber-200/60 cursor-pointer hover:bg-amber-50/40 transition-colors">
              <input
                type="checkbox"
                required
                checked={safetyAcknowledged}
                onChange={(e) => setSafetyAcknowledged(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
              />
              <span className="text-xs font-semibold text-slate-800 leading-snug">
                I confirm that this food is suitable for redistribution according to applicable food-safety requirements and has been kept in hygienic conditions.
              </span>
            </label>
          </div>

          {/* Action Submit */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <Link
              to="/donor/listings"
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-101 disabled:opacity-50"
            >
              {loading ? 'Publishing...' : 'Publish Food Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
