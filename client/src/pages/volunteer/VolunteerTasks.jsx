import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import {
  Truck,
  CheckCircle2,
  Package,
  MapPin,
  Clock,
  Phone,
  Building2,
  Award,
} from 'lucide-react';

export default function VolunteerTasks() {
  const [myTasks, setMyTasks] = useState([]);
  const [availableTasks, setAvailableTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState('available'); // 'available' | 'assigned'

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const [myRes, openRes] = await Promise.all([
        api.get('/redistributions'),
        api.get('/redistributions?availableForVolunteer=true'),
      ]);

      if (myRes.data?.success) {
        setMyTasks(myRes.data.redistributions || []);
      }
      if (openRes.data?.success) {
        setAvailableTasks(openRes.data.redistributions || []);
      }
    } catch (err) {
      console.error('Failed to load volunteer tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleAcceptTask = async (id) => {
    try {
      setActionLoading(true);
      const res = await api.put(`/redistributions/${id}/accept-task`);
      if (res.data.success) {
        setMessage('Task accepted! It has been added to your assigned pickups.');
        setTab('assigned');
        fetchTasks();
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to accept task');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmPickup = async (id) => {
    try {
      setActionLoading(true);
      const res = await api.put(`/redistributions/${id}/collect`, {
        notes: 'Volunteer verified safe packaging and transport handover.',
      });
      if (res.data.success) {
        setMessage('Delivery support confirmed! Recipient and donor have been updated.');
        fetchTasks();
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to confirm pickup');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading delivery coordination tasks..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Courier Missions
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Redistribution Transport Tasks
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Claim open pickup missions and support safe delivery between donors and local charities.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl max-w-sm">
        <button
          onClick={() => setTab('available')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
            tab === 'available'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Available Tasks ({availableTasks.length})
        </button>

        <button
          onClick={() => setTab('assigned')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
            tab === 'assigned'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          My Claimed Tasks ({myTasks.length})
        </button>
      </div>

      {tab === 'available' ? (
        availableTasks.length > 0 ? (
          <div className="space-y-4">
            {availableTasks.map((task) => (
              <div
                key={task._id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">
                      Open Pickup Mission
                    </span>
                    <h3 className="font-bold text-slate-900 text-lg">
                      {task.listing?.foodName || 'Surplus Item'} ({task.quantity} {task.unit})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Category: {task.listing?.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={task.status} />
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      +5 Volunteer Pts
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      Pickup From (Donor)
                    </span>
                    <p className="font-bold text-slate-800">{task.donor?.name}</p>
                    <p className="text-slate-600">{task.pickupLocation?.address}, {task.pickupLocation?.city}</p>
                    {task.pickupLocation?.instructions && (
                      <p className="text-slate-500 text-[11px] pt-1">
                        Instructions: {task.pickupLocation.instructions}
                      </p>
                    )}
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-blue-600" />
                      Deliver To (Recipient)
                    </span>
                    <p className="font-bold text-slate-800">{task.recipient?.name}</p>
                    <p className="text-slate-600">{task.recipient?.organizationName || 'Shelter'}</p>
                    <p className="text-slate-500 text-[11px]">Phone: {task.recipient?.phone}</p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleAcceptTask(task._id)}
                    disabled={actionLoading}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5"
                  >
                    <Truck className="w-4 h-4" />
                    Accept Mission & Coordinate
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Truck}
            title="No unassigned pickup missions"
            description="All scheduled food handovers are currently covered or do not require transport."
          />
        )
      ) : (
        /* My Assigned Tasks */
        myTasks.length > 0 ? (
          <div className="space-y-4">
            {myTasks.map((task) => (
              <div
                key={task._id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      {task.listing?.foodName || 'Surplus Item'} ({task.quantity} {task.unit})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Handover Verification Code: <strong className="font-mono text-purple-700">{task.verificationCode}</strong>
                    </p>
                  </div>
                  <StatusBadge status={task.status} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-slate-400 font-bold uppercase text-[10px]">Donor Source</p>
                    <p className="font-bold text-slate-800">{task.donor?.name}</p>
                    <p className="text-slate-600">{task.pickupLocation?.address}</p>
                    <p className="text-slate-500 font-mono text-[11px]">{task.donor?.phone}</p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-slate-400 font-bold uppercase text-[10px]">Recipient Target</p>
                    <p className="font-bold text-slate-800">{task.recipient?.name}</p>
                    <p className="text-slate-600">{task.recipient?.organizationName}</p>
                    <p className="text-slate-500 font-mono text-[11px]">{task.recipient?.phone}</p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  {task.status !== 'COMPLETED' && !task.volunteerConfirmed && (
                    <button
                      type="button"
                      onClick={() => handleConfirmPickup(task._id)}
                      disabled={actionLoading}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Confirm Delivery Support
                    </button>
                  )}

                  {task.status === 'COMPLETED' && (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1">
                      <Award className="w-4 h-4 text-amber-500" /> Completed Mission (+5 Pts Awarded)
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Truck}
            title="You haven't claimed any tasks"
            description="Switch to 'Available Tasks' to browse and accept delivery missions in your neighborhood."
          />
        )
      )}
    </div>
  );
}
