const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Customer is required']
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: [true, 'Store is required']
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    subtotal: { type: Number, required: true }
  }],
  pricing: {
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: 0
    },
    tax: {
      type: Number,
      required: true,
      min: 0
    },
    discount: {
      type: Number,
      default: 0,
      min: 0
    },
    total: {
      type: Number,
      required: true,
      min: 0
    }
  },
  deliveryAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    },
    instructions: { type: String }
  },
  status: {
    type: String,
    enum: [
      'pending',           // Order placed, waiting for store confirmation
      'confirmed',         // Store confirmed, looking for driver
      'assigned',          // Driver assigned
      'preparing',         // Store preparing items
      'ready_for_pickup',  // Items ready, driver can pick up
      'picked_up',         // Driver picked up items
      'out_for_delivery',  // Driver on the way to customer
      'delivered',         // Order delivered successfully
      'cancelled',         // Order cancelled
      'returned'           // Order returned
    ],
    default: 'pending'
  },
  timeline: [{
    status: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    message: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  paymentMethod: {
    type: String,
    enum: ['cash_on_delivery', 'card', 'upi', 'wallet'],
    default: 'cash_on_delivery'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  specialInstructions: {
    type: String,
    maxlength: 500
  },
  estimatedDeliveryTime: {
    type: Date
  },
  actualDeliveryTime: {
    type: Date
  },
  driverLocation: {
    lat: { type: Number },
    lng: { type: Number },
    lastUpdated: { type: Date }
  },
  rating: {
    customer: {
      rating: { type: Number, min: 1, max: 5 },
      review: String
    },
    driver: {
      rating: { type: Number, min: 1, max: 5 },
      review: String
    }
  },
  cancellation: {
    reason: String,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    cancelledAt: Date
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ driver: 1, createdAt: -1 });
orderSchema.index({ store: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ "deliveryAddress.coordinates": "2dsphere" });

// Generate order number before saving
orderSchema.pre('save', async function(next) {
  if (this.isNew && !this.orderNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().substr(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    
    // Find the last order of the day
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));
    
    const lastOrder = await this.constructor.findOne({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    }).sort({ createdAt: -1 });
    
    let sequence = 1;
    if (lastOrder && lastOrder.orderNumber) {
      const lastSequence = parseInt(lastOrder.orderNumber.substr(-4));
      sequence = lastSequence + 1;
    }
    
    this.orderNumber = `ORD${year}${month}${day}${sequence.toString().padStart(4, '0')}`;
  }
  
  // Add timeline entry for status changes
  if (this.isModified('status')) {
    this.timeline.push({
      status: this.status,
      timestamp: new Date(),
      message: this.getStatusMessage(this.status)
    });
  }
  
  next();
});

// Method to get status message
orderSchema.methods.getStatusMessage = function(status) {
  const messages = {
    'pending': 'Order placed successfully',
    'confirmed': 'Order confirmed by store',
    'assigned': 'Driver assigned to your order',
    'preparing': 'Store is preparing your items',
    'ready_for_pickup': 'Items are ready for pickup',
    'picked_up': 'Driver has picked up your order',
    'out_for_delivery': 'Your order is on the way',
    'delivered': 'Order delivered successfully',
    'cancelled': 'Order has been cancelled',
    'returned': 'Order has been returned'
  };
  return messages[status] || 'Status updated';
};

// Method to calculate estimated delivery time
orderSchema.methods.calculateEstimatedDeliveryTime = function() {
  const now = new Date();
  const preparationTime = 20; // minutes
  const deliveryTime = 30; // minutes
  
  const estimated = new Date(now.getTime() + (preparationTime + deliveryTime) * 60000);
  return estimated;
};

// Virtual for delivery duration
orderSchema.virtual('deliveryDuration').get(function() {
  if (this.actualDeliveryTime && this.createdAt) {
    const duration = this.actualDeliveryTime - this.createdAt;
    return Math.round(duration / (1000 * 60)); // minutes
  }
  return null;
});

// Method to check if order can be cancelled
orderSchema.methods.canBeCancelled = function() {
  const cancellableStatuses = ['pending', 'confirmed', 'assigned'];
  return cancellableStatuses.includes(this.status);
};

// Method to update driver location
orderSchema.methods.updateDriverLocation = function(lat, lng) {
  this.driverLocation = {
    lat,
    lng,
    lastUpdated: new Date()
  };
};

module.exports = mongoose.model('Order', orderSchema);