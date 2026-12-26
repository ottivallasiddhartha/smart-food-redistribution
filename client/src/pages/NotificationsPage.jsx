import React, { useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  Bell,
  CheckCheck,
  Check,
  Award,
  Truck,
  Utensils,
  Inbox,
  AlertCircle,
  Clock,
} from 'lucide-react';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const [filterUnread, setFilterUnread] = useState(false);

  const displayedNotifications = filterUnread
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  const getIcon = (type) => {
    switch (type) {
      case 'REWARD_AWARDED':
      case 'REWARD_REVERSED':
        return <Award className="w-5 h-5 text-amber-600" />;
      case 'REQUEST_APPROVED':
      case 'REQUEST_NEW':
        return <Inbox className="w-5 h-5 text-blue-600" />;
      case 'LISTING_MATCH':
        return <Utensils className="w-5 h-5 text-emerald-600" />;
      case 'PICKUP_REMINDER':
      case 'HANDOVER_COMPLETED':
        return <Truck className="w-5 h-5 text-purple-600" />;
      default:
        return <Bell className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Inbox & Alerts
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            System Notifications
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterUnread(!filterUnread)}
            className={`px-3 py-2 text-xs font-bold rounded-xl border transition-colors ${
              filterUnread
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {filterUnread ? 'Showing Unread' : 'Show Unread Only'}
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      {loading ? (
        <LoadingSpinner message="Fetching notifications..." />
      ) : displayedNotifications.length > 0 ? (
        <div className="space-y-3">
          {displayedNotifications.map((notif) => (
            <div
              key={notif._id}
              onClick={() => !notif.isRead && markAsRead(notif._id)}
              className={`p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                !notif.isRead
                  ? 'bg-white border-emerald-300 shadow-xs ring-1 ring-emerald-500/10'
                  : 'bg-white/80 border-slate-200/90 text-slate-600'
              }`}
            >
              <div className="p-2.5 rounded-xl bg-slate-50 shrink-0 mt-0.5 border border-slate-100">
                {getIcon(notif.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-slate-900 text-sm">{notif.title}</h4>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(notif.createdAt).toLocaleDateString()}{' '}
                      {new Date(notif.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {!notif.isRead && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notif._id);
                        }}
                        className="p-1 rounded-md text-emerald-600 hover:bg-emerald-50 transition-colors"
                        title="Mark read"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.message}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title="No notifications to display"
          description={filterUnread ? 'You have caught up with all unread notifications.' : 'Your inbox is currently clear.'}
        />
      )}
    </div>
  );
}
