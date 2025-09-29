const express = require('express');
const User = require('../models/User');
const { auth, adminOnly, authorize } = require('../middleware/auth');
const { validate, updateProfileSchema, changePasswordSchema } = require('../middleware/validation');

const router = express.Router();

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    res.json({
      user: req.user.getPublicProfile()
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, validate(updateProfileSchema), async (req, res) => {
  try {
    const updates = req.body;
    const userId = req.user._id;
    
    // Remove fields that shouldn't be updated directly
    delete updates.email;
    delete updates.password;
    delete updates.role;
    delete updates.isActive;
    
    // Update user
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    );
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      message: 'Profile updated successfully',
      user: user.getPublicProfile()
    });
    
  } catch (error) {
    console.error('Profile update error:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({ message: 'Validation error', errors });
    }
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

// @route   PUT /api/users/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password', auth, validate(changePasswordSchema), async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user._id;
    
    // Get user with password
    const user = await User.findById(userId).select('+password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    // Update password
    user.password = newPassword;
    await user.save();
    
    res.json({
      message: 'Password changed successfully'
    });
    
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({ message: 'Server error changing password' });
  }
});

// @route   PUT /api/users/driver/location
// @desc    Update driver location
// @access  Private (Driver only)
router.put('/driver/location', auth, authorize('driver'), async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'driverInfo.currentLocation': { lat, lng }
        }
      },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ message: 'Driver not found' });
    }
    
    // Emit location update to socket
    const io = req.app.get('socketio');
    io.to(`driver:${user._id}`).emit('locationUpdated', { lat, lng });
    
    res.json({
      message: 'Location updated successfully',
      location: { lat, lng }
    });
    
  } catch (error) {
    console.error('Location update error:', error);
    res.status(500).json({ message: 'Server error updating location' });
  }
});

// @route   PUT /api/users/driver/availability
// @desc    Update driver availability
// @access  Private (Driver only)
router.put('/driver/availability', auth, authorize('driver'), async (req, res) => {
  try {
    const { isAvailable } = req.body;
    
    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({ message: 'isAvailable must be a boolean value' });
    }
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'driverInfo.isAvailable': isAvailable
        }
      },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ message: 'Driver not found' });
    }
    
    res.json({
      message: `Driver ${isAvailable ? 'is now available' : 'went offline'}`,
      isAvailable
    });
    
  } catch (error) {
    console.error('Availability update error:', error);
    res.status(500).json({ message: 'Server error updating availability' });
  }
});

// @route   GET /api/users/driver/earnings
// @desc    Get driver earnings
// @access  Private (Driver only)
router.get('/driver/earnings', auth, authorize('driver'), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'Driver not found' });
    }
    
    const earnings = user.driverInfo.earnings || { total: 0, thisMonth: 0 };
    
    res.json({
      earnings
    });
    
  } catch (error) {
    console.error('Earnings fetch error:', error);
    res.status(500).json({ message: 'Server error fetching earnings' });
  }
});

// @route   GET /api/users
// @desc    Get all users (Admin only)
// @access  Private (Admin only)
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    const skip = (page - 1) * limit;
    
    // Build query
    const query = {};
    
    if (role) {
      query.role = role;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    res.json({
      users,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
    
  } catch (error) {
    console.error('Users fetch error:', error);
    res.status(500).json({ message: 'Server error fetching users' });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID (Admin only)
// @access  Private (Admin only)
router.get('/:id', auth, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ user });
    
  } catch (error) {
    console.error('User fetch error:', error);
    res.status(500).json({ message: 'Server error fetching user' });
  }
});

// @route   PUT /api/users/:id/activate
// @desc    Activate/Deactivate user (Admin only)
// @access  Private (Admin only)
router.put('/:id/activate', auth, adminOnly, async (req, res) => {
  try {
    const { isActive } = req.body;
    
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be a boolean value' });
    }
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      user
    });
    
  } catch (error) {
    console.error('User activation error:', error);
    res.status(500).json({ message: 'Server error updating user status' });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete user (Admin only)
// @access  Private (Admin only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Check if user has active orders
    const Order = require('../models/Order');
    const activeOrders = await Order.countDocuments({
      $or: [
        { customer: user._id },
        { driver: user._id }
      ],
      status: { $nin: ['delivered', 'cancelled'] }
    });
    
    if (activeOrders > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete user with active orders. Deactivate instead.' 
      });
    }
    
    await User.findByIdAndDelete(req.params.id);
    
    res.json({
      message: 'User deleted successfully'
    });
    
  } catch (error) {
    console.error('User deletion error:', error);
    res.status(500).json({ message: 'Server error deleting user' });
  }
});

// @route   GET /api/users/drivers/available
// @desc    Get available drivers near location
// @access  Private
router.get('/drivers/available', auth, async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }
    
    const drivers = await User.find({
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
    }).select('name phone driverInfo');
    
    res.json({ drivers });
    
  } catch (error) {
    console.error('Available drivers fetch error:', error);
    res.status(500).json({ message: 'Server error fetching available drivers' });
  }
});

module.exports = router;