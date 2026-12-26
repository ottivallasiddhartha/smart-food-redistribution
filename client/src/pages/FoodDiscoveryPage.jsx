import React, { useState, useEffect } from 'react';
import api from '../services/api';
import FoodCard from '../components/FoodCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { Search, Filter, SlidersHorizontal, MapPin, Sparkles, RefreshCw } from 'lucide-react';

export default function FoodDiscoveryPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [city, setCity] = useState('');
  const [sortBy, setSortBy] = useState('smart_match');
  const [minQty, setMinQty] = useState('');

  const categories = [
    'All',
    'Cooked Meals',
    'Rice',
    'Vegetables',
    'Fruits',
    'Bakery',
    'Packaged Food',
    'Groceries',
    'Other',
  ];

  const fetchListings = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (category && category !== 'All') params.append('category', category);
      if (city) params.append('city', city);
      if (minQty) params.append('minQuantity', minQty);
      if (sortBy) params.append('sortBy', sortBy);
      params.append('status', 'AVAILABLE');

      const res = await api.get(`/food?${params.toString()}`);
      if (res.data.success) {
        setListings(res.data.listings || []);
      }
    } catch (err) {
      console.error('Error fetching food listings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [category, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchListings();
  };

  const handleReset = () => {
    setSearch('');
    setCategory('All');
    setCity('');
    setMinQty('');
    setSortBy('smart_match');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            Smart Match Ranking Active
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Surplus Food Discovery
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Locate available surplus food in your vicinity. Listings are ranked algorithmically by urgency, proximity, and quantity suitability.
          </p>
        </div>

        <button
          onClick={fetchListings}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Listings
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Keyword Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by food name, description, keyword..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {/* City / Location */}
          <div className="md:col-span-3 relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filter by city..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {/* Sort By */}
          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-slate-700 font-semibold"
            >
              <option value="smart_match">Smart Match (Highest)</option>
              <option value="expiring_soon">Expiring Soon</option>
              <option value="newest">Recently Added</option>
              <option value="quantity_desc">Highest Quantity</option>
            </select>
          </div>

          {/* Submit */}
          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
              title="Reset Filters"
            >
              Reset
            </button>
          </div>
        </form>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 pb-1 scrollbar-none">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Categories:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                category === cat
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <LoadingSpinner message="Evaluating and ranking available surplus food..." size="large" />
      ) : listings.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
            <span>Found {listings.length} available surplus items</span>
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Ranked using Smart Match heuristic
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <FoodCard key={item._id} listing={item} />
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          title="No food listings match your criteria"
          description="Try clearing your search query or selecting 'All' categories to view available listings."
          actionText="Clear Filters"
          onAction={handleReset}
        />
      )}
    </div>
  );
}
