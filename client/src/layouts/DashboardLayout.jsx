import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  UtensilsCrossed,
  PlusCircle,
  Inbox,
  Award,
  History,
  Users,
  ShieldAlert,
  FileCheck2,
  CalendarDays,
  BarChart3,
  Settings,
  FileText,
  Truck,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Search,
} from 'lucide-react';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Define sidebar navigation items based on role
  let navItems = [];

  if (user?.role === 'donor') {
    navItems = [
      { label: 'Overview', path: '/donor/dashboard', icon: LayoutDashboard },
      { label: 'My Food Listings', path: '/donor/listings', icon: UtensilsCrossed },
      { label: '+ Add Food Listing', path: '/donor/listings/create', icon: PlusCircle },
      { label: 'Food Requests', path: '/donor/requests', icon: Inbox },
      { label: 'ID Verification', path: '/donor/verification', icon: FileCheck2 },
      { label: 'Reward Points', path: '/rewards', icon: Award },
      { label: 'Donation History', path: '/history', icon: History },
    ];
  } else if (user?.role === 'recipient') {
    navItems = [
      { label: 'Overview', path: '/recipient/dashboard', icon: LayoutDashboard },
      { label: 'Browse Food', path: '/food', icon: Search },
      { label: 'My Requests', path: '/recipient/requests', icon: Inbox },
      { label: 'Reward Points', path: '/rewards', icon: Award },
      { label: 'Collection History', path: '/history', icon: History },
    ];
  } else if (user?.role === 'volunteer') {
    navItems = [
      { label: 'Overview', path: '/volunteer/dashboard', icon: LayoutDashboard },
      { label: 'Pickup Tasks', path: '/volunteer/tasks', icon: Truck },
      { label: 'Reward Points', path: '/rewards', icon: Award },
      { label: 'Task History', path: '/history', icon: History },
    ];
  } else if (user?.role === 'admin') {
    navItems = [
      { label: 'Executive Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Users & Roles', path: '/admin/users', icon: Users },
      { label: 'Weekly Request Management', path: '/admin/weekly-requests', icon: CalendarDays },
      { label: 'Donor ID Verification', path: '/admin/donor-verifications', icon: FileCheck2 },
      { label: 'Food Moderation', path: '/admin/listings', icon: UtensilsCrossed },
      { label: 'Request Tracking', path: '/admin/requests', icon: Inbox },
      { label: 'Redistributions', path: '/admin/redistributions', icon: Truck },
      { label: 'Reward Transactions', path: '/admin/rewards', icon: Award },
      { label: 'Reward Rules', path: '/admin/reward-rules', icon: FileText },
      { label: 'System Analytics', path: '/admin/analytics', icon: BarChart3 },
      { label: 'Security Audit Logs', path: '/admin/audit-logs', icon: ShieldAlert },
      { label: 'Algorithm Settings', path: '/admin/settings', icon: Settings },
    ];
  }

  const roleLabels = {
    donor: 'Food Donor',
    recipient: 'Recipient Shelter',
    volunteer: 'Community Volunteer',
    admin: 'Platform Administrator',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header Bar */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-bold text-slate-800 text-sm">
          {roleLabels[user?.role] || 'Dashboard'}
        </span>
        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
          {user?.name?.charAt(0) || 'U'}
        </div>
      </div>

      {/* Sidebar Overlay for Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200/90 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Sidebar Brand Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-xs">
                SF
              </div>
              <div>
                <span className="font-black text-slate-900 text-base">SmartFood</span>
                <span className="block text-[10px] uppercase font-bold text-emerald-600 -mt-0.5">
                  {roleLabels[user?.role]}
                </span>
              </div>
            </Link>

            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Quick Info */}
          <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-slate-800 truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{user?.organizationName || user?.email}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-210px)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-100 bg-white">
          <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-100/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-emerald-900">Impact Balance</span>
            </div>
            <span className="text-xs font-extrabold text-emerald-700">{user?.rewardPoints || 0} pts</span>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Page Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
}
