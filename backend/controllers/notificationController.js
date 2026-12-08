const Notification = require('../models/Notification');

exports.listNotifications = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'ADMIN'
        ? { targetRole: { $in: ['ADMIN', 'ALL'] } }
        : { user: String(req.user._id) };
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(30);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ success: true, notifications, unreadCount });
  } catch (err) {
    next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    if (req.params.id === 'all') {
      const filter =
        req.user.role === 'ADMIN'
          ? { targetRole: { $in: ['ADMIN', 'ALL'] } }
          : { user: String(req.user._id) };
      await Notification.updateMany(filter, { isRead: true });
    } else {
      await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    }
    res.json({ success: true, message: 'Notifications marked as read.' });
  } catch (err) {
    next(err);
  }
};
