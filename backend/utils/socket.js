const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Store active connections
const activeConnections = new Map();

const handleSocketConnection = (socket, io) => {
  console.log(`Socket connected: ${socket.id}`);
  
  // Authenticate socket connection
  socket.on('authenticate', async (token) => {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      
      if (!user || !user.isActive) {
        socket.emit('auth_error', { message: 'Invalid token or inactive user' });
        return;
      }
      
      // Store user info in socket
      socket.userId = user._id.toString();
      socket.userRole = user.role;
      
      // Join user-specific room
      socket.join(`user:${socket.userId}`);
      
      // Join role-specific rooms
      if (user.role === 'driver') {
        socket.join(`driver:${socket.userId}`);
        socket.join('drivers');
      } else if (user.role === 'customer') {
        socket.join(`customer:${socket.userId}`);
        socket.join('customers');
      } else if (user.role === 'admin') {
        socket.join(`admin:${socket.userId}`);
        socket.join('admins');
      }
      
      // Store connection
      activeConnections.set(socket.id, {
        userId: socket.userId,
        role: socket.userRole,
        connectedAt: new Date()
      });
      
      socket.emit('authenticated', {
        message: 'Successfully authenticated',
        userId: socket.userId,
        role: socket.userRole
      });
      
      console.log(`User ${user.name} (${user.role}) authenticated via socket`);
      
    } catch (error) {
      console.error('Socket authentication error:', error);
      socket.emit('auth_error', { message: 'Authentication failed' });
    }
  });
  
  // Handle driver location updates
  socket.on('updateDriverLocation', async (data) => {
    try {
      if (socket.userRole !== 'driver') {
        socket.emit('error', { message: 'Only drivers can update location' });
        return;
      }
      
      const { lat, lng } = data;
      
      if (!lat || !lng) {
        socket.emit('error', { message: 'Invalid location data' });
        return;
      }
      
      // Update driver location in database
      await User.findByIdAndUpdate(socket.userId, {
        $set: {
          'driverInfo.currentLocation': { lat, lng }
        }
      });
      
      // Broadcast location to admin dashboard
      io.to('admins').emit('driverLocationUpdate', {
        driverId: socket.userId,
        location: { lat, lng },
        timestamp: new Date()
      });
      
      socket.emit('locationUpdateSuccess', { message: 'Location updated successfully' });
      
    } catch (error) {
      console.error('Driver location update error:', error);
      socket.emit('error', { message: 'Failed to update location' });
    }
  });
  
  // Handle driver availability toggle
  socket.on('toggleAvailability', async (data) => {
    try {
      if (socket.userRole !== 'driver') {
        socket.emit('error', { message: 'Only drivers can toggle availability' });
        return;
      }
      
      const { isAvailable } = data;
      
      await User.findByIdAndUpdate(socket.userId, {
        $set: {
          'driverInfo.isAvailable': isAvailable
        }
      });
      
      // Notify admin about availability change
      io.to('admins').emit('driverAvailabilityChange', {
        driverId: socket.userId,
        isAvailable,
        timestamp: new Date()
      });
      
      socket.emit('availabilityUpdateSuccess', {
        message: `You are now ${isAvailable ? 'available' : 'offline'}`,
        isAvailable
      });
      
    } catch (error) {
      console.error('Driver availability toggle error:', error);
      socket.emit('error', { message: 'Failed to update availability' });
    }
  });
  
  // Handle order status updates in real-time
  socket.on('orderStatusUpdate', (data) => {
    try {
      const { orderId, customerId, driverId, status, message } = data;
      
      // Emit to customer
      if (customerId) {
        io.to(`customer:${customerId}`).emit('orderStatusChanged', {
          orderId,
          status,
          message,
          timestamp: new Date()
        });
      }
      
      // Emit to driver
      if (driverId) {
        io.to(`driver:${driverId}`).emit('orderStatusChanged', {
          orderId,
          status,
          message,
          timestamp: new Date()
        });
      }
      
      // Emit to admins
      io.to('admins').emit('orderStatusChanged', {
        orderId,
        customerId,
        driverId,
        status,
        message,
        timestamp: new Date()
      });
      
    } catch (error) {
      console.error('Order status update error:', error);
    }
  });
  
  // Handle typing indicators for support chat
  socket.on('typing', (data) => {
    const { conversationId, isTyping } = data;
    socket.to(`conversation:${conversationId}`).emit('userTyping', {
      userId: socket.userId,
      isTyping,
      timestamp: new Date()
    });
  });
  
  // Handle joining conversation rooms for support
  socket.on('joinConversation', (conversationId) => {
    socket.join(`conversation:${conversationId}`);
    console.log(`User ${socket.userId} joined conversation ${conversationId}`);
  });
  
  // Handle leaving conversation rooms
  socket.on('leaveConversation', (conversationId) => {
    socket.leave(`conversation:${conversationId}`);
    console.log(`User ${socket.userId} left conversation ${conversationId}`);
  });
  
  // Handle admin broadcasting
  socket.on('adminBroadcast', (data) => {
    if (socket.userRole !== 'admin') {
      socket.emit('error', { message: 'Only admins can broadcast messages' });
      return;
    }
    
    const { message, type, targetRole } = data;
    
    const targetRoom = targetRole ? targetRole + 's' : 'authenticated_users';
    io.to(targetRoom).emit('adminBroadcast', {
      message,
      type,
      timestamp: new Date()
    });
  });
  
  // Handle ping/pong for connection health
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: new Date() });
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    
    // Remove from active connections
    const connection = activeConnections.get(socket.id);
    if (connection) {
      console.log(`User ${connection.userId} (${connection.role}) disconnected`);
      activeConnections.delete(socket.id);
      
      // Notify admins of driver disconnection
      if (connection.role === 'driver') {
        io.to('admins').emit('driverDisconnected', {
          driverId: connection.userId,
          timestamp: new Date()
        });
      }
    }
  });
  
  // Handle errors
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
};

// Get active connections count by role
const getActiveConnectionsCount = (role = null) => {
  if (role) {
    return Array.from(activeConnections.values()).filter(conn => conn.role === role).length;
  }
  return activeConnections.size;
};

// Get active drivers
const getActiveDrivers = () => {
  return Array.from(activeConnections.values())
    .filter(conn => conn.role === 'driver')
    .map(conn => conn.userId);
};

// Broadcast to role
const broadcastToRole = (io, role, event, data) => {
  io.to(role + 's').emit(event, {
    ...data,
    timestamp: new Date()
  });
};

// Broadcast system maintenance message
const broadcastMaintenance = (io, message, scheduledTime = null) => {
  io.emit('maintenanceNotice', {
    message,
    scheduledTime,
    timestamp: new Date()
  });
};

module.exports = {
  handleSocketConnection,
  getActiveConnectionsCount,
  getActiveDrivers,
  broadcastToRole,
  broadcastMaintenance,
  activeConnections
};