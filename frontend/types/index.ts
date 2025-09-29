export interface User {
  _id: string
  name: string
  email: string
  phone: string
  role: 'customer' | 'driver' | 'admin' | 'store'
  avatar?: string
  isActive: boolean
  isVerified: boolean
  address?: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
    coordinates: {
      lat: number
      lng: number
    }
  }
  driverInfo?: {
    vehicleType: string
    vehicleModel: string
    vehicleNumber: string
    licenseNumber: string
    isAvailable: boolean
    rating: number
    totalRides: number
    totalEarnings: number
    currentLocation?: {
      type: 'Point'
      coordinates: [number, number]
    }
  }
  preferences?: {
    language: string
    currency: string
    notifications: {
      email: boolean
      sms: boolean
      push: boolean
    }
  }
  createdAt: string
  updatedAt: string
}

export interface Store {
  _id: string
  name: string
  description: string
  email: string
  phone: string
  address: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
    coordinates: {
      lat: number
      lng: number
    }
  }
  category: string
  images: string[]
  rating: number
  totalReviews: number
  isActive: boolean
  operatingHours: Array<{
    day: string
    isOpen: boolean
    openTime?: string
    closeTime?: string
  }>
  deliveryFee: number
  minimumOrder: number
  estimatedDeliveryTime: number
  features: string[]
  owner: string
  products: string[]
  orders: string[]
  createdAt: string
  updatedAt: string
}

export interface Product {
  _id: string
  name: string
  description: string
  price: number
  originalPrice?: number
  category: string
  subcategory?: string
  images: string[]
  store: Store | string
  inStock: boolean
  stockQuantity: number
  unit: string
  weight?: number
  dimensions?: {
    length: number
    width: number
    height: number
  }
  nutritionInfo?: {
    calories: number
    protein: number
    carbs: number
    fat: number
    fiber: number
    sugar: number
  }
  ingredients?: string[]
  allergens?: string[]
  brand?: string
  isFeatured: boolean
  rating: number
  totalReviews: number
  discountPercentage?: number
  isOnSale: boolean
  tags: string[]
  barcode?: string
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  _id?: string
  product: Product | string
  quantity: number
  price: number
  total: number
  specialInstructions?: string
}

export interface Order {
  _id: string
  orderNumber: string
  customer: User | string
  store: Store | string
  driver?: User | string
  items: OrderItem[]
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'cancelled'
  paymentMethod: 'cash' | 'card' | 'wallet' | 'upi'
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded'
  subtotal: number
  deliveryFee: number
  tax: number
  discount: number
  total: number
  deliveryAddress: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
    coordinates: {
      lat: number
      lng: number
    }
    instructions?: string
    contactPhone?: string
  }
  specialInstructions?: string
  estimatedDeliveryTime: string
  actualDeliveryTime?: string
  timeline: Array<{
    status: string
    timestamp: string
    message: string
    location?: {
      lat: number
      lng: number
    }
  }>
  rating?: {
    food: number
    delivery: number
    overall: number
    comment?: string
  }
  cancelReason?: string
  refundAmount?: number
  deliveryPartnerLocation?: {
    lat: number
    lng: number
    timestamp: string
  }
  createdAt: string
  updatedAt: string
}

export interface Notification {
  _id: string
  user: string
  title: string
  message: string
  type: 'order' | 'delivery' | 'payment' | 'promotion' | 'system'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  isRead: boolean
  data?: any
  expiresAt?: string
  createdAt: string
  updatedAt: string
}

export interface CartItem {
  product: Product
  quantity: number
  specialInstructions?: string
}

export interface Cart {
  items: CartItem[]
  store?: Store
  subtotal: number
  deliveryFee: number
  tax: number
  total: number
}

export interface DeliveryEstimate {
  estimatedTime: number // in minutes
  distance: number // in kilometers
  deliveryFee: number
}

export interface DriverStats {
  totalRides: number
  totalEarnings: number
  rating: number
  completionRate: number
  todayEarnings: number
  thisWeekEarnings: number
  thisMonthEarnings: number
  onlineTime: number
  activeOrdersCount: number
}

export interface AdminStats {
  totalUsers: number
  totalDrivers: number
  totalStores: number
  totalOrders: number
  totalRevenue: number
  activeOrders: number
  pendingOrders: number
  completedOrders: number
  cancelledOrders: number
  newUsersToday: number
  ordersToday: number
  revenueToday: number
}

export interface LocationCoords {
  lat: number
  lng: number
}

export interface FilterOptions {
  category?: string
  priceRange?: {
    min: number
    max: number
  }
  rating?: number
  sortBy?: 'price' | 'rating' | 'distance' | 'popularity'
  inStock?: boolean
  featured?: boolean
}

export interface PaginationInfo {
  currentPage: number
  totalPages: number
  totalItems: number
  itemsPerPage: number
  hasNext: boolean
  hasPrev: boolean
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
  pagination?: PaginationInfo
}

export interface ApiError {
  success: false
  message: string
  error?: string
  details?: any
}

export interface AuthResponse {
  success: boolean
  token?: string
  user?: User
  message: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  name: string
  email: string
  password: string
  phone: string
  role?: 'customer' | 'driver' | 'store'
  address?: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
    coordinates: {
      lat: number
      lng: number
    }
  }
  driverInfo?: {
    vehicleType: string
    vehicleModel: string
    vehicleNumber: string
    licenseNumber: string
  }
  storeInfo?: {
    storeName: string
    storeDescription: string
    category: string
    businessLicense: string
  }
}

export interface SearchFilters {
  query?: string
  category?: string
  priceMin?: number
  priceMax?: number
  rating?: number
  sortBy?: 'relevance' | 'price_low' | 'price_high' | 'rating' | 'popular'
  inStock?: boolean
  featured?: boolean
  storeId?: string
}

export interface OrderFilters {
  status?: Order['status']
  dateFrom?: string
  dateTo?: string
  storeId?: string
  customerId?: string
  driverId?: string
}

export interface NotificationFilters {
  type?: Notification['type']
  priority?: Notification['priority']
  isRead?: boolean
  dateFrom?: string
  dateTo?: string
}

export interface SocketEvents {
  // Order events
  orderCreated: (order: Order) => void
  orderUpdated: (order: Order) => void
  orderStatusChanged: (data: { orderId: string; status: Order['status']; message?: string }) => void
  orderAssigned: (data: { orderId: string; driverId: string }) => void
  orderCancelled: (data: { orderId: string; reason: string }) => void
  
  // Driver events
  driverLocationUpdated: (data: { driverId: string; location: LocationCoords }) => void
  driverAvailabilityChanged: (data: { driverId: string; isAvailable: boolean }) => void
  
  // Notification events
  notificationReceived: (notification: Notification) => void
  
  // System events
  connect: () => void
  disconnect: () => void
  error: (error: any) => void
}