'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import io, { Socket } from 'socket.io-client'
import { useAuth } from './AuthContext'
import type { SocketEvents, Order, Notification, LocationCoords } from '@/types'

interface SocketContextType {
  socket: Socket | null
  isConnected: boolean
  joinRoom: (room: string) => void
  leaveRoom: (room: string) => void
  emitOrderUpdate: (orderId: string, status: string, message?: string) => void
  emitDriverLocationUpdate: (location: LocationCoords) => void
  emitDriverAvailabilityUpdate: (isAvailable: boolean) => void
  emitOrderAssignment: (orderId: string, driverId?: string) => void
}

const SocketContext = createContext<SocketContextType | null>(null)

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}

interface SocketProviderProps {
  children: React.ReactNode
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const { user, token, isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated && token && user) {
      initializeSocket()
    } else {
      disconnectSocket()
    }

    return () => {
      disconnectSocket()
    }
  }, [isAuthenticated, token, user])

  const initializeSocket = () => {
    if (socket?.connected) return

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000'
    
    const newSocket = io(socketUrl, {
      auth: {
        token,
        userId: user?._id,
        userRole: user?.role,
      },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    })

    // Connection event handlers
    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id)
      setIsConnected(true)
      
      // Join user-specific room
      if (user?._id) {
        newSocket.emit('join', `user:${user._id}`)
      }

      // Join role-specific room
      if (user?.role) {
        newSocket.emit('join', `role:${user.role}`)
      }

      // Join driver-specific rooms if user is a driver
      if (user?.role === 'driver' && user.driverInfo?.isAvailable) {
        newSocket.emit('join', 'available_drivers')
      }
    })

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason)
      setIsConnected(false)
    })

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
      setIsConnected(false)
    })

    newSocket.on('error', (error) => {
      console.error('Socket error:', error)
      toast.error('Connection error occurred')
    })

    // Order event handlers
    newSocket.on('orderCreated', (order: Order) => {
      console.log('New order created:', order)
      
      if (user?.role === 'driver' && user.driverInfo?.isAvailable) {
        toast.info(`New order available: ${order.orderNumber}`)
      } else if (user?.role === 'admin') {
        toast.info(`New order received: ${order.orderNumber}`)
      }
    })

    newSocket.on('orderUpdated', (order: Order) => {
      console.log('Order updated:', order)
      
      if (user?._id === order.customer || user?._id === order.driver) {
        toast.info(`Order ${order.orderNumber} has been updated`)
      }
    })

    newSocket.on('orderStatusChanged', (data: { orderId: string; status: Order['status']; message?: string }) => {
      console.log('Order status changed:', data)
      
      const statusMessages: Record<string, string> = {
        pending: 'Your order is pending',
        confirmed: 'Your order has been confirmed',
        preparing: 'Your order is being prepared',
        ready: 'Your order is ready for pickup',
        picked_up: 'Your order has been picked up by the delivery partner',
        out_for_delivery: 'Your order is out for delivery',
        delivered: 'Your order has been delivered',
        cancelled: 'Your order has been cancelled'
      }
      
      const message = statusMessages[data.status] || data.message || 'Order status updated'
      toast.success(message)
    })

    newSocket.on('orderAssigned', (data: { orderId: string; driverId: string }) => {
      console.log('Order assigned:', data)
      
      if (user?._id === data.driverId) {
        toast.success('You have been assigned a new order!')
      }
    })

    newSocket.on('orderCancelled', (data: { orderId: string; reason: string }) => {
      console.log('Order cancelled:', data)
      toast.error(`Order cancelled: ${data.reason}`)
    })

    // Driver event handlers
    newSocket.on('driverLocationUpdated', (data: { driverId: string; location: LocationCoords }) => {
      console.log('Driver location updated:', data)
      // This can be used to update driver location on maps in real-time
    })

    newSocket.on('driverAvailabilityChanged', (data: { driverId: string; isAvailable: boolean }) => {
      console.log('Driver availability changed:', data)
      
      if (user?.role === 'admin') {
        const status = data.isAvailable ? 'available' : 'unavailable'
        toast.info(`Driver is now ${status}`)
      }
    })

    // Notification event handlers
    newSocket.on('notificationReceived', (notification: Notification) => {
      console.log('Notification received:', notification)
      
      // Show toast based on priority
      switch (notification.priority) {
        case 'urgent':
          toast.error(notification.message)
          break
        case 'high':
          toast.warning(notification.message)
          break
        case 'medium':
          toast.info(notification.message)
          break
        default:
          toast(notification.message)
      }
    })

    setSocket(newSocket)
  }

  const disconnectSocket = () => {
    if (socket) {
      console.log('Disconnecting socket...')
      socket.disconnect()
      setSocket(null)
      setIsConnected(false)
    }
  }

  const joinRoom = (room: string) => {
    if (socket?.connected) {
      console.log('Joining room:', room)
      socket.emit('join', room)
    }
  }

  const leaveRoom = (room: string) => {
    if (socket?.connected) {
      console.log('Leaving room:', room)
      socket.emit('leave', room)
    }
  }

  const emitOrderUpdate = (orderId: string, status: string, message?: string) => {
    if (socket?.connected) {
      socket.emit('updateOrderStatus', { orderId, status, message })
    }
  }

  const emitDriverLocationUpdate = (location: LocationCoords) => {
    if (socket?.connected && user?.role === 'driver') {
      socket.emit('updateDriverLocation', {
        driverId: user._id,
        location,
        timestamp: new Date().toISOString()
      })
    }
  }

  const emitDriverAvailabilityUpdate = (isAvailable: boolean) => {
    if (socket?.connected && user?.role === 'driver') {
      socket.emit('updateDriverAvailability', {
        driverId: user._id,
        isAvailable
      })
      
      // Join or leave available drivers room
      if (isAvailable) {
        joinRoom('available_drivers')
      } else {
        leaveRoom('available_drivers')
      }
    }
  }

  const emitOrderAssignment = (orderId: string, driverId?: string) => {
    if (socket?.connected && user?.role === 'admin') {
      socket.emit('assignOrder', { orderId, driverId })
    }
  }

  const value: SocketContextType = {
    socket,
    isConnected,
    joinRoom,
    leaveRoom,
    emitOrderUpdate,
    emitDriverLocationUpdate,
    emitDriverAvailabilityUpdate,
    emitOrderAssignment,
  }

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

export default SocketProvider