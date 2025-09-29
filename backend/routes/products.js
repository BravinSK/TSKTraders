const express = require('express');
const Product = require('../models/Product');
const Store = require('../models/Store');
const { auth, adminOnly, optionalAuth } = require('../middleware/auth');
const { validate, productSchema } = require('../middleware/validation');

const router = express.Router();

// @route   GET /api/products
// @desc    Get all products with filtering and pagination
// @access  Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      search, 
      storeId,
      sortBy = 'name',
      minPrice,
      maxPrice,
      inStock = true,
      featured
    } = req.query;
    
    const skip = (page - 1) * limit;
    
    // Build query
    let query = {};
    
    if (inStock === 'true') {
      query.isAvailable = true;
      query.quantity = { $gt: 0 };
    }
    
    if (category) {
      query.category = category;
    }
    
    if (storeId) {
      query.store = storeId;
    }
    
    if (featured === 'true') {
      query.isFeatured = true;
    }
    
    if (search) {
      query.$text = { $search: search };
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
      case 'relevance':
        if (search) {
          sortOptions = { score: { $meta: 'textScore' } };
        } else {
          sortOptions = { 'rating.average': -1 };
        }
        break;
      default:
        sortOptions = { name: 1 };
    }
    
    let products = await Product.find(query)
      .populate('store', 'name category deliveryFee')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Product.countDocuments(query);
    
    res.json({
      products,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
    
  } catch (error) {
    console.error('Products fetch error:', error);
    res.status(500).json({ message: 'Server error fetching products' });
  }
});

// @route   GET /api/products/:id
// @desc    Get single product
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('store', 'name category address deliveryFee minimumOrder rating');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    if (!product.isAvailable && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({ message: 'Product not available' });
    }
    
    res.json({ product });
    
  } catch (error) {
    console.error('Product fetch error:', error);
    res.status(500).json({ message: 'Server error fetching product' });
  }
});

// @route   POST /api/products
// @desc    Create new product
// @access  Private (Admin only)
router.post('/', auth, adminOnly, validate(productSchema), async (req, res) => {
  try {
    // Verify store exists
    const store = await Store.findById(req.body.store);
    if (!store) {
      return res.status(400).json({ message: 'Store not found' });
    }
    
    const product = new Product(req.body);
    await product.save();
    
    const populatedProduct = await Product.findById(product._id)
      .populate('store', 'name category');
    
    res.status(201).json({
      message: 'Product created successfully',
      product: populatedProduct
    });
    
  } catch (error) {
    console.error('Product creation error:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({ message: 'Validation error', errors });
    }
    res.status(500).json({ message: 'Server error creating product' });
  }
});

// @route   PUT /api/products/:id
// @desc    Update product
// @access  Private (Admin only)
router.put('/:id', auth, adminOnly, validate(productSchema), async (req, res) => {
  try {
    // If updating store, verify it exists
    if (req.body.store) {
      const store = await Store.findById(req.body.store);
      if (!store) {
        return res.status(400).json({ message: 'Store not found' });
      }
    }
    
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('store', 'name category');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json({
      message: 'Product updated successfully',
      product
    });
    
  } catch (error) {
    console.error('Product update error:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({ message: 'Validation error', errors });
    }
    res.status(500).json({ message: 'Server error updating product' });
  }
});

// @route   DELETE /api/products/:id
// @desc    Delete product
// @access  Private (Admin only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Check if product is in any active orders
    const Order = require('../models/Order');
    const activeOrders = await Order.countDocuments({
      'items.product': product._id,
      status: { $nin: ['delivered', 'cancelled'] }
    });
    
    if (activeOrders > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete product with active orders. Set as unavailable instead.' 
      });
    }
    
    await Product.findByIdAndDelete(req.params.id);
    
    res.json({
      message: 'Product deleted successfully'
    });
    
  } catch (error) {
    console.error('Product deletion error:', error);
    res.status(500).json({ message: 'Server error deleting product' });
  }
});

// @route   PUT /api/products/:id/availability
// @desc    Update product availability
// @access  Private (Admin only)
router.put('/:id/availability', auth, adminOnly, async (req, res) => {
  try {
    const { isAvailable } = req.body;
    
    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({ message: 'isAvailable must be a boolean value' });
    }
    
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isAvailable },
      { new: true }
    ).populate('store', 'name category');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json({
      message: `Product ${isAvailable ? 'is now available' : 'set as unavailable'}`,
      product
    });
    
  } catch (error) {
    console.error('Product availability update error:', error);
    res.status(500).json({ message: 'Server error updating product availability' });
  }
});

// @route   PUT /api/products/:id/stock
// @desc    Update product stock
// @access  Private (Admin only)
router.put('/:id/stock', auth, adminOnly, async (req, res) => {
  try {
    const { quantity } = req.body;
    
    if (typeof quantity !== 'number' || quantity < 0) {
      return res.status(400).json({ message: 'Quantity must be a non-negative number' });
    }
    
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { 
        quantity,
        isAvailable: quantity > 0
      },
      { new: true }
    ).populate('store', 'name category');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json({
      message: 'Product stock updated successfully',
      product
    });
    
  } catch (error) {
    console.error('Product stock update error:', error);
    res.status(500).json({ message: 'Server error updating product stock' });
  }
});

// @route   PUT /api/products/:id/featured
// @desc    Toggle product featured status
// @access  Private (Admin only)
router.put('/:id/featured', auth, adminOnly, async (req, res) => {
  try {
    const { isFeatured } = req.body;
    
    if (typeof isFeatured !== 'boolean') {
      return res.status(400).json({ message: 'isFeatured must be a boolean value' });
    }
    
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isFeatured },
      { new: true }
    ).populate('store', 'name category');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json({
      message: `Product ${isFeatured ? 'featured' : 'unfeatured'} successfully`,
      product
    });
    
  } catch (error) {
    console.error('Product featured update error:', error);
    res.status(500).json({ message: 'Server error updating product featured status' });
  }
});

// @route   GET /api/products/search/suggestions
// @desc    Get search suggestions
// @access  Public
router.get('/search/suggestions', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.length < 2) {
      return res.json({ suggestions: [] });
    }
    
    const suggestions = await Product.aggregate([
      {
        $match: {
          isAvailable: true,
          $or: [
            { name: { $regex: q, $options: 'i' } },
            { brand: { $regex: q, $options: 'i' } },
            { tags: { $in: [new RegExp(q, 'i')] } }
          ]
        }
      },
      {
        $group: {
          _id: null,
          names: { $addToSet: '$name' },
          brands: { $addToSet: '$brand' },
          categories: { $addToSet: '$category' }
        }
      },
      {
        $project: {
          suggestions: {
            $concatArrays: [
              { $slice: ['$names', 5] },
              { $slice: ['$brands', 3] },
              { $slice: ['$categories', 3] }
            ]
          }
        }
      }
    ]);
    
    const result = suggestions[0]?.suggestions || [];
    
    res.json({ suggestions: result });
    
  } catch (error) {
    console.error('Search suggestions error:', error);
    res.status(500).json({ message: 'Server error fetching suggestions' });
  }
});

// @route   GET /api/products/categories
// @desc    Get all product categories
// @access  Public
router.get('/meta/categories', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json({ categories });
  } catch (error) {
    console.error('Categories fetch error:', error);
    res.status(500).json({ message: 'Server error fetching categories' });
  }
});

// @route   GET /api/products/featured
// @desc    Get featured products
// @access  Public
router.get('/featured/list', async (req, res) => {
  try {
    const { limit = 12 } = req.query;
    
    const products = await Product.find({
      isFeatured: true,
      isAvailable: true,
      quantity: { $gt: 0 }
    })
    .populate('store', 'name category deliveryFee')
    .sort({ 'rating.average': -1 })
    .limit(parseInt(limit));
    
    res.json({ products });
    
  } catch (error) {
    console.error('Featured products fetch error:', error);
    res.status(500).json({ message: 'Server error fetching featured products' });
  }
});

module.exports = router;