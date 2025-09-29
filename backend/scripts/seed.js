require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Store = require('../models/Store');
const Product = require('../models/Product');

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/delivery-app');
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Sample data
const sampleUsers = [
  // Admin user
  {
    name: 'Admin User',
    email: 'admin@demo.com',
    password: 'Admin@123',
    phone: '+1234567890',
    role: 'admin'
  },
  // Store users
  {
    name: 'FreshMart Store Manager',
    email: 'store@demo.com',
    password: 'Store@123',
    phone: '+1234567891',
    role: 'store',
    address: {
      street: '789 Broadway',
      city: 'New York',
      state: 'NY',
      zipCode: '10003',
      coordinates: { lat: 40.7282, lng: -73.9942 }
    },
    storeInfo: {
      storeName: 'FreshMart Supermarket',
      storeDescription: 'Your neighborhood supermarket with fresh groceries and daily essentials',
      category: 'grocery',
      businessLicense: 'BL123456789',
      operatingHours: [
        { day: 'monday', isOpen: true, openTime: '06:00', closeTime: '22:00' },
        { day: 'tuesday', isOpen: true, openTime: '06:00', closeTime: '22:00' },
        { day: 'wednesday', isOpen: true, openTime: '06:00', closeTime: '22:00' },
        { day: 'thursday', isOpen: true, openTime: '06:00', closeTime: '22:00' },
        { day: 'friday', isOpen: true, openTime: '06:00', closeTime: '22:00' },
        { day: 'saturday', isOpen: true, openTime: '07:00', closeTime: '21:00' },
        { day: 'sunday', isOpen: true, openTime: '08:00', closeTime: '20:00' }
      ],
      deliveryRadius: 10,
      minimumOrder: 15.00,
      deliveryFee: 2.99,
      isVerified: true
    }
  },
  {
    name: 'QuickStop Manager',
    email: 'store2@demo.com',
    password: 'Store@123',
    phone: '+1234567892',
    role: 'store',
    address: {
      street: '321 Park Ave',
      city: 'New York',
      state: 'NY',
      zipCode: '10010',
      coordinates: { lat: 40.7505, lng: -73.9934 }
    },
    storeInfo: {
      storeName: 'QuickStop Convenience',
      storeDescription: 'Quick and convenient shopping for everyday needs',
      category: 'grocery',
      businessLicense: 'BL987654321',
      operatingHours: [
        { day: 'monday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
        { day: 'tuesday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
        { day: 'wednesday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
        { day: 'thursday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
        { day: 'friday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
        { day: 'saturday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
        { day: 'sunday', isOpen: true, openTime: '00:00', closeTime: '23:59' }
      ],
      deliveryRadius: 8,
      minimumOrder: 10.00,
      deliveryFee: 1.99,
      isVerified: true
    }
  },
  // Customer with order history
  {
    name: 'John Smith',
    email: 'customer@demo.com',
    password: 'Customer@123',
    phone: '+1234567893',
    role: 'customer',
    address: {
      street: '123 Main St',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
      coordinates: { lat: 40.7128, lng: -74.0060 }
    }
  },
  // Driver
  {
    name: 'Mike Johnson',
    email: 'driver@demo.com',
    password: 'Driver@123',
    phone: '+1234567894',
    role: 'driver',
    driverInfo: {
      vehicleType: 'car',
      vehicleNumber: 'ABC123',
      licenseNumber: 'DL123456789',
      isAvailable: true,
      currentLocation: { lat: 40.7300, lng: -73.9950 },
      earnings: { total: 1250.50, thisMonth: 450.00 },
      rating: { average: 4.8, count: 125 }
    }
  }
];

const sampleStores = [
  {
    name: 'FreshMart Supermarket',
    description: 'Your neighborhood supermarket with fresh groceries and daily essentials',
    category: 'supermarket',
    address: {
      street: '789 Broadway',
      city: 'New York',
      state: 'NY',
      zipCode: '10003',
      coordinates: { lat: 40.7282, lng: -73.9942 }
    },
    contact: {
      phone: '+1234567895',
      email: 'contact@freshmart.com'
    },
    operatingHours: {
      monday: { open: '06:00', close: '22:00' },
      tuesday: { open: '06:00', close: '22:00' },
      wednesday: { open: '06:00', close: '22:00' },
      thursday: { open: '06:00', close: '22:00' },
      friday: { open: '06:00', close: '22:00' },
      saturday: { open: '07:00', close: '21:00' },
      sunday: { open: '08:00', close: '20:00' }
    },
    image: '/images/freshmart.jpg',
    rating: { average: 4.5, count: 120 },
    deliveryFee: 2.99,
    minimumOrder: 15.00,
    deliveryRadius: 5,
    tags: ['fresh', 'organic', 'local'],
    features: ['express_delivery', 'organic']
  },
  {
    name: 'QuickStop Convenience',
    description: 'Quick and convenient shopping for everyday needs',
    category: 'convenience',
    address: {
      street: '321 Park Ave',
      city: 'New York',
      state: 'NY',
      zipCode: '10010',
      coordinates: { lat: 40.7505, lng: -73.9934 }
    },
    contact: {
      phone: '+1234567896',
      email: 'info@quickstop.com'
    },
    operatingHours: {
      monday: { open: '00:00', close: '23:59' },
      tuesday: { open: '00:00', close: '23:59' },
      wednesday: { open: '00:00', close: '23:59' },
      thursday: { open: '00:00', close: '23:59' },
      friday: { open: '00:00', close: '23:59' },
      saturday: { open: '00:00', close: '23:59' },
      sunday: { open: '00:00', close: '23:59' }
    },
    image: '/images/quickstop.jpg',
    rating: { average: 4.2, count: 85 },
    deliveryFee: 1.99,
    minimumOrder: 10.00,
    deliveryRadius: 3,
    tags: ['convenience', 'quick', '24/7'],
    features: ['24/7', 'express_delivery']
  }
];

const generateProducts = (storeIds) => {
  const products = [];
  
  // FreshMart products (supermarket)
  const freshmartProducts = [
    {
      name: 'Organic Bananas',
      description: 'Fresh organic bananas, perfect for breakfast or snacks',
      category: 'fruits_vegetables',
      subcategory: 'fruits',
      store: storeIds[0],
      price: 2.99,
      unit: 'bunch',
      quantity: 50,
      images: ['/images/bananas.jpg'],
      brand: 'Organic Farm',
      isOrganic: true,
      isVegetarian: true,
      isVegan: true,
      tags: ['organic', 'fresh', 'healthy'],
      isFeatured: true,
      rating: { average: 4.8, count: 45 }
    },
    {
      name: 'Whole Milk',
      description: 'Fresh whole milk from local dairy farms',
      category: 'dairy',
      subcategory: 'milk',
      store: storeIds[0],
      price: 3.49,
      unit: 'liter',
      quantity: 30,
      images: ['/images/milk.jpg'],
      brand: 'Local Dairy',
      isVegetarian: true,
      tags: ['fresh', 'local', 'calcium'],
      rating: { average: 4.6, count: 32 }
    },
    {
      name: 'Sourdough Bread',
      description: 'Freshly baked sourdough bread, perfect for sandwiches',
      category: 'bakery',
      subcategory: 'bread',
      store: storeIds[0],
      price: 4.99,
      originalPrice: 5.99,
      unit: 'piece',
      quantity: 20,
      images: ['/images/bread.jpg'],
      brand: 'Artisan Bakery',
      isVegetarian: true,
      tags: ['fresh', 'artisan', 'daily-baked'],
      discountPercentage: 17,
      rating: { average: 4.9, count: 28 }
    },
    {
      name: 'Free-Range Chicken Breast',
      description: 'Premium free-range chicken breast, hormone-free',
      category: 'meat_seafood',
      subcategory: 'chicken',
      store: storeIds[0],
      price: 8.99,
      unit: 'kg',
      quantity: 15,
      images: ['/images/chicken.jpg'],
      brand: 'Farm Fresh',
      tags: ['free-range', 'hormone-free', 'protein'],
      rating: { average: 4.7, count: 22 }
    },
    {
      name: 'Mixed Salad Greens',
      description: 'Fresh mixed salad greens with arugula and spinach',
      category: 'fruits_vegetables',
      subcategory: 'leafy_greens',
      store: storeIds[0],
      price: 3.99,
      unit: 'pack',
      quantity: 25,
      images: ['/images/salad.jpg'],
      brand: 'Green Garden',
      isOrganic: true,
      isVegetarian: true,
      isVegan: true,
      tags: ['organic', 'fresh', 'healthy', 'ready-to-eat'],
      isFeatured: true,
      rating: { average: 4.5, count: 35 }
    }
  ];
  
  // QuickStop products (convenience)
  const quickstopProducts = [
    {
      name: 'Energy Drink',
      description: 'Refreshing energy drink to boost your day',
      category: 'beverages',
      subcategory: 'energy_drinks',
      store: storeIds[1],
      price: 2.49,
      unit: 'piece',
      quantity: 100,
      images: ['/images/energy-drink.jpg'],
      brand: 'PowerUp',
      tags: ['energy', 'caffeine', 'boost'],
      rating: { average: 4.2, count: 18 }
    },
    {
      name: 'Chocolate Chip Cookies',
      description: 'Delicious chocolate chip cookies, perfect for snacking',
      category: 'snacks',
      subcategory: 'cookies',
      store: storeIds[1],
      price: 3.99,
      originalPrice: 4.99,
      unit: 'pack',
      quantity: 40,
      images: ['/images/cookies.jpg'],
      brand: 'Sweet Treats',
      isVegetarian: true,
      tags: ['sweet', 'snack', 'chocolate'],
      discountPercentage: 20,
      isFeatured: true,
      rating: { average: 4.6, count: 25 }
    },
    {
      name: 'Hand Sanitizer',
      description: '70% alcohol hand sanitizer for effective cleaning',
      category: 'health_beauty',
      subcategory: 'sanitizers',
      store: storeIds[1],
      price: 1.99,
      unit: 'piece',
      quantity: 60,
      images: ['/images/sanitizer.jpg'],
      brand: 'CleanHands',
      tags: ['hygiene', 'antibacterial', 'portable'],
      rating: { average: 4.4, count: 12 }
    },
    {
      name: 'Instant Noodles',
      description: 'Quick and easy instant noodles, ready in 3 minutes',
      category: 'pantry',
      subcategory: 'instant_food',
      store: storeIds[1],
      price: 1.29,
      unit: 'pack',
      quantity: 80,
      images: ['/images/noodles.jpg'],
      brand: 'QuickMeal',
      tags: ['instant', 'quick', 'filling'],
      rating: { average: 4.0, count: 30 }
    },
    {
      name: 'Orange Juice',
      description: '100% pure orange juice, no added sugar',
      category: 'beverages',
      subcategory: 'juices',
      store: storeIds[1],
      price: 3.29,
      unit: 'liter',
      quantity: 35,
      images: ['/images/orange-juice.jpg'],
      brand: 'Pure Citrus',
      isVegetarian: true,
      isVegan: true,
      tags: ['100% pure', 'vitamin C', 'no sugar added'],
      rating: { average: 4.5, count: 20 }
    }
  ];
  
  return [...freshmartProducts, ...quickstopProducts];
};

const seedDatabase = async () => {
  try {
    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await User.deleteMany({});
    await Store.deleteMany({});
    await Product.deleteMany({});
    
    // Create users
    console.log('👥 Creating users...');
    const createdUsers = [];
    for (const userData of sampleUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`  ✓ Created ${user.role}: ${user.name}`);
    }
    
    // Create stores
    console.log('🏪 Creating stores...');
    const createdStores = [];
    for (const storeData of sampleStores) {
      const store = new Store(storeData);
      await store.save();
      createdStores.push(store);
      console.log(`  ✓ Created store: ${store.name}`);
    }
    
    // Create products
    console.log('📦 Creating products...');
    const storeIds = createdStores.map(store => store._id);
    const productsData = generateProducts(storeIds);
    
    for (const productData of productsData) {
      const product = new Product(productData);
      await product.save();
      console.log(`  ✓ Created product: ${product.name}`);
    }
    
    console.log('\n🎉 Database seeded successfully!');
    console.log('📊 Summary:');
    console.log(`  - Users: ${createdUsers.length}`);
    console.log(`  - Stores: ${createdStores.length}`);
    console.log(`  - Products: ${productsData.length}`);
    
    console.log('\n🔐 Login Credentials:');
    console.log('Admin: admin@demo.com / Admin@123');
    console.log('Store: store@demo.com / Store@123');
    console.log('Driver: driver@demo.com / Driver@123');
    console.log('Customer: customer@demo.com / Customer@123');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    mongoose.connection.close();
    console.log('\n📴 Database connection closed');
  }
};

// Run the seed script
const main = async () => {
  console.log('🚀 Starting database seed...\n');
  await connectDB();
  await seedDatabase();
};

main();