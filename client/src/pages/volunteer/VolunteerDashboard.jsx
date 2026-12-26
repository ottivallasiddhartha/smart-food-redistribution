import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Truck, CheckCircle2, Award, Clock, ArrowRight, Package } from 'lucide-react';

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({
    myTasks: [],
    availableTasks: [],
    completedCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVolunteerData = async () => {
      try {
        setLoading(true);
        const [myRes, openRes, historyRes] = await Promise.all([
          api.get('/redistributions'),
          api.get('/redistributions?availableForVolunteer=true'),
          api.get('/redistributions?status=COMPLETED'),
        ]);

        setData({
          myTasks: myRes.data?.redistributions || [],
          availableTasks: openRes.data?.redistributions || [],
          completedCount: historyRes.data?.count || 0,
        });
      } catch (err) {
        console.error('Failed to load volunteer data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) fetchVolunteerData();
  }, [user]);

  if (loading) return <LoadingSpinner message="Loading volunteer console..." size="large" />;

  const pendingAssigned = data.myTasks.filter(
    (t) => t.status === 'SCHEDULED' || t.status === 'PICKUP_PENDING' || t.status === 'COLLECTED'
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Volunteer Logistics
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Welcome, {user.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Community Transport & Handover Support • Active Courier
          </p>
        </div>

        <Link
          to="/volunteer/tasks"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-102"
        >
          <Truck className="w-4 h-4" />
          View Available Tasks
        </Link>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Assigned Pickups"
          value={pendingAssigned.length}
          subtitle="Currently active tasks"
          icon={Truck}
          color="blue"
        />
        <StatCard
          title="Available Open Tasks"
          value={data.availableTasks.length}
          subtitle="Awaiting driver claim"
          icon={Package}
          color="amber"
        />
        <StatCard
          title="Completed Missions"
          value={data.completedCount}
          subtitle="Successful deliveries"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Reward Points"
          value={`${user.rewardPoints || 0} pts`}
          subtitle="+5 pts per delivery"
          icon={Award}
          color="purple"
        />
      </div>

      {/* Available Tasks Banner */}
      {data.availableTasks.length > 0 && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Truck className="w-5 h-5" />
            </span>
            <div>
              <h4 className="text-xs font-bold text-emerald-900">
                {data.availableTasks.length} scheduled redistribution(s) need volunteer transport!
              </h4>
              <p className="text-[11px] text-emerald-700">
                Help deliver surplus food between donor kitchens and local shelters.
              </p>
            </div>
          </div>
          <Link
            to="/volunteer/tasks"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shrink-0"
          >
            Claim Tasks
          </Link>
        </div>
      )}

      {/* My Active Tasks List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Your Claimed Tasks</h3>
          <Link
            to="/volunteer/tasks"
            className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
          >
            Manage tasks <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          {pendingAssigned.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-6">Food Item</th>
                    <th className="py-3.5 px-6">Donor Pickup</th>
                    <th className="py-3.5 px-6">Recipient Destination</th>
                    <th className="py-3.5 px-6">Quantity</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingAssigned.map((task) => (
                    <tr key={task._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-900">
                        {task.listing?.foodName || 'Surplus Item'}
                      </td>
                      <td className="py-4 px-6">
                        {task.donor?.organizationName || task.donor?.name}
                        <span className="block text-[10px] text-slate-400 truncate max-w-[150px]">
                          {task.pickupLocation?.address}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {task.recipient?.organizationName || task.recipient?.name}
                        <span className="block text-[10px] text-slate-400">
                          {task.recipient?.phone}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-semibold">
                        {task.quantity} {task.unit}
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Link
                          to="/volunteer/tasks"
                          className="text-xs font-bold text-emerald-600 hover:text-emerald-800"
                        >
                          Update Status
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-400">
              You haven't accepted any delivery tasks yet.{' '}
              <Link to="/volunteer/tasks" className="text-emerald-600 font-bold hover:underline">
                Browse available pickup missions now.
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
