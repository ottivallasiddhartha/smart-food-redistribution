const Notification = require('../models/Notification');

const createNotification = async ({
  userId,
  title,
  type,
  message,
  data = {},
}) => {
  try {
    const notification = await Notification.create({
      user: userId,
      title,
      type,
      message,
      data,
    });
    return notification;
  } catch (error) {
    console.error(`Failed to create notification for user ${userId}:`, error.message);
    return null;
  }
};

const notifyMultipleUsers = async (userIds, { title, type, message, data = {} }) => {
  try {
    const notifications = userIds.map((userId) => ({
      user: userId,
      title,
      type,
      message,
      data,
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (error) {
    console.error('Failed to notify multiple users:', error.message);
  }
};

module.exports = {
  createNotification,
  notifyMultipleUsers,
};
