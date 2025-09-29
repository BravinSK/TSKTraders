'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { CartItem, Cart, Product, Store, DeliveryEstimate } from '@/types'

interface CartContextType {
  cart: Cart
  isLoading: boolean
  addToCart: (product: Product, quantity?: number, specialInstructions?: string) => void
  removeFromCart: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  updateInstructions: (productId: string, instructions: string) => void
  clearCart: () => void
  setStore: (store: Store) => void
  getItemCount: () => number
  getDeliveryEstimate: (address: any) => Promise<DeliveryEstimate | null>
  canAddProduct: (product: Product) => boolean
}

const CartContext = createContext<CartContextType | null>(null)

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

interface CartProviderProps {
  children: React.ReactNode
}

export const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const [cart, setCart] = useState<Cart>({
    items: [],
    store: undefined,
    subtotal: 0,
    deliveryFee: 0,
    tax: 0,
    total: 0,
  })
  const [isLoading, setIsLoading] = useState(false)

  // Load cart from localStorage on mount
  useEffect(() => {
    loadCartFromStorage()
  }, [])

  // Save cart to localStorage whenever cart changes
  useEffect(() => {
    saveCartToStorage()
  }, [cart])

  // Recalculate totals whenever items change
  useEffect(() => {
    calculateTotals()
  }, [cart.items, cart.store])

  const loadCartFromStorage = () => {
    try {
      const savedCart = localStorage.getItem('delivery-cart')
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart)
        setCart(parsedCart)
      }
    } catch (error) {
      console.error('Failed to load cart from storage:', error)
    }
  }

  const saveCartToStorage = () => {
    try {
      localStorage.setItem('delivery-cart', JSON.stringify(cart))
    } catch (error) {
      console.error('Failed to save cart to storage:', error)
    }
  }

  const calculateTotals = () => {
    const subtotal = cart.items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0)
    const deliveryFee = cart.store?.deliveryFee || 0
    const taxRate = 0.08 // 8% tax rate
    const tax = subtotal * taxRate
    const total = subtotal + deliveryFee + tax

    setCart(prev => ({
      ...prev,
      subtotal: Math.round(subtotal * 100) / 100,
      deliveryFee: Math.round(deliveryFee * 100) / 100,
      tax: Math.round(tax * 100) / 100,
      total: Math.round(total * 100) / 100,
    }))
  }

  const canAddProduct = (product: Product): boolean => {
    // Check if product is from same store
    if (cart.store && cart.store._id !== product.store) {
      return false
    }

    // Check if product is in stock
    if (!product.inStock || product.stockQuantity <= 0) {
      return false
    }

    return true
  }

  const addToCart = (product: Product, quantity: number = 1, specialInstructions?: string) => {
    try {
      // Validate product can be added
      if (!canAddProduct(product)) {
        if (cart.store && cart.store._id !== product.store) {
          toast.error('You can only order from one store at a time. Clear your cart to order from a different store.')
          return
        }
        if (!product.inStock) {
          toast.error('This product is currently out of stock.')
          return
        }
        return
      }

      // Set store if not already set
      if (!cart.store && typeof product.store === 'object') {
        setCart(prev => ({ ...prev, store: product.store as Store }))
      }

      // Check if item already exists in cart
      const existingItemIndex = cart.items.findIndex(item => item.product._id === product._id)

      if (existingItemIndex >= 0) {
        // Update existing item quantity
        const existingItem = cart.items[existingItemIndex]
        const newQuantity = existingItem.quantity + quantity

        // Check stock availability
        if (newQuantity > product.stockQuantity) {
          toast.error(`Only ${product.stockQuantity} items available in stock.`)
          return
        }

        const updatedItems = [...cart.items]
        updatedItems[existingItemIndex] = {
          ...existingItem,
          quantity: newQuantity,
          specialInstructions: specialInstructions || existingItem.specialInstructions,
        }

        setCart(prev => ({ ...prev, items: updatedItems }))
        toast.success(`Updated ${product.name} quantity in cart`)
      } else {
        // Add new item to cart
        if (quantity > product.stockQuantity) {
          toast.error(`Only ${product.stockQuantity} items available in stock.`)
          return
        }

        const newItem: CartItem = {
          product,
          quantity,
          specialInstructions,
        }

        setCart(prev => ({ ...prev, items: [...prev.items, newItem] }))
        toast.success(`Added ${product.name} to cart`)
      }
    } catch (error) {
      console.error('Failed to add item to cart:', error)
      toast.error('Failed to add item to cart')
    }
  }

  const removeFromCart = (productId: string) => {
    try {
      const item = cart.items.find(item => item.product._id === productId)
      if (!item) return

      const updatedItems = cart.items.filter(item => item.product._id !== productId)
      setCart(prev => ({ ...prev, items: updatedItems }))

      // Clear store if no items left
      if (updatedItems.length === 0) {
        setCart(prev => ({ ...prev, store: undefined }))
      }

      toast.success(`Removed ${item.product.name} from cart`)
    } catch (error) {
      console.error('Failed to remove item from cart:', error)
      toast.error('Failed to remove item from cart')
    }
  }

  const updateQuantity = (productId: string, quantity: number) => {
    try {
      if (quantity <= 0) {
        removeFromCart(productId)
        return
      }

      const itemIndex = cart.items.findIndex(item => item.product._id === productId)
      if (itemIndex < 0) return

      const item = cart.items[itemIndex]

      // Check stock availability
      if (quantity > item.product.stockQuantity) {
        toast.error(`Only ${item.product.stockQuantity} items available in stock.`)
        return
      }

      const updatedItems = [...cart.items]
      updatedItems[itemIndex] = { ...item, quantity }

      setCart(prev => ({ ...prev, items: updatedItems }))
    } catch (error) {
      console.error('Failed to update quantity:', error)
      toast.error('Failed to update quantity')
    }
  }

  const updateInstructions = (productId: string, instructions: string) => {
    try {
      const itemIndex = cart.items.findIndex(item => item.product._id === productId)
      if (itemIndex < 0) return

      const updatedItems = [...cart.items]
      updatedItems[itemIndex] = {
        ...updatedItems[itemIndex],
        specialInstructions: instructions,
      }

      setCart(prev => ({ ...prev, items: updatedItems }))
      toast.success('Instructions updated')
    } catch (error) {
      console.error('Failed to update instructions:', error)
      toast.error('Failed to update instructions')
    }
  }

  const clearCart = () => {
    try {
      setCart({
        items: [],
        store: undefined,
        subtotal: 0,
        deliveryFee: 0,
        tax: 0,
        total: 0,
      })
      toast.success('Cart cleared')
    } catch (error) {
      console.error('Failed to clear cart:', error)
      toast.error('Failed to clear cart')
    }
  }

  const setStore = (store: Store) => {
    // If switching stores, clear existing items
    if (cart.store && cart.store._id !== store._id && cart.items.length > 0) {
      toast.warning('Switching stores will clear your current cart.')
      setCart({
        items: [],
        store,
        subtotal: 0,
        deliveryFee: store.deliveryFee,
        tax: 0,
        total: 0,
      })
    } else {
      setCart(prev => ({ ...prev, store, deliveryFee: store.deliveryFee }))
    }
  }

  const getItemCount = (): number => {
    return cart.items.reduce((sum, item) => sum + item.quantity, 0)
  }

  const getDeliveryEstimate = async (address: any): Promise<DeliveryEstimate | null> => {
    try {
      setIsLoading(true)
      
      if (!cart.store) {
        throw new Error('No store selected')
      }

      // Calculate distance (simplified - in real app, use Google Maps API)
      const storeCoords = cart.store.address.coordinates
      const customerCoords = address.coordinates
      
      const distance = calculateDistance(
        storeCoords.lat,
        storeCoords.lng,
        customerCoords.lat,
        customerCoords.lng
      )

      // Estimate delivery time (base time + time based on distance)
      const baseTime = cart.store.estimatedDeliveryTime || 30
      const additionalTime = Math.ceil(distance * 2) // 2 minutes per km
      const estimatedTime = baseTime + additionalTime

      const deliveryFee = cart.store.deliveryFee

      return {
        estimatedTime,
        distance: Math.round(distance * 100) / 100,
        deliveryFee,
      }
    } catch (error) {
      console.error('Failed to get delivery estimate:', error)
      return null
    } finally {
      setIsLoading(false)
    }
  }

  // Utility function to calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371 // Earth's radius in kilometers
    const dLat = deg2rad(lat2 - lat1)
    const dLng = deg2rad(lng2 - lng1)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const deg2rad = (deg: number): number => {
    return deg * (Math.PI / 180)
  }

  const value: CartContextType = {
    cart,
    isLoading,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateInstructions,
    clearCart,
    setStore,
    getItemCount,
    getDeliveryEstimate,
    canAddProduct,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export default CartProvider