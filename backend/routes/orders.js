const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Store = require('../models/Store');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { auth, adminOnly, authorize } = require('../middleware/auth');
const { validate, orderSchema, orderStatusSchema } = require('../middleware/validation');

const router = express.Router();

// Helper function to find nearby drivers
const findNearbyDrivers = async (lat, lng, radius = 10) => {
  try {
    return await User.find({
      role: 'driver',
      isActive: true,
      'driverInfo.isAvailable': true,
      'driverInfo.currentLocation': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      }
    });
  } catch (error) {
    console.error('Error finding nearby drivers:', error);
    return [];
  }
};

// Helper function to notify nearby drivers
const notifyNearbyDrivers = async (order, io) => {
  try {
    const drivers = await findNearbyDrivers(
      order.deliveryAddress.coordinates.lat,
      order.deliveryAddress.coordinates.lng
    );
    
    for (const driver of drivers) {
      // Create notification
      await Notification.createOrderNotification(
        order._id,
        'new_order_available',
        driver._id
      );
      
      // Send socket notification
      io.to(`driver:${driver._id}`).emit('newOrderAvailable', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        store: order.store,
        total: order.pricing.total,
        deliveryAddress: order.deliveryAddress,
        estimatedTime: 30
      });
    }
    
    return drivers.length;
  } catch (error) {
    console.error('Error notifying drivers:', error);
    return 0;
  }
};

// @route   POST /api/orders
// @desc    Create new order
// @access  Private (Customer only)
router.post('/', auth, authorize('customer'), validate(orderSchema), async (req, res) => {
  try {
    const { store, items, deliveryAddress, paymentMethod, specialInstructions } = req.body;
    
    // Verify store exists and is active
    const storeDoc = await Store.findById(store);
    if (!storeDoc || !storeDoc.isActive) {
      return res.status(400).json({ message: 'Store not found or inactive' });
    }
    
    // Calculate order pricing
    let subtotal = 0;
    const orderItems = [];
    
    for (const item of items) {
      const product = await Product.findById(item.product);
      
      if (!product || !product.isAvailable || product.quantity < item.quantity) {
        return res.status(400).json({ 
          message: `Product ${product?.name || 'not found'} is not available in requested quantity` 
        });
      }
      
      const itemSubtotal = product.price * item.quantity;
      subtotal += itemSubtotal;
      
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        unit: product.unit,
        subtotal: itemSubtotal
      });
      
      // Reduce product quantity
      product.quantity -= item.quantity;
      if (product.quantity <= 0) {
        product.isAvailable = false;
      }
      await product.save();
    }
    
    // Check minimum order requirement
    if (subtotal < storeDoc.minimumOrder) {
      return res.status(400).json({ 
        message: `Minimum order amount is $${storeDoc.minimumOrder}. Your order total is $${subtotal}` 
      });
    }
    
    // Calculate total with delivery fee and tax
    const deliveryFee = storeDoc.deliveryFee;
    const tax = Math.round(subtotal * 0.08 * 100) / 100; // 8% tax
    const total = subtotal + deliveryFee + tax;
    
    // Create order
    const order = new Order({
      customer: req.user._id,
      store: store,
      items: orderItems,
      pricing: {
        subtotal,
        deliveryFee,
        tax,
        total
      },
      deliveryAddress,
      paymentMethod,
      specialInstructions,
      estimatedDeliveryTime: new Date(Date.now() + 45 * 60 * 1000) // 45 minutes
    });
    
    await order.save();
    
    const populatedOrder = await Order.findById(order._id)
      .populate('customer', 'name phone')
      .populate('store', 'name address contact')
      .populate('items.product', 'name images');
    
    // Get socket.io instance
    const io = req.app.get('socketio');
    
    // Notify store about new order
    io.to(`store:${store}`).emit('newOrder', populatedOrder);
    
    // Notify nearby drivers
    const driversNotified = await notifyNearbyDrivers(populatedOrder, io);
    
    // Create notification for customer
    await Notification.createOrderNotification(
      order._id,
      'order_placed',
      req.user._id
    );
    
    res.status(201).json({
      message: 'Order placed successfully',
      order: populatedOrder,
      driversNotified
    });
    
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ message: 'Server error creating order' });
  }
});

// @route   GET /api/orders
// @desc    Get orders (filtered by user role)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, dateFrom, dateTo } = req.query;
    const skip = (page - 1) * limit;
    
    let query = {};
    
    // Filter by user role
    if (req.user.role === 'customer') {
      query.customer = req.user._id;
    } else if (req.user.role === 'driver') {
      query.driver = req.user._id;
    }
    // Admin can see all orders
    
    if (status) {
      query.status = status;
    }
    
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }
    
    const orders = await Order.find(query)
      .populate('customer', 'name phone')
      .populate('driver', 'name phone driverInfo.vehicleType')
      .populate('store', 'name address contact')
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Order.countDocuments(query);
    
    res.json({
      orders,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
    
  } catch (error) {
    console.error('Orders fetch error:', error);
    res.status(500).json({ message: 'Server error fetching orders' });
  }
});

// @route   GET /api/orders/:id
// @desc    Get single order
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name phone address')
      .populate('driver', 'name phone driverInfo')
      .populate('store', 'name address contact operatingHours')
      .populate('items.product', 'name images category');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Check if user has access to this order
    if (req.user.role === 'customer' && order.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    if (req.user.role === 'driver' && order.driver?._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    res.json({ order });
    
  } catch (error) {
    console.error('Order fetch error:', error);
    res.status(500).json({ message: 'Server error fetching order' });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Private
router.put('/:id/status', auth, validate(orderStatusSchema), async (req, res) => {
  try {
    const { status, message } = req.body;
    
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Check permissions
    const allowedTransitions = {
      admin: ['pending', 'confirmed', 'assigned', 'preparing', 'ready_for_pickup', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled', 'returned'],
      driver: ['picked_up', 'out_for_delivery', 'delivered'],
      customer: []
    };
    
    if (!allowedTransitions[req.user.role]?.includes(status)) {
      return res.status(403).json({ message: 'Not authorized to update to this status' });
    }
    
    // Validate status transitions
    const validTransitions = {
      'pending': ['confirmed', 'cancelled'],
      'confirmed': ['assigned', 'cancelled'],
      'assigned': ['preparing', 'cancelled'],
      'preparing': ['ready_for_pickup', 'cancelled'],
      'ready_for_pickup': ['picked_up'],
      'picked_up': ['out_for_delivery'],
      'out_for_delivery': ['delivered', 'returned'],
      'delivered': [],
      'cancelled': [],
      'returned': []
    };
    
    if (!validTransitions[order.status]?.includes(status)) {
      return res.status(400).json({ 
        message: `Cannot update status from ${order.status} to ${status}` 
      });
    }
    
    // Update order status
    order.status = status;
    if (message) {
      order.timeline[order.timeline.length - 1].message = message;
    }
    
    if (status === 'delivered') {
      order.actualDeliveryTime = new Date();
    }
    
    await order.save();
    
    const populatedOrder = await Order.findById(order._id)
      .populate('customer', 'name phone')
      .populate('driver', 'name phone')
      .populate('store', 'name');
    
    // Get socket.io instance
    const io = req.app.get('socketio');
    
    // Emit status update to relevant parties
    io.to(`customer:${order.customer}`).emit('orderStatusUpdate', {
      orderId: order._id,
      status: status,
      message: order.getStatusMessage(status)
    });
    
    if (order.driver) {
      io.to(`driver:${order.driver}`).emit('orderStatusUpdate', {
        orderId: order._id,
        status: status,
        message: order.getStatusMessage(status)
      });
    }
    
    // Create notifications based on status
    const notificationTypes = {
      'confirmed': 'order_confirmed',
      'picked_up': 'order_picked_up',
      'delivered': 'order_delivered',
      'cancelled': 'order_cancelled'
    };
    
    if (notificationTypes[status]) {
      await Notification.createOrderNotification(
        order._id,
        notificationTypes[status],
        order.customer
      );
    }
    
    res.json({
      message: 'Order status updated successfully',
      order: populatedOrder
    });
    
  } catch (error) {
    console.error('Order status update error:', error);
    res.status(500).json({ message: 'Server error updating order status' });
  }
});

// @route   PUT /api/orders/:id/assign
// @desc    Assign driver to order
// @access  Private (Admin or Driver)
router.put('/:id/assign', auth, async (req, res) => {
  try {
    const { driverId } = req.body;
    
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // If driver is assigning themselves
    if (req.user.role === 'driver') {
      if (driverId && driverId !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Cannot assign to another driver' });
      }
      
      if (!req.user.driverInfo?.isAvailable) {
        return res.status(400).json({ message: 'Driver is not available' });
      }
      
      // Auto-assign current driver
      order.driver = req.user._id;
      order.status = 'assigned';
    } else if (req.user.role === 'admin') {
      // Admin can assign any driver
      if (!driverId) {
        return res.status(400).json({ message: 'Driver ID is required' });
      }
      
      const driver = await User.findById(driverId);
      if (!driver || driver.role !== 'driver' || !driver.isActive) {
        return res.status(400).json({ message: 'Invalid driver' });
      }
      
      if (!driver.driverInfo?.isAvailable) {
        return res.status(400).json({ message: 'Driver is not available' });
      }
      
      order.driver = driverId;
      order.status = 'assigned';
    } else {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await order.save();
    
    const populatedOrder = await Order.findById(order._id)
      .populate('customer', 'name phone')
      .populate('driver', 'name phone driverInfo')
      .populate('store', 'name');
    
    // Get socket.io instance
    const io = req.app.get('socketio');
    
    // Notify customer about driver assignment
    io.to(`customer:${order.customer}`).emit('driverAssigned', {
      orderId: order._id,
      driver: populatedOrder.driver
    });
    
    // Notify other drivers that order is no longer available
    io.emit('orderTaken', { orderId: order._id });
    
    // Create notifications
    await Notification.createOrderNotification(
      order._id,
      'order_assigned',
      order.customer
    );
    
    res.json({
      message: 'Driver assigned successfully',
      order: populatedOrder
    });
    
  } catch (error) {
    console.error('Order assignment error:', error);
    res.status(500).json({ message: 'Server error assigning driver' });
  }
});

// @route   PUT /api/orders/:id/cancel
// @desc    Cancel order
// @access  Private
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const { reason } = req.body;
    
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Check if user can cancel this order
    if (req.user.role === 'customer' && order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    if (!order.canBeCancelled()) {
      return res.status(400).json({ message: 'Order cannot be cancelled at this stage' });
    }
    
    // Restore product quantities
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { quantity: item.quantity },
        $set: { isAvailable: true }
      });
    }
    
    // Update order
    order.status = 'cancelled';
    order.cancellation = {
      reason,
      cancelledBy: req.user._id,
      cancelledAt: new Date()
    };
    
    await order.save();
    
    const populatedOrder = await Order.findById(order._id)
      .populate('customer', 'name phone')
      .populate('driver', 'name phone')
      .populate('store', 'name');
    
    // Get socket.io instance
    const io = req.app.get('socketio');
    
    // Notify relevant parties
    io.to(`customer:${order.customer}`).emit('orderCancelled', {
      orderId: order._id,
      reason
    });
    
    if (order.driver) {
      io.to(`driver:${order.driver}`).emit('orderCancelled', {
        orderId: order._id,
        reason
      });
    }
    
    // Create notification
    await Notification.createOrderNotification(
      order._id,
      'order_cancelled',
      order.customer
    );
    
    res.json({
      message: 'Order cancelled successfully',
      order: populatedOrder
    });
    
  } catch (error) {
    console.error('Order cancellation error:', error);
    res.status(500).json({ message: 'Server error cancelling order' });
  }
});

// @route   GET /api/orders/available/driver
// @desc    Get available orders for driver
// @access  Private (Driver only)
router.get('/available/driver', auth, authorize('driver'), async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Location coordinates are required' });
    }
    
    const orders = await Order.find({
      status: 'confirmed',
      driver: null,
      'deliveryAddress.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: radius * 1000
        }
      }
    })
    .populate('customer', 'name phone')
    .populate('store', 'name address')
    .sort({ createdAt: -1 })
    .limit(10);
    
    res.json({ orders });
    
  } catch (error) {
    console.error('Available orders fetch error:', error);
    res.status(500).json({ message: 'Server error fetching available orders' });
  }
});

// @route   PUT /api/orders/:id/driver-location
// @desc    Update driver location for order tracking
// @access  Private (Driver only)
router.put('/:id/driver-location', auth, authorize('driver'), async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }
    
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    if (order.driver?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    order.updateDriverLocation(lat, lng);
    await order.save();
    
    // Get socket.io instance
    const io = req.app.get('socketio');
    
    // Emit location update to customer
    io.to(`customer:${order.customer}`).emit('driverLocationUpdate', {
      orderId: order._id,
      location: { lat, lng },
      timestamp: new Date()
    });
    
    res.json({
      message: 'Location updated successfully',
      location: { lat, lng }
    });
    
  } catch (error) {
    console.error('Driver location update error:', error);
    res.status(500).json({ message: 'Server error updating location' });
  }
});

module.exports = router;