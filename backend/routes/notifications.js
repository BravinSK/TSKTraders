const express = require('express');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/notifications
// @desc    Get user notifications with pagination
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, type } = req.query;
    const skip = (page - 1) * limit;
    
    // Build query
    let query = { recipient: req.user._id };
    
    if (status) {
      query.status = status;
    }
    
    if (type) {
      query.type = type;
    }
    
    const notifications = await Notification.find(query)
      .populate('sender', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.getUnreadCount(req.user._id);
    
    res.json({
      notifications,
      unreadCount,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
    
  } catch (error) {
    console.error('Notifications fetch error:', error);
    res.status(500).json({ message: 'Server error fetching notifications' });
  }
});

// @route   GET /api/notifications/unread-count
// @desc    Get unread notifications count
// @access  Private
router.get('/unread-count', auth, async (req, res) => {
  try {
    const count = await Notification.getUnreadCount(req.user._id);
    
    res.json({ count });
    
  } catch (error) {
    console.error('Unread count fetch error:', error);
    res.status(500).json({ message: 'Server error fetching unread count' });
  }
});

// @route   GET /api/notifications/:id
// @desc    Get single notification
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
      .populate('sender', 'name')
      .populate('data.orderId', 'orderNumber status pricing')
      .populate('data.storeId', 'name');
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Check if user owns this notification
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    res.json({ notification });
    
  } catch (error) {
    console.error('Notification fetch error:', error);
    res.status(500).json({ message: 'Server error fetching notification' });
  }
});

// @route   PUT /api/notifications/:id/read
// @desc    Mark notification as read
// @access  Private
router.put('/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Check if user owns this notification
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    if (notification.status !== 'read') {
      await notification.markAsRead();
    }
    
    res.json({
      message: 'Notification marked as read',
      notification
    });
    
  } catch (error) {
    console.error('Notification read error:', error);
    res.status(500).json({ message: 'Server error marking notification as read' });
  }
});

// @route   PUT /api/notifications/mark-all-read
// @desc    Mark all notifications as read
// @access  Private
router.put('/mark-all-read', auth, async (req, res) => {
  try {
    const result = await Notification.markAllAsRead(req.user._id);
    
    res.json({
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount
    });
    
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ message: 'Server error marking all notifications as read' });
  }
});

// @route   DELETE /api/notifications/:id
// @desc    Delete notification
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Check if user owns this notification
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    await Notification.findByIdAndDelete(req.params.id);
    
    res.json({
      message: 'Notification deleted successfully'
    });
    
  } catch (error) {
    console.error('Notification deletion error:', error);
    res.status(500).json({ message: 'Server error deleting notification' });
  }
});

// @route   DELETE /api/notifications
// @desc    Delete all read notifications
// @access  Private
router.delete('/', auth, async (req, res) => {
  try {
    const result = await Notification.deleteMany({
      recipient: req.user._id,
      status: 'read'
    });
    
    res.json({
      message: 'Read notifications deleted successfully',
      deletedCount: result.deletedCount
    });
    
  } catch (error) {
    console.error('Bulk notification deletion error:', error);
    res.status(500).json({ message: 'Server error deleting notifications' });
  }
});

// @route   POST /api/notifications
// @desc    Create notification (Admin only)
// @access  Private (Admin only)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied - Admin only' });
    }
    
    const { recipients, title, message, type, priority, data } = req.body;
    
    if (!recipients || !title || !message || !type) {
      return res.status(400).json({ 
        message: 'Recipients, title, message, and type are required' 
      });
    }
    
    const notificationData = {
      sender: req.user._id,
      title,
      message,
      type,
      priority: priority || 'medium',
      data: data || {}
    };
    
    let notifications;
    
    if (Array.isArray(recipients)) {
      // Bulk notification
      notifications = await Notification.sendBulkNotifications(recipients, notificationData);
    } else {
      // Single notification
      const notification = new Notification({
        recipient: recipients,
        ...notificationData
      });
      notifications = await notification.save();
    }
    
    // Get socket.io instance for real-time delivery
    const io = req.app.get('socketio');
    
    // Send notifications via socket
    if (Array.isArray(recipients)) {
      recipients.forEach(recipientId => {
        io.to(`user:${recipientId}`).emit('newNotification', {
          title,
          message,
          type,
          priority
        });
      });
    } else {
      io.to(`user:${recipients}`).emit('newNotification', {
        title,
        message,
        type,
        priority
      });
    }
    
    res.status(201).json({
      message: 'Notification(s) sent successfully',
      notifications: Array.isArray(notifications) ? notifications.length : 1
    });
    
  } catch (error) {
    console.error('Notification creation error:', error);
    res.status(500).json({ message: 'Server error creating notification' });
  }
});

// @route   GET /api/notifications/types
// @desc    Get notification types for filtering
// @access  Private
router.get('/meta/types', auth, async (req, res) => {
  try {
    const types = await Notification.distinct('type', { recipient: req.user._id });
    
    res.json({ types });
    
  } catch (error) {
    console.error('Notification types fetch error:', error);
    res.status(500).json({ message: 'Server error fetching notification types' });
  }
});

module.exports = router;