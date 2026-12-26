import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

// Components & Layouts
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';

// Public Pages
import LandingPage from './pages/LandingPage';
import AboutPage from './pages/AboutPage';
import HowItWorksPage from './pages/HowItWorksPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import FoodDiscoveryPage from './pages/FoodDiscoveryPage';
import FoodDetailsPage from './pages/FoodDetailsPage';
import UnauthorizedPage from './pages/UnauthorizedPage';

// Authenticated General Pages
import ProfilePage from './pages/ProfilePage';
import NotificationsPage from './pages/NotificationsPage';
import RewardsPage from './pages/RewardsPage';
import HistoryPage from './pages/HistoryPage';

// Donor Pages
import DonorDashboard from './pages/donor/DonorDashboard';
import DonorListings from './pages/donor/DonorListings';
import CreateListing from './pages/donor/CreateListing';
import EditListing from './pages/donor/EditListing';
import DonorRequests from './pages/donor/DonorRequests';
import DonorVerification from './pages/donor/DonorVerification';

// Recipient Pages
import RecipientDashboard from './pages/recipient/RecipientDashboard';
import RecipientRequests from './pages/recipient/RecipientRequests';

// Volunteer Pages
import VolunteerDashboard from './pages/volunteer/VolunteerDashboard';
import VolunteerTasks from './pages/volunteer/VolunteerTasks';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminListings from './pages/admin/AdminListings';
import AdminRequests from './pages/admin/AdminRequests';
import AdminRedistributions from './pages/admin/AdminRedistributions';
import AdminRewards from './pages/admin/AdminRewards';
import AdminRewardRules from './pages/admin/AdminRewardRules';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';
import AdminSettings from './pages/admin/AdminSettings';
import AdminDonorVerifications from './pages/admin/AdminDonorVerifications';
import AdminWeeklyRequests from './pages/admin/AdminWeeklyRequests';

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner message="Checking authentication session..." size="large" />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

// Role-Based Route Guard
const RoleRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner message="Verifying permissions..." size="large" />;
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  return children;
};

// Dynamic Dashboard Redirect
const DashboardRedirect = () => {
  const { user, loading, getDashboardPath } = useAuth();
  if (loading) return <LoadingSpinner size="large" />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPath()} replace />;
};

// Standard App Layout with Top Navbar and Footer for public & general pages
const MainLayout = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-slate-50">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Pages */}
            <Route path="/" element={<MainLayout><LandingPage /></MainLayout>} />
            <Route path="/about" element={<MainLayout><AboutPage /></MainLayout>} />
            <Route path="/how-it-works" element={<MainLayout><HowItWorksPage /></MainLayout>} />
            <Route path="/login" element={<MainLayout><LoginPage /></MainLayout>} />
            <Route path="/register" element={<MainLayout><RegisterPage /></MainLayout>} />
            <Route path="/food" element={<MainLayout><FoodDiscoveryPage /></MainLayout>} />
            <Route path="/food/:id" element={<MainLayout><FoodDetailsPage /></MainLayout>} />
            <Route path="/unauthorized" element={<MainLayout><UnauthorizedPage /></MainLayout>} />

            {/* Authenticated General Routes */}
            <Route path="/dashboard" element={<DashboardRedirect />} />
            <Route path="/profile" element={<ProtectedRoute><MainLayout><ProfilePage /></MainLayout></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><MainLayout><NotificationsPage /></MainLayout></ProtectedRoute>} />
            <Route path="/rewards" element={<ProtectedRoute><MainLayout><RewardsPage /></MainLayout></ProtectedRoute>} />
            <Route path="/history" element={<ProtectedRoute><MainLayout><HistoryPage /></MainLayout></ProtectedRoute>} />

            {/* Donor Dashboard Suite */}
            <Route
              path="/donor"
              element={
                <RoleRoute allowedRoles={['donor', 'admin']}>
                  <DashboardLayout />
                </RoleRoute>
              }
            >
              <Route path="dashboard" element={<DonorDashboard />} />
              <Route path="listings" element={<DonorListings />} />
              <Route path="listings/create" element={<CreateListing />} />
              <Route path="listings/:id/edit" element={<EditListing />} />
              <Route path="requests" element={<DonorRequests />} />
              <Route path="verification" element={<DonorVerification />} />
            </Route>

            {/* Recipient Dashboard Suite */}
            <Route
              path="/recipient"
              element={
                <RoleRoute allowedRoles={['recipient', 'admin']}>
                  <DashboardLayout />
                </RoleRoute>
              }
            >
              <Route path="dashboard" element={<RecipientDashboard />} />
              <Route path="food" element={<FoodDiscoveryPage />} />
              <Route path="requests" element={<RecipientRequests />} />
              <Route path="history" element={<HistoryPage />} />
            </Route>

            {/* Volunteer Dashboard Suite */}
            <Route
              path="/volunteer"
              element={
                <RoleRoute allowedRoles={['volunteer', 'admin']}>
                  <DashboardLayout />
                </RoleRoute>
              }
            >
              <Route path="dashboard" element={<VolunteerDashboard />} />
              <Route path="tasks" element={<VolunteerTasks />} />
              <Route path="history" element={<HistoryPage />} />
            </Route>

            {/* Admin Dashboard Suite */}
            <Route
              path="/admin"
              element={
                <RoleRoute allowedRoles={['admin']}>
                  <DashboardLayout />
                </RoleRoute>
              }
            >
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="donor-verifications" element={<AdminDonorVerifications />} />
              <Route path="weekly-requests" element={<AdminWeeklyRequests />} />
              <Route path="listings" element={<AdminListings />} />
              <Route path="requests" element={<AdminRequests />} />
              <Route path="redistributions" element={<AdminRedistributions />} />
              <Route path="rewards" element={<AdminRewards />} />
              <Route path="reward-rules" element={<AdminRewardRules />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="audit-logs" element={<AdminAuditLogs />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}
