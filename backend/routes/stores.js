const express = require('express');
const Store = require('../models/Store');
const Product = require('../models/Product');
const { auth, adminOnly, optionalAuth } = require('../middleware/auth');
const { validate, storeSchema } = require('../middleware/validation');

const router = express.Router();

// @route   GET /api/stores
// @desc    Get all stores with filtering and pagination
// @access  Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      category, 
      search, 
      lat, 
      lng, 
      radius = 10,
      sortBy = 'rating' 
    } = req.query;
    
    const skip = (page - 1) * limit;
    
    // Build query
    let query = { isActive: true };
    
    if (category) {
      query.category = category;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    // Location-based filtering
    if (lat && lng) {
      query['address.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      };
    }
    
    // Build sort options
    let sortOptions = {};
    switch (sortBy) {
      case 'rating':
        sortOptions = { 'rating.average': -1 };
        break;
      case 'name':
        sortOptions = { name: 1 };
        break;
      case 'deliveryFee':
        sortOptions = { deliveryFee: 1 };
        break;
      case 'distance':
        // Distance sorting is handled by $near
        break;
      default:
        sortOptions = { 'rating.average': -1 };
    }
    
    const stores = await Store.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Calculate distance if location is provided
    if (lat && lng) {
      stores.forEach(store => {
        store._doc.distance = store.calculateDistance(parseFloat(lat), parseFloat(lng));
      });
    }
    
    const total = await Store.countDocuments(query);
    
    res.json({
      stores,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
    
  } catch (error) {
    console.error('Stores fetch error:', error);
    res.status(500).json({ message: 'Server error fetching stores' });
  }
});

// @route   GET /api/stores/:id
// @desc    Get single store
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    if (!store.isActive && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    res.json({ store });
    
  } catch (error) {
    console.error('Store fetch error:', error);
    res.status(500).json({ message: 'Server error fetching store' });
  }
});

// @route   POST /api/stores
// @desc    Create new store
// @access  Private (Admin only)
router.post('/', auth, adminOnly, validate(storeSchema), async (req, res) => {
  try {
    const store = new Store(req.body);
    await store.save();
    
    res.status(201).json({
      message: 'Store created successfully',
      store
    });
    
  } catch (error) {
    console.error('Store creation error:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({ message: 'Validation error', errors });
    }
    res.status(500).json({ message: 'Server error creating store' });
  }
});

// @route   PUT /api/stores/:id
// @desc    Update store
// @access  Private (Admin only)
router.put('/:id', auth, adminOnly, validate(storeSchema), async (req, res) => {
  try {
    const store = await Store.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    res.json({
      message: 'Store updated successfully',
      store
    });
    
  } catch (error) {
    console.error('Store update error:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({ message: 'Validation error', errors });
    }
    res.status(500).json({ message: 'Server error updating store' });
  }
});

// @route   DELETE /api/stores/:id
// @desc    Delete store
// @access  Private (Admin only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    // Check if store has active orders
    const Order = require('../models/Order');
    const activeOrders = await Order.countDocuments({
      store: store._id,
      status: { $nin: ['delivered', 'cancelled'] }
    });
    
    if (activeOrders > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete store with active orders. Deactivate instead.' 
      });
    }
    
    // Delete associated products
    await Product.deleteMany({ store: store._id });
    
    await Store.findByIdAndDelete(req.params.id);
    
    res.json({
      message: 'Store and associated products deleted successfully'
    });
    
  } catch (error) {
    console.error('Store deletion error:', error);
    res.status(500).json({ message: 'Server error deleting store' });
  }
});

// @route   PUT /api/stores/:id/activate
// @desc    Activate/Deactivate store
// @access  Private (Admin only)
router.put('/:id/activate', auth, adminOnly, async (req, res) => {
  try {
    const { isActive } = req.body;
    
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be a boolean value' });
    }
    
    const store = await Store.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    );
    
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    res.json({
      message: `Store ${isActive ? 'activated' : 'deactivated'} successfully`,
      store
    });
    
  } catch (error) {
    console.error('Store activation error:', error);
    res.status(500).json({ message: 'Server error updating store status' });
  }
});

// @route   GET /api/stores/:id/products
// @desc    Get products for a specific store
// @access  Public
router.get('/:id/products', optionalAuth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      search, 
      sortBy = 'name',
      minPrice,
      maxPrice,
      inStock = true
    } = req.query;
    
    const skip = (page - 1) * limit;
    
    // Check if store exists
    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    if (!store.isActive && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    // Build query
    let query = { store: req.params.id };
    
    if (inStock === 'true') {
      query.isAvailable = true;
      query.quantity = { $gt: 0 };
    }
    
    if (category) {
      query.category = category;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    
    // Build sort options
    let sortOptions = {};
    switch (sortBy) {
      case 'name':
        sortOptions = { name: 1 };
        break;
      case 'price_low':
        sortOptions = { price: 1 };
        break;
      case 'price_high':
        sortOptions = { price: -1 };
        break;
      case 'rating':
        sortOptions = { 'rating.average': -1 };
        break;
      case 'newest':
        sortOptions = { createdAt: -1 };
        break;
      default:
        sortOptions = { name: 1 };
    }
    
    const products = await Product.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Product.countDocuments(query);
    
    // Get available categories for filtering
    const categories = await Product.distinct('category', { store: req.params.id });
    
    res.json({
      products,
      categories,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
    
  } catch (error) {
    console.error('Store products fetch error:', error);
    res.status(500).json({ message: 'Server error fetching store products' });
  }
});

// @route   GET /api/stores/categories
// @desc    Get all store categories
// @access  Public
router.get('/meta/categories', async (req, res) => {
  try {
    const categories = await Store.distinct('category');
    res.json({ categories });
  } catch (error) {
    console.error('Categories fetch error:', error);
    res.status(500).json({ message: 'Server error fetching categories' });
  }
});

// @route   GET /api/stores/:id/hours
// @desc    Get store operating hours
// @access  Public
router.get('/:id/hours', async (req, res) => {
  try {
    const store = await Store.findById(req.params.id).select('operatingHours name');
    
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    
    const isOpen = store.isOpen();
    
    res.json({
      name: store.name,
      operatingHours: store.operatingHours,
      isCurrentlyOpen: isOpen
    });
    
  } catch (error) {
    console.error('Store hours fetch error:', error);
    res.status(500).json({ message: 'Server error fetching store hours' });
  }
});

module.exports = router;