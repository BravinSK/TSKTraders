const Joi = require('joi');

// Generic validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        message: 'Validation error',
        errors
      });
    }
    
    next();
  };
};

// User registration validation schema
const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Name is required',
    'string.min': 'Name must be at least 2 characters long',
    'string.max': 'Name cannot be more than 100 characters'
  }),
  email: Joi.string().email().lowercase().required().messages({
    'string.email': 'Please enter a valid email address',
    'string.empty': 'Email is required'
  }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Password must be at least 6 characters long',
    'string.empty': 'Password is required'
  }),
  phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).required().messages({
    'string.pattern.base': 'Please enter a valid phone number',
    'string.empty': 'Phone number is required'
  }),
  role: Joi.string().valid('customer', 'driver', 'admin', 'store').default('customer'),
  address: Joi.when('role', {
    is: 'customer',
    then: Joi.object({
      street: Joi.string().required(),
      city: Joi.string().required(),
      state: Joi.string().required(),
      zipCode: Joi.string().required(),
      coordinates: Joi.object({
        lat: Joi.number().required(),
        lng: Joi.number().required()
      })
    }).required(),
    otherwise: Joi.optional()
  }),
  driverInfo: Joi.when('role', {
    is: 'driver',
    then: Joi.object({
      vehicleType: Joi.string().required(),
      vehicleModel: Joi.string().required(),
      vehicleNumber: Joi.string().required(),
      licenseNumber: Joi.string().required()
    }).required(),
    otherwise: Joi.optional()
  }),
  storeInfo: Joi.when('role', {
    is: 'store',
    then: Joi.object({
      storeName: Joi.string().trim().min(2).max(100).required(),
      storeDescription: Joi.string().max(500).required(),
      category: Joi.string().required(),
      businessLicense: Joi.string().required()
    }).required(),
    otherwise: Joi.optional()
  })
});

// User login validation schema
const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please enter a valid email address',
    'string.empty': 'Email is required'
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Password is required'
  })
});

// Store validation schema
const storeSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  description: Joi.string().max(500).optional(),
  category: Joi.string().valid('supermarket', 'grocery', 'pharmacy', 'convenience', 'specialty').required(),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    coordinates: Joi.object({
      lat: Joi.number().required(),
      lng: Joi.number().required()
    }).required()
  }).required(),
  contact: Joi.object({
    phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).required(),
    email: Joi.string().email().optional()
  }).required(),
  deliveryFee: Joi.number().min(0).required(),
  minimumOrder: Joi.number().min(0).required(),
  deliveryRadius: Joi.number().min(1).default(10),
  tags: Joi.array().items(Joi.string()).optional(),
  features: Joi.array().items(
    Joi.string().valid('24/7', 'express_delivery', 'organic', 'halal', 'kosher', 'vegan_friendly')
  ).optional()
});

// Product validation schema
const productSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  description: Joi.string().max(500).optional(),
  category: Joi.string().valid(
    'fruits_vegetables', 'dairy', 'meat_seafood', 'bakery', 'pantry',
    'frozen', 'beverages', 'snacks', 'health_beauty', 'household',
    'baby_care', 'pet_care'
  ).required(),
  subcategory: Joi.string().optional(),
  store: Joi.string().hex().length(24).required(),
  price: Joi.number().min(0).required(),
  originalPrice: Joi.number().min(0).optional(),
  unit: Joi.string().valid('piece', 'kg', 'gram', 'liter', 'ml', 'pack', 'dozen', 'box').required(),
  quantity: Joi.number().min(0).required(),
  brand: Joi.string().optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  discountPercentage: Joi.number().min(0).max(100).default(0)
});

// Order validation schema
const orderSchema = Joi.object({
  store: Joi.string().hex().length(24).required(),
  items: Joi.array().items(
    Joi.object({
      product: Joi.string().hex().length(24).required(),
      quantity: Joi.number().min(1).required()
    })
  ).min(1).required(),
  deliveryAddress: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    coordinates: Joi.object({
      lat: Joi.number().required(),
      lng: Joi.number().required()
    }).required(),
    instructions: Joi.string().optional()
  }).required(),
  paymentMethod: Joi.string().valid('cash_on_delivery', 'card', 'upi', 'wallet').default('cash_on_delivery'),
  specialInstructions: Joi.string().max(500).optional()
});

// Profile update validation schema
const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).optional(),
  address: Joi.object({
    street: Joi.string(),
    city: Joi.string(),
    state: Joi.string(),
    zipCode: Joi.string(),
    coordinates: Joi.object({
      lat: Joi.number(),
      lng: Joi.number()
    })
  }).optional(),
  driverInfo: Joi.object({
    vehicleType: Joi.string().valid('bike', 'scooter', 'car', 'bicycle'),
    vehicleNumber: Joi.string(),
    licenseNumber: Joi.string(),
    isAvailable: Joi.boolean()
  }).optional()
});

// Password change validation schema
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'string.empty': 'Current password is required'
  }),
  newPassword: Joi.string().min(6).required().messages({
    'string.min': 'New password must be at least 6 characters long',
    'string.empty': 'New password is required'
  })
});

// Order status update validation schema
const orderStatusSchema = Joi.object({
  status: Joi.string().valid(
    'pending', 'confirmed', 'assigned', 'preparing', 'ready_for_pickup',
    'picked_up', 'out_for_delivery', 'delivered', 'cancelled', 'returned'
  ).required(),
  message: Joi.string().optional()
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  storeSchema,
  productSchema,
  orderSchema,
  updateProfileSchema,
  changePasswordSchema,
  orderStatusSchema
};