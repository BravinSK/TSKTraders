import axios, { AxiosInstance, AxiosError } from 'axios'
import { API_ENDPOINTS } from './utils'

// Demo mode for GitHub Pages
const isDemoMode = process.env.NODE_ENV === 'production' && 
                   typeof window !== 'undefined' && 
                   window.location.hostname.includes('github.io')

class ApiClient {
  private api: AxiosInstance
  private token: string | null = null

  constructor() {
    this.api = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    this.setupInterceptors()
    this.loadTokenFromStorage()
  }

  private setupInterceptors() {
    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`
        }
        return config
      },
      (error) => {
        return Promise.reject(error)
      }
    )

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          this.clearToken()
          // Redirect to login or emit event
          if (typeof window !== 'undefined') {
            window.location.href = '/auth/login'
          }
        }
        return Promise.reject(error)
      }
    )
  }

  private loadTokenFromStorage() {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token')
      if (token) {
        this.token = token
      }
    }
  }

  setToken(token: string) {
    this.token = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token)
    }
  }

  clearToken() {
    this.token = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
    }
  }

  getToken() {
    return this.token
  }

  // Auth API calls
  async login(email: string, password: string) {
    // Demo mode for GitHub Pages
    if (isDemoMode) {
      // Return mock successful login for demo credentials
      const demoUsers = {
        'admin@demo.com': { role: 'admin', name: 'Admin User', email: 'admin@demo.com' },
        'store@demo.com': { role: 'store', name: 'Store Manager', email: 'store@demo.com' },
        'driver@demo.com': { role: 'driver', name: 'Driver User', email: 'driver@demo.com' },
        'customer@demo.com': { role: 'customer', name: 'Customer User', email: 'customer@demo.com' }
      }
      
      const user = demoUsers[email as keyof typeof demoUsers]
      if (user && (password === 'Admin@123' || password === 'Store@123' || password === 'Driver@123' || password === 'Customer@123')) {
        return {
          success: true,
          message: 'Login successful (Demo Mode)',
          token: 'demo-token-' + Date.now(),
          user: { ...user, _id: 'demo-id-' + user.role }
        }
      } else {
        throw new Error('Invalid demo credentials')
      }
    }
    
    const response = await this.api.post(API_ENDPOINTS.AUTH.LOGIN, {
      email,
      password,
    })
    return response.data
  }

  async register(userData: {
    name: string
    email: string
    password: string
    phone: string
    role?: string
    address?: any
    driverInfo?: any
  }) {
    const response = await this.api.post(API_ENDPOINTS.AUTH.REGISTER, userData)
    return response.data
  }

  async logout() {
    const response = await this.api.post(API_ENDPOINTS.AUTH.LOGOUT)
    return response.data
  }

  async getProfile() {
    const response = await this.api.get(API_ENDPOINTS.AUTH.ME)
    return response.data
  }

  async refreshToken() {
    const response = await this.api.post(API_ENDPOINTS.AUTH.REFRESH)
    return response.data
  }

  async forgotPassword(email: string) {
    const response = await this.api.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
      email,
    })
    return response.data
  }

  async verifyToken(token: string) {
    const response = await this.api.post(API_ENDPOINTS.AUTH.VERIFY_TOKEN, {
      token,
    })
    return response.data
  }

  // User API calls
  async updateProfile(data: any) {
    const response = await this.api.put(API_ENDPOINTS.USERS.UPDATE_PROFILE, data)
    return response.data
  }

  async changePassword(currentPassword: string, newPassword: string) {
    const response = await this.api.put(API_ENDPOINTS.USERS.CHANGE_PASSWORD, {
      currentPassword,
      newPassword,
    })
    return response.data
  }

  async updateDriverLocation(lat: number, lng: number) {
    const response = await this.api.put(API_ENDPOINTS.USERS.DRIVER_LOCATION, {
      lat,
      lng,
    })
    return response.data
  }

  async updateDriverAvailability(isAvailable: boolean) {
    const response = await this.api.put(API_ENDPOINTS.USERS.DRIVER_AVAILABILITY, {
      isAvailable,
    })
    return response.data
  }

  async getDriverEarnings() {
    const response = await this.api.get(API_ENDPOINTS.USERS.DRIVER_EARNINGS)
    return response.data
  }

  async getAvailableDrivers(lat: number, lng: number, radius?: number) {
    const params = new URLSearchParams({
      lat: lat.toString(),
      lng: lng.toString(),
    })
    if (radius) params.append('radius', radius.toString())
    
    const response = await this.api.get(
      `${API_ENDPOINTS.USERS.AVAILABLE_DRIVERS}?${params}`
    )
    return response.data
  }

  // Store API calls
  async getStores(params?: {
    page?: number
    limit?: number
    category?: string
    search?: string
    lat?: number
    lng?: number
    radius?: number
    sortBy?: string
  }) {
    const searchParams = new URLSearchParams()
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString())
        }
      })
    }
    
    const response = await this.api.get(
      `${API_ENDPOINTS.STORES.LIST}?${searchParams}`
    )
    return response.data
  }

  async getStoreDetails(id: string) {
    const response = await this.api.get(API_ENDPOINTS.STORES.DETAILS(id))
    return response.data
  }

  async getStoreProducts(
    id: string,
    params?: {
      page?: number
      limit?: number
      category?: string
      search?: string
      sortBy?: string
      minPrice?: number
      maxPrice?: number
      inStock?: boolean
    }
  ) {
    const searchParams = new URLSearchParams()
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString())
        }
      })
    }
    
    const response = await this.api.get(
      `${API_ENDPOINTS.STORES.PRODUCTS(id)}?${searchParams}`
    )
    return response.data
  }

  async getStoreCategories() {
    const response = await this.api.get(API_ENDPOINTS.STORES.CATEGORIES)
    return response.data
  }

  async getStoreHours(id: string) {
    const response = await this.api.get(API_ENDPOINTS.STORES.HOURS(id))
    return response.data
  }

  // Product API calls
  async getProducts(params?: {
    page?: number
    limit?: number
    category?: string
    search?: string
    storeId?: string
    sortBy?: string
    minPrice?: number
    maxPrice?: number
    inStock?: boolean
    featured?: boolean
  }) {
    const searchParams = new URLSearchParams()
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString())
        }
      })
    }
    
    const response = await this.api.get(
      `${API_ENDPOINTS.PRODUCTS.LIST}?${searchParams}`
    )
    return response.data
  }

  async getProductDetails(id: string) {
    const response = await this.api.get(API_ENDPOINTS.PRODUCTS.DETAILS(id))
    return response.data
  }

  async getSearchSuggestions(query: string) {
    const response = await this.api.get(
      `${API_ENDPOINTS.PRODUCTS.SEARCH_SUGGESTIONS}?q=${encodeURIComponent(query)}`
    )
    return response.data
  }

  async getProductCategories() {
    const response = await this.api.get(API_ENDPOINTS.PRODUCTS.CATEGORIES)
    return response.data
  }

  async getFeaturedProducts(limit?: number) {
    const params = limit ? `?limit=${limit}` : ''
    const response = await this.api.get(`${API_ENDPOINTS.PRODUCTS.FEATURED}${params}`)
    return response.data
  }

  // Order API calls
  async getOrders(params?: {
    page?: number
    limit?: number
    status?: string
    dateFrom?: string
    dateTo?: string
  }) {
    const searchParams = new URLSearchParams()
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString())
        }
      })
    }
    
    const response = await this.api.get(
      `${API_ENDPOINTS.ORDERS.LIST}?${searchParams}`
    )
    return response.data
  }

  async createOrder(orderData: {
    store: string
    items: Array<{ product: string; quantity: number }>
    deliveryAddress: any
    paymentMethod?: string
    specialInstructions?: string
  }) {
    const response = await this.api.post(API_ENDPOINTS.ORDERS.CREATE, orderData)
    return response.data
  }

  async getOrderDetails(id: string) {
    const response = await this.api.get(API_ENDPOINTS.ORDERS.DETAILS(id))
    return response.data
  }

  async updateOrderStatus(id: string, status: string, message?: string) {
    const response = await this.api.put(API_ENDPOINTS.ORDERS.UPDATE_STATUS(id), {
      status,
      message,
    })
    return response.data
  }

  async assignOrderToDriver(id: string, driverId?: string) {
    const response = await this.api.put(API_ENDPOINTS.ORDERS.ASSIGN(id), {
      driverId,
    })
    return response.data
  }

  async cancelOrder(id: string, reason: string) {
    const response = await this.api.put(API_ENDPOINTS.ORDERS.CANCEL(id), {
      reason,
    })
    return response.data
  }

  async getAvailableOrdersForDriver(lat: number, lng: number, radius?: number) {
    const params = new URLSearchParams({
      lat: lat.toString(),
      lng: lng.toString(),
    })
    if (radius) params.append('radius', radius.toString())
    
    const response = await this.api.get(
      `${API_ENDPOINTS.ORDERS.AVAILABLE_FOR_DRIVER}?${params}`
    )
    return response.data
  }

  async updateDriverLocationForOrder(id: string, lat: number, lng: number) {
    const response = await this.api.put(
      API_ENDPOINTS.ORDERS.UPDATE_DRIVER_LOCATION(id),
      { lat, lng }
    )
    return response.data
  }

  // Notification API calls
  async getNotifications(params?: {
    page?: number
    limit?: number
    status?: string
    type?: string
  }) {
    const searchParams = new URLSearchParams()
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString())
        }
      })
    }
    
    const response = await this.api.get(
      `${API_ENDPOINTS.NOTIFICATIONS.LIST}?${searchParams}`
    )
    return response.data
  }

  async getUnreadNotificationsCount() {
    const response = await this.api.get(API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT)
    return response.data
  }

  async getNotificationDetails(id: string) {
    const response = await this.api.get(API_ENDPOINTS.NOTIFICATIONS.DETAILS(id))
    return response.data
  }

  async markNotificationAsRead(id: string) {
    const response = await this.api.put(API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id))
    return response.data
  }

  async markAllNotificationsAsRead() {
    const response = await this.api.put(API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ)
    return response.data
  }

  async getNotificationTypes() {
    const response = await this.api.get(API_ENDPOINTS.NOTIFICATIONS.TYPES)
    return response.data
  }

  // Generic API call method
  async request(method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, data?: any) {
    const response = await this.api.request({
      method,
      url,
      data,
    })
    return response.data
  }
}

export const apiClient = new ApiClient()
export default apiClient