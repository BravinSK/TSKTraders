const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient is required']
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    maxlength: [500, 'Message cannot be more than 500 characters']
  },
  type: {
    type: String,
    enum: [
      'order_placed',
      'order_confirmed',
      'order_assigned',
      'order_picked_up',
      'order_delivered',
      'order_cancelled',
      'new_order_available',
      'payment_received',
      'rating_received',
      'system_update',
      'promotion',
      'general'
    ],
    required: [true, 'Notification type is required']
  },
  data: {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store'
    },
    amount: Number,
    url: String,
    actionRequired: Boolean
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  channels: {
    inApp: {
      type: Boolean,
      default: true
    },
    email: {
      type: Boolean,
      default: false
    },
    sms: {
      type: Boolean,
      default: false
    },
    push: {
      type: Boolean,
      default: true
    }
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'delivered', 'read', 'failed'],
    default: 'pending'
  },
  readAt: {
    type: Date
  },
  expiresAt: {
    type: Date
  },
  scheduledFor: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ status: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ priority: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for checking if notification is unread
notificationSchema.virtual('isUnread').get(function() {
  return this.status !== 'read' && !this.readAt;
});

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
  this.status = 'read';
  this.readAt = new Date();
  return this.save();
};

// Static method to create order notification
notificationSchema.statics.createOrderNotification = async function(orderId, type, recipientId, customData = {}) {
  const Order = mongoose.model('Order');
  const order = await Order.findById(orderId).populate('customer store');
  
  if (!order) return null;
  
  const notifications = {
    'order_placed': {
      title: 'New Order Received',
      message: `Order #${order.orderNumber} has been placed for $${order.pricing.total}`,
      priority: 'high'
    },
    'order_confirmed': {
      title: 'Order Confirmed',
      message: `Your order #${order.orderNumber} has been confirmed and is being prepared`,
      priority: 'high'
    },
    'order_assigned': {
      title: 'Driver Assigned',
      message: `A driver has been assigned to your order #${order.orderNumber}`,
      priority: 'medium'
    },
    'order_picked_up': {
      title: 'Order Picked Up',
      message: `Your order #${order.orderNumber} has been picked up and is on the way`,
      priority: 'high'
    },
    'order_delivered': {
      title: 'Order Delivered',
      message: `Your order #${order.orderNumber} has been delivered successfully`,
      priority: 'high'
    },
    'order_cancelled': {
      title: 'Order Cancelled',
      message: `Order #${order.orderNumber} has been cancelled`,
      priority: 'urgent'
    },
    'new_order_available': {
      title: 'New Delivery Available',
      message: `New order available for delivery from ${order.store.name} - $${order.pricing.total}`,
      priority: 'high'
    }
  };
  
  const notificationData = notifications[type];
  if (!notificationData) return null;
  
  const notification = new this({
    recipient: recipientId,
    title: notificationData.title,
    message: notificationData.message,
    type: type,
    priority: notificationData.priority,
    data: {
      orderId: orderId,
      storeId: order.store._id,
      amount: order.pricing.total,
      ...customData
    }
  });
  
  return await notification.save();
};

// Static method to send bulk notifications
notificationSchema.statics.sendBulkNotifications = async function(recipients, notificationData) {
  const notifications = recipients.map(recipientId => ({
    recipient: recipientId,
    ...notificationData
  }));
  
  return await this.insertMany(notifications);
};

// Static method to get unread count for user
notificationSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({
    recipient: userId,
    status: { $ne: 'read' }
  });
};

// Static method to mark all as read for user
notificationSchema.statics.markAllAsRead = async function(userId) {
  return await this.updateMany(
    { recipient: userId, status: { $ne: 'read' } },
    { 
      status: 'read',
      readAt: new Date()
    }
  );
};

module.exports = mongoose.model('Notification', notificationSchema);