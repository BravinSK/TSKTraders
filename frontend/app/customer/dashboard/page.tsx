'use client'

import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import { ShoppingBag, MapPin, Clock, Star, Plus, Search, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function CustomerDashboard() {
  const { user } = useAuth()

  // Redirect if not customer
  useEffect(() => {
    if (user && user.role !== 'customer') {
      window.location.href = `/${user.role}/dashboard`
    }
  }, [user])

  const featuredStores = [
    {
      id: '1',
      name: 'SuperMart Express',
      category: 'Groceries',
      rating: 4.8,
      deliveryTime: '25-30 min',
      deliveryFee: 2.99,
      image: '/api/placeholder/300/200',
    },
    {
      id: '2',
      name: 'Fresh Foods Market',
      category: 'Organic',
      rating: 4.9,
      deliveryTime: '30-35 min',
      deliveryFee: 3.99,
      image: '/api/placeholder/300/200',
    },
    {
      id: '3',
      name: 'QuickStop Convenience',
      category: 'Convenience',
      rating: 4.6,
      deliveryTime: '15-20 min',
      deliveryFee: 1.99,
      image: '/api/placeholder/300/200',
    },
  ]

  const categories = [
    { name: 'Groceries', icon: '🛒', color: 'bg-green-100' },
    { name: 'Pharmacy', icon: '💊', color: 'bg-red-100' },
    { name: 'Electronics', icon: '📱', color: 'bg-blue-100' },
    { name: 'Fashion', icon: '👕', color: 'bg-purple-100' },
    { name: 'Home & Garden', icon: '🏠', color: 'bg-yellow-100' },
    { name: 'Sports', icon: '⚽', color: 'bg-orange-100' },
  ]

  const recentOrders = [
    {
      id: '1',
      orderNumber: 'ORD-2024-001',
      store: 'SuperMart Express',
      status: 'delivered',
      total: 45.99,
      items: 8,
      date: '2024-01-20',
    },
    {
      id: '2',
      orderNumber: 'ORD-2024-002',
      store: 'Fresh Foods Market',
      status: 'out_for_delivery',
      total: 32.50,
      items: 5,
      date: '2024-01-21',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {user?.name}! 👋
              </h1>
              <p className="text-gray-600">What would you like to order today?</p>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              New Order
            </Button>
          </div>

          {/* Delivery Address */}
          <div className="flex items-center space-x-2 text-sm text-gray-600 mb-6">
            <MapPin className="w-4 h-4" />
            <span>Deliver to:</span>
            <strong className="text-gray-900">
              {user?.address?.street || 'Add delivery address'}
            </strong>
          </div>

          {/* Search Bar */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search for stores, products, or brands..."
              className="pl-10 pr-12 py-3 text-lg"
            />
            <Button
              size="sm"
              variant="ghost"
              className="absolute right-2 top-1/2 transform -translate-y-1/2"
            >
              <Filter className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Categories */}
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Shop by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`${category.color} p-4 rounded-lg text-center cursor-pointer hover:shadow-md transition-shadow`}
              >
                <div className="text-2xl mb-2">{category.icon}</div>
                <p className="text-sm font-medium text-gray-700">{category.name}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Featured Stores */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Featured Stores</h2>
            <Button variant="outline" size="sm">
              View All
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredStores.map((store, index) => (
              <motion.div
                key={store.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
                  <div className="aspect-video bg-gray-100 flex items-center justify-center">
                    <ShoppingBag className="w-12 h-12 text-gray-400" />
                  </div>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{store.name}</h3>
                        <p className="text-sm text-gray-600">{store.category}</p>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-medium">{store.rating}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>{store.deliveryTime}</span>
                      </div>
                      <span>${store.deliveryFee} delivery</span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Recent Orders */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Recent Orders</h2>
            <Button variant="outline" size="sm">
              View All
            </Button>
          </div>
          <div className="space-y-4">
            {recentOrders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                            <ShoppingBag className="w-6 h-6 text-gray-400" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{order.store}</h3>
                            <p className="text-sm text-gray-600">{order.orderNumber}</p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">${order.total}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              order.status === 'delivered'
                                ? 'bg-green-100 text-green-700'
                                : order.status === 'out_for_delivery'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-yellow-100 text-yellow-700'
                            }`}
                          >
                            {order.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}