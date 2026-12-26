import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import FoodCard from '../components/FoodCard';
import { motion } from 'framer-motion';
import {
  Search,
  PlusCircle,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

export default function LandingPage() {
  const [recentListings, setRecentListings] = useState([]);
  const [stats, setStats] = useState({
    foodRedistributed: null,
    successfulConnections: null,
    activeDonors: null,
    communityMembers: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [foodRes, statsRes] = await Promise.all([
          api.get('/food?limit=3&status=AVAILABLE'),
          api.get('/admin/analytics').catch(() => null),
        ]);

        if (foodRes.data?.success) {
          setRecentListings(foodRes.data.listings || []);
        }

        if (statsRes?.data?.success && statsRes.data.analytics?.hasData) {
          const a = statsRes.data.analytics;
          setStats({
            foodRedistributed: a.foodRedistributed,
            successfulConnections: a.successfulRedistributions,
            activeDonors: a.activeDonors,
            communityMembers: (a.activeDonors || 0) + (a.activeRecipients || 0),
          });
        }
      } catch (err) {
        console.error('Error fetching landing page data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  return (
    <div className="space-y-24 pb-20 bg-slate-50 min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32 bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100/80 text-emerald-800 text-xs font-bold mb-8 shadow-sm ring-1 ring-emerald-200">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Empowering Zero-Waste Communities
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }} 
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="text-5xl sm:text-6xl md:text-7xl font-black text-slate-900 tracking-tight max-w-5xl mx-auto leading-tight"
          >
            Share Surplus.<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-400">Reduce Waste.</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            transition={{ delay: 0.4, duration: 0.6 }}
            className="mt-6 text-lg sm:text-xl text-slate-500 max-w-2xl mx-auto font-medium"
          >
            Smart food redistribution with live GPS tracking and verified impact rewards.
          </motion.p>

          {/* Action CTAs */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/register?role=donor"
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-xl shadow-emerald-600/20 transition-all hover:scale-105"
            >
              <PlusCircle className="w-5 h-5 group-hover:rotate-90 transition-transform" />
              Donate Food
            </Link>

            <Link
              to="/food"
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border border-slate-200 shadow-md hover:border-slate-300 transition-all hover:scale-105"
            >
              <Search className="w-5 h-5 text-emerald-600 group-hover:scale-110 transition-transform" />
              Find Food
            </Link>
          </motion.div>
        </div>

        {/* Decorative background blobs */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 150, repeat: Infinity, ease: "linear" }} className="absolute -top-[30%] -right-[10%] w-[60%] h-[80%] rounded-full bg-emerald-300/20 blur-[120px]" />
          <motion.div animate={{ rotate: -360 }} transition={{ duration: 120, repeat: Infinity, ease: "linear" }} className="absolute -bottom-[20%] -left-[10%] w-[50%] h-[70%] rounded-full bg-teal-300/20 blur-[100px]" />
        </div>
      </section>

      {/* Real Database Impact Metrics */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 relative z-20">
        <motion.div 
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {[
            { label: 'Food Redistributed', value: stats.foodRedistributed !== null ? `${stats.foodRedistributed}` : '...' },
            { label: 'Connections Made', value: stats.successfulConnections !== null ? stats.successfulConnections : '...' },
            { label: 'Active Donors', value: stats.activeDonors !== null ? stats.activeDonors : '...' },
            { label: 'Community Members', value: stats.communityMembers !== null ? stats.communityMembers : '...' }
          ].map((stat, i) => (
            <motion.div key={i} variants={fadeUp} className="p-6 rounded-3xl bg-white/80 backdrop-blur-md border border-white/50 shadow-xl shadow-slate-200/50 flex flex-col items-center justify-center text-center transform transition-all hover:-translate-y-2">
              <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">
                {stat.label}
              </p>
              <p className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-slate-900 to-slate-600">
                {stat.value}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Core Workflow Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-600 mb-2">
            Seamless Process
          </h2>
          <p className="text-3xl sm:text-4xl font-black text-slate-900">
            Smart, Safe, & Live Tracked
          </p>
        </motion.div>

        <motion.div 
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8 relative"
        >
          <motion.div variants={fadeUp} whileHover={{ y: -10 }} className="p-8 rounded-[2rem] bg-white border border-slate-100 shadow-lg shadow-slate-200/30 flex flex-col items-center text-center group">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-slate-900 text-xl mb-3">Verified Safety</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Mandatory safety checks and temperature logging before any food is redistributed.
            </p>
          </motion.div>

          <motion.div variants={fadeUp} whileHover={{ y: -10 }} className="p-8 rounded-[2rem] bg-white border border-slate-100 shadow-lg shadow-slate-200/30 flex flex-col items-center text-center group">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-blue-500 group-hover:text-white transition-all duration-300">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-slate-900 text-xl mb-3">Smart Matching</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Our algorithm finds the perfect recipient instantly based on proximity and food type.
            </p>
          </motion.div>

          <motion.div variants={fadeUp} whileHover={{ y: -10 }} className="p-8 rounded-[2rem] bg-white border border-slate-100 shadow-lg shadow-slate-200/30 flex flex-col items-center text-center group">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-purple-500 group-hover:text-white transition-all duration-300">
              <div className="w-8 h-8 rounded-full border-2 border-current border-t-transparent animate-spin relative flex items-center justify-center"><div className="w-2 h-2 bg-current rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div></div>
            </div>
            <h3 className="font-bold text-slate-900 text-xl mb-3">Live GPS Tracking</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Watch your food move in real-time with our new Swiggy-like live delivery map.
            </p>
          </motion.div>
        </motion.div>
      </section>

      {/* Fresh Available Food Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-600 mb-1">
              Live Opportunities
            </h2>
            <p className="text-3xl sm:text-4xl font-black text-slate-900">
              Available Right Now
            </p>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <Link
              to="/food"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200 transition-colors"
            >
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>

        {recentListings.length > 0 ? (
          <motion.div 
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {recentListings.map((listing) => (
              <motion.div key={listing._id} variants={fadeUp} whileHover={{ y: -5 }}>
                <FoodCard listing={listing} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-100 shadow-sm text-slate-400 text-sm font-medium">
            No surplus food currently open. Create a listing to start the chain!
          </div>
        )}
      </section>
    </div>
  );
}
