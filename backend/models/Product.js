const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [100, 'Product name cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  category: {
    type: String,
    required: [true, 'Product category is required'],
    enum: [
      'fruits_vegetables',
      'dairy',
      'meat_seafood',
      'bakery',
      'pantry',
      'frozen',
      'beverages',
      'snacks',
      'health_beauty',
      'household',
      'baby_care',
      'pet_care'
    ]
  },
  subcategory: {
    type: String,
    trim: true
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: [true, 'Store reference is required']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  originalPrice: {
    type: Number,
    min: [0, 'Original price cannot be negative']
  },
  unit: {
    type: String,
    required: [true, 'Unit is required'],
    enum: ['piece', 'kg', 'gram', 'liter', 'ml', 'pack', 'dozen', 'box', 'bunch', 'bottle']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0, 'Quantity cannot be negative']
  },
  images: [{
    type: String
  }],
  brand: {
    type: String,
    trim: true
  },
  barcode: {
    type: String,
    trim: true
  },
  nutritionalInfo: {
    calories: { type: Number },
    protein: { type: Number },
    carbs: { type: Number },
    fat: { type: Number },
    fiber: { type: Number },
    sugar: { type: Number }
  },
  allergens: [{
    type: String,
    enum: ['dairy', 'eggs', 'fish', 'shellfish', 'nuts', 'peanuts', 'wheat', 'soy']
  }],
  tags: [{
    type: String,
    trim: true
  }],
  isOrganic: {
    type: Boolean,
    default: false
  },
  isVegetarian: {
    type: Boolean,
    default: false
  },
  isVegan: {
    type: Boolean,
    default: false
  },
  isGlutenFree: {
    type: Boolean,
    default: false
  },
  expirationDate: {
    type: Date
  },
  rating: {
    average: {
      type: Number,
      default: 5,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  discountPercentage: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
productSchema.index({ store: 1 });
productSchema.index({ category: 1 });
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ isAvailable: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ price: 1 });

// Virtual for discount calculation
productSchema.virtual('discountedPrice').get(function() {
  if (this.discountPercentage > 0) {
    return Math.round((this.price * (1 - this.discountPercentage / 100)) * 100) / 100;
  }
  return this.price;
});

// Virtual for savings amount
productSchema.virtual('savings').get(function() {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round((this.originalPrice - this.price) * 100) / 100;
  }
  if (this.discountPercentage > 0) {
    return Math.round((this.price * (this.discountPercentage / 100)) * 100) / 100;
  }
  return 0;
});

// Virtual for checking if product is on sale
productSchema.virtual('isOnSale').get(function() {
  return this.discountPercentage > 0 || (this.originalPrice && this.originalPrice > this.price);
});

// Method to check if product is in stock
productSchema.methods.isInStock = function() {
  return this.isAvailable && this.quantity > 0;
};

// Method to reduce stock
productSchema.methods.reduceStock = function(amount) {
  if (this.quantity >= amount) {
    this.quantity -= amount;
    return true;
  }
  return false;
};

// Pre-save middleware to set availability based on quantity
productSchema.pre('save', function(next) {
  if (this.quantity <= 0) {
    this.isAvailable = false;
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);