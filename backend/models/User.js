const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long'],
    select: false
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number']
  },
  role: {
    type: String,
    enum: ['customer', 'driver', 'admin', 'store'],
    default: 'customer'
  },
  address: {
    street: {
      type: String,
      required: function() { return this.role === 'customer'; }
    },
    city: {
      type: String,
      required: function() { return this.role === 'customer'; }
    },
    state: {
      type: String,
      required: function() { return this.role === 'customer'; }
    },
    zipCode: {
      type: String,
      required: function() { return this.role === 'customer'; }
    },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  // Driver specific fields
  driverInfo: {
    vehicleType: {
      type: String,
      enum: ['bike', 'scooter', 'car', 'bicycle'],
      required: function() { return this.role === 'driver'; }
    },
    vehicleNumber: {
      type: String,
      required: function() { return this.role === 'driver'; }
    },
    licenseNumber: {
      type: String,
      required: function() { return this.role === 'driver'; }
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    currentLocation: {
      lat: { type: Number },
      lng: { type: Number }
    },
    earnings: {
      total: { type: Number, default: 0 },
      thisMonth: { type: Number, default: 0 }
    },
    rating: {
      average: { type: Number, default: 5 },
      count: { type: Number, default: 0 }
    }
  },
  // Store specific fields
  storeInfo: {
    storeName: {
      type: String,
      required: function() { return this.role === 'store'; }
    },
    storeDescription: {
      type: String,
      required: function() { return this.role === 'store'; }
    },
    category: {
      type: String,
      enum: ['restaurant', 'grocery', 'pharmacy', 'electronics', 'fashion', 'home_garden', 'sports'],
      required: function() { return this.role === 'store'; }
    },
    businessLicense: {
      type: String,
      required: function() { return this.role === 'store'; }
    },
    operatingHours: [{
      day: {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      },
      isOpen: { type: Boolean, default: true },
      openTime: String,
      closeTime: String
    }],
    deliveryRadius: {
      type: Number,
      default: 10 // in kilometers
    },
    minimumOrder: {
      type: Number,
      default: 0
    },
    deliveryFee: {
      type: Number,
      default: 2.99
    },
    rating: {
      average: { type: Number, default: 5 },
      count: { type: Number, default: 0 }
    },
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for geospatial queries
userSchema.index({ "address.coordinates": "2dsphere" });
userSchema.index({ "driverInfo.currentLocation": "2dsphere" });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// Method to get public profile
userSchema.methods.getPublicProfile = function() {
  const user = this.toObject();
  delete user.password;
  return user;
};

// Virtual for full address
userSchema.virtual('fullAddress').get(function() {
  if (this.address) {
    return `${this.address.street}, ${this.address.city}, ${this.address.state} ${this.address.zipCode}`;
  }
  return '';
});

module.exports = mongoose.model('User', userSchema);