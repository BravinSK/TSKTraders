'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Truck, DollarSign, MapPin, Clock, Star, Power, PowerOff, Navigation, Phone } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface Order {
  id: string
  orderNumber: string
  store: string
  customer: string
  distance: string
  estimatedTime: string
  earnings: number
  items: number
}

export default function DriverDashboard() {
  const { user, logout } = useAuth()
  const [isOnline, setIsOnline] = useState(false)
  const [stats, setStats] = useState({
    todayEarnings: 0,
    totalDeliveries: 0,
    rating: 0,
    onlineTime: 0
  })

  // Redirect if not driver
  useEffect(() => {
    if (user && user.role !== 'driver') {
      window.location.href = `/${user.role}/dashboard`
    }
  }, [user])

  const [availableOrders, setAvailableOrders] = useState<Order[]>([
    {
      id: '1',
      orderNumber: 'ORD241001001',
      store: 'FreshMart Supermarket',
      customer: 'John Doe',
      distance: '1.2 km',
      estimatedTime: '15 mins',
      earnings: 8.50,
      items: 3
    },
    {
      id: '2',
      orderNumber: 'ORD241001002', 
      store: 'QuickStop Convenience',
      customer: 'Jane Smith',
      distance: '2.1 km',
      estimatedTime: '25 mins',
      earnings: 12.75,
      items: 5
    }
  ])

  const [currentDelivery, setCurrentDelivery] = useState<Order | null>(null)

  useEffect(() => {
    // Simulate API call for driver stats
    setStats({
      todayEarnings: 125.50,
      totalDeliveries: 8,
      rating: 4.8,
      onlineTime: 6.5
    })
  }, [])

  const toggleOnlineStatus = () => {
    setIsOnline(!isOnline)
    // Emit socket event for availability change
  }

  const acceptOrder = (orderId: string) => {
    const order = availableOrders.find(o => o.id === orderId)
    if (order) {
      setCurrentDelivery(order)
      setAvailableOrders(prev => prev.filter(o => o.id !== orderId))
    }
  }

  const completeDelivery = () => {
    setCurrentDelivery(null)
    // Update stats
    setStats(prev => ({
      ...prev,
      todayEarnings: prev.todayEarnings + (currentDelivery?.earnings || 0),
      totalDeliveries: prev.totalDeliveries + 1
    }))
  }

  if (!user || user.role !== 'driver') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600 mb-4">You need delivery partner privileges to access this page.</p>
          <Button onClick={() => window.location.href = '/auth/login'}>
            Go to Login
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Driver Dashboard</h1>
              <p className="text-gray-600">Welcome back, {user.name}!</p>
            </div>
            <div className="flex items-center space-x-4">
              <Button
                onClick={toggleOnlineStatus}
                className={`flex items-center space-x-2 ${
                  isOnline 
                    ? 'bg-red-600 hover:bg-red-700' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {isOnline ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                <span>{isOnline ? 'Go Offline' : 'Go Online'}</span>
              </Button>
              <Button 
                variant="outline" 
                onClick={logout}
                className="text-red-600 border-red-600 hover:bg-red-50"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Online Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <Card className={`border-2 ${isOnline ? 'border-green-500 bg-green-50' : 'border-gray-300'}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
                <span className={`font-medium ${isOnline ? 'text-green-700' : 'text-gray-600'}`}>
                  {isOnline ? 'You are ONLINE and ready to receive orders' : 'You are OFFLINE'}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today's Earnings</CardTitle>
                <DollarSign className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${stats.todayEarnings}</div>
                <p className="text-xs text-gray-600">From {stats.totalDeliveries} deliveries</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Deliveries</CardTitle>
                <Truck className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalDeliveries}</div>
                <p className="text-xs text-gray-600">Today</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Rating</CardTitle>
                <Star className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold flex items-center">
                  {stats.rating}
                  <Star className="w-5 h-5 text-yellow-400 fill-current ml-1" />
                </div>
                <p className="text-xs text-gray-600">Average rating</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Online Time</CardTitle>
                <Clock className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.onlineTime}h</div>
                <p className="text-xs text-gray-600">Today</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Current Delivery */}
        {currentDelivery && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mb-8"
          >
            <Card className="border-orange-500 bg-orange-50">
              <CardHeader>
                <CardTitle className="text-orange-700">Current Delivery</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold">{currentDelivery.orderNumber}</h4>
                      <p className="text-sm text-gray-600">From: {currentDelivery.store}</p>
                      <p className="text-sm text-gray-600">To: {currentDelivery.customer}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">${currentDelivery.earnings}</p>
                      <p className="text-sm text-gray-600">{currentDelivery.distance}</p>
                    </div>
                  </div>
                  
                  <div className="flex space-x-3">
                    <Button className="flex-1">
                      <Navigation className="w-4 h-4 mr-2" />
                      Navigate
                    </Button>
                    <Button variant="outline" className="flex-1">
                      <Phone className="w-4 h-4 mr-2" />
                      Call Customer
                    </Button>
                    <Button 
                      onClick={completeDelivery}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      Mark Delivered
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Available Orders */}
        {isOnline && !currentDelivery && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Available Orders</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {availableOrders.map((order, index) => (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.8 + index * 0.1 }}
                      className="border rounded-lg p-4 bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <h4 className="font-semibold">{order.orderNumber}</h4>
                              <p className="text-sm text-gray-600">From: {order.store}</p>
                              <p className="text-sm text-gray-600">To: {order.customer}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">
                                <MapPin className="inline w-3 h-3 mr-1" />
                                {order.distance}
                              </p>
                              <p className="text-sm text-gray-600">
                                <Clock className="inline w-3 h-3 mr-1" />
                                {order.estimatedTime}
                              </p>
                              <p className="text-sm text-gray-600">{order.items} items</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-bold text-green-600">${order.earnings}</p>
                              <p className="text-xs text-gray-500">Estimated earnings</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="ml-4">
                          <Button 
                            onClick={() => acceptOrder(order.id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            Accept
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  
                  {availableOrders.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Truck className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No available orders at the moment</p>
                      <p className="text-sm">Stay online to receive new orders</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {!isOnline && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-center py-12"
          >
            <Card>
              <CardContent className="p-8">
                <Truck className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-xl font-semibold text-gray-600 mb-2">You're Currently Offline</h3>
                <p className="text-gray-500 mb-6">Go online to start receiving delivery orders</p>
                <Button 
                  onClick={toggleOnlineStatus}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Power className="w-4 h-4 mr-2" />
                  Go Online
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}