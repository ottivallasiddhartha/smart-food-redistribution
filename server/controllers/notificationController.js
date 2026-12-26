const Notification = require('../models/Notification');
const { sortDocs, paginateDocs } = require('../config/firestoreHelpers');

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
  try {
    const { unreadOnly, page = 1, limit = 30 } = req.query;
    const allUserNotifications = await Notification.findAll([['user', '==', req.user.id]]);
    const unreadCount = allUserNotifications.filter((n) => !n.isRead).length;

    let items = allUserNotifications;
    if (unreadOnly === 'true') {
      items = items.filter((n) => !n.isRead);
    }

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: notifications, total } = paginateDocs(items, page, limit);

    res.json({
      success: true,
      unreadCount,
      total,
      notifications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark single notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification || notification.user !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    const updated = await Notification.updateById(notification._id, { isRead: true });

    res.json({
      success: true,
      message: 'Notification marked as read',
      notification: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.markAllReadForUser(req.user.id);

    res.json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
