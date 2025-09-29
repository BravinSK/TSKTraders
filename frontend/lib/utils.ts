import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

export function formatDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dateObj)
}

export function formatTime(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(dateObj)
}

export function formatDistance(meters: number): string {
  const km = meters / 1000
  if (km < 1) {
    return `${Math.round(meters)}m`
  }
  return `${km.toFixed(1)}km`
}

export function calculateDeliveryTime(distance: number): string {
  // Estimate delivery time based on distance
  // Assuming average speed of 30 km/h
  const hours = distance / 30
  const minutes = Math.round(hours * 60)
  
  if (minutes < 60) {
    return `${minutes} mins`
  }
  
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => func(...args), delay)
  }
}

export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean
  return function(...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(null, args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

export function generateOrderNumber(): string {
  const timestamp = Date.now()
  const random = Math.floor(Math.random() * 1000)
  return `ORD${timestamp}${random.toString().padStart(3, '0')}`
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validatePhone(phone: string): boolean {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
  return phoneRegex.test(phone.replace(/\s/g, ''))
}

export function getStatusColor(status: string): string {
  const statusColors = {
    pending: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    confirmed: 'text-blue-600 bg-blue-50 border-blue-200',
    assigned: 'text-purple-600 bg-purple-50 border-purple-200',
    preparing: 'text-orange-600 bg-orange-50 border-orange-200',
    ready_for_pickup: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    picked_up: 'text-violet-600 bg-violet-50 border-violet-200',
    out_for_delivery: 'text-pink-600 bg-pink-50 border-pink-200',
    delivered: 'text-green-600 bg-green-50 border-green-200',
    cancelled: 'text-red-600 bg-red-50 border-red-200',
    returned: 'text-gray-600 bg-gray-50 border-gray-200',
  }
  
  return statusColors[status as keyof typeof statusColors] || 'text-gray-600 bg-gray-50 border-gray-200'
}

export function getStatusDisplayName(status: string): string {
  const statusNames = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    assigned: 'Driver Assigned',
    preparing: 'Preparing',
    ready_for_pickup: 'Ready for Pickup',
    picked_up: 'Picked Up',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    returned: 'Returned',
  }
  
  return statusNames[status as keyof typeof statusNames] || status
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength).trim() + '...'
}

export function capitalizeFirstLetter(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(part => part.charAt(0))
    .join('')
    .toUpperCase()
    .substring(0, 2)
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180
  )
}

export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371 // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    REFRESH: '/api/auth/refresh',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
    VERIFY_TOKEN: '/api/auth/verify-token',
  },
  USERS: {
    PROFILE: '/api/users/profile',
    UPDATE_PROFILE: '/api/users/profile',
    CHANGE_PASSWORD: '/api/users/change-password',
    DRIVER_LOCATION: '/api/users/driver/location',
    DRIVER_AVAILABILITY: '/api/users/driver/availability',
    DRIVER_EARNINGS: '/api/users/driver/earnings',
    AVAILABLE_DRIVERS: '/api/users/drivers/available',
  },
  STORES: {
    LIST: '/api/stores',
    DETAILS: (id: string) => `/api/stores/${id}`,
    PRODUCTS: (id: string) => `/api/stores/${id}/products`,
    CATEGORIES: '/api/stores/meta/categories',
    HOURS: (id: string) => `/api/stores/${id}/hours`,
  },
  PRODUCTS: {
    LIST: '/api/products',
    DETAILS: (id: string) => `/api/products/${id}`,
    SEARCH_SUGGESTIONS: '/api/products/search/suggestions',
    CATEGORIES: '/api/products/meta/categories',
    FEATURED: '/api/products/featured/list',
  },
  ORDERS: {
    LIST: '/api/orders',
    CREATE: '/api/orders',
    DETAILS: (id: string) => `/api/orders/${id}`,
    UPDATE_STATUS: (id: string) => `/api/orders/${id}/status`,
    ASSIGN: (id: string) => `/api/orders/${id}/assign`,
    CANCEL: (id: string) => `/api/orders/${id}/cancel`,
    AVAILABLE_FOR_DRIVER: '/api/orders/available/driver',
    UPDATE_DRIVER_LOCATION: (id: string) => `/api/orders/${id}/driver-location`,
  },
  NOTIFICATIONS: {
    LIST: '/api/notifications',
    UNREAD_COUNT: '/api/notifications/unread-count',
    DETAILS: (id: string) => `/api/notifications/${id}`,
    MARK_READ: (id: string) => `/api/notifications/${id}/read`,
    MARK_ALL_READ: '/api/notifications/mark-all-read',
    TYPES: '/api/notifications/meta/types',
  },
}