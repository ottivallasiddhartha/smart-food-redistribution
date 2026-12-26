const AdminLog = require('../models/AdminLog');

const logAdminAction = async ({
  adminId,
  action,
  targetType,
  targetId = '',
  description,
  ipAddress = '127.0.0.1',
}) => {
  try {
    const log = await AdminLog.create({
      admin: adminId,
      action,
      targetType,
      targetId: targetId ? targetId.toString() : '',
      description,
      ipAddress,
    });
    return log;
  } catch (error) {
    console.error('Failed to write audit log:', error.message);
    return null;
  }
};

module.exports = { logAdminAction };
