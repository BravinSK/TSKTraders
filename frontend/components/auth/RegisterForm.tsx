'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, Phone, MapPin, Truck, ArrowRight, UserCheck, Store } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { RegisterData } from '@/types'

export default function RegisterForm() {
  const [formData, setFormData] = useState<RegisterData>({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'customer',
  })
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [step, setStep] = useState(1) // 1: Basic info, 2: Phone, 3: Role selection, 4: Role-specific info, 5: Summary

  const { register } = useAuth()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (error) setError('')
  }

  const handleRoleChange = (role: 'customer' | 'driver' | 'store') => {
    setFormData(prev => ({ ...prev, role }))
  }

  const handleNextStep = () => {
    // Validate current step
    if (step === 1) {
      if (!formData.name || !formData.email || !formData.password || !confirmPassword) {
        setError('Please fill in all fields')
        return
      }
      if (!isValidEmail(formData.email)) {
        setError('Please enter a valid email address')
        return
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters')
        return
      }
      if (formData.password !== confirmPassword) {
        setError('Passwords do not match')
        return
      }
    }

    if (step === 2) {
      if (!formData.phone) {
        setError('Please provide your phone number')
        return
      }
      if (!isValidPhone(formData.phone)) {
        setError('Please enter a valid phone number')
        return
      }
    }

    if (step === 3) {
      if (!formData.role) {
        setError('Please select your role')
        return
      }
    }

    if (step === 4) {
      // Validate role-specific information
      if (formData.role === 'driver') {
        if (!formData.driverInfo?.vehicleType || !formData.driverInfo?.vehicleModel || 
            !formData.driverInfo?.vehicleNumber || !formData.driverInfo?.licenseNumber) {
          setError('Please fill in all driver information')
          return
        }
      }
      if (formData.role === 'store') {
        if (!formData.storeInfo?.storeName || !formData.storeInfo?.storeDescription || 
            !formData.storeInfo?.category || !formData.storeInfo?.businessLicense) {
          setError('Please fill in all store information')
          return
        }
      }
    }

    setError('')
    setStep(step + 1)
  }

  const handlePrevStep = () => {
    setStep(step - 1)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await register(formData)
      // Navigation is handled by the AuthContext
    } catch (error: any) {
      setError(error.message || 'Registration failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const isValidPhone = (phone: string) => {
    const phoneRegex = /^[\+]?[\d\s\-\(\)]{10,}$/
    return phoneRegex.test(phone)
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-green-50 px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-full mb-4"
          >
            <UserCheck className="w-8 h-8 text-white" />
          </motion.div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Join Us Today</h1>
          <p className="text-gray-600">Create your delivery account</p>
        </div>

        <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">Sign Up</CardTitle>
            <CardDescription className="text-center">
              Step {step} of 5: {
                step === 1 ? 'Basic Information' : 
                step === 2 ? 'Contact Details' : 
                step === 3 ? 'Select Role' :
                step === 4 ? 'Additional Information' :
                'Review & Confirm'
              }
            </CardDescription>
            
            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2 mt-4">
              <div 
                className="bg-green-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(step / 5) * 100}%` }}
              />
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </motion.div>
              )}

              {/* Step 1: Basic Information */}
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Enter your full name"
                        value={formData.name}
                        onChange={handleChange}
                        className="pl-10"
                        required
                        autoComplete="name"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleChange}
                        className="pl-10"
                        required
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Create a password"
                        value={formData.password}
                        onChange={handleChange}
                        className="pl-10 pr-10"
                        required
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={togglePasswordVisibility}
                        className="absolute right-3 top-3 h-4 w-4 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pl-10 pr-10"
                        required
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={toggleConfirmPasswordVisibility}
                        className="absolute right-3 top-3 h-4 w-4 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Contact Details */}
              {step === 2 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="Enter your phone number"
                        value={formData.phone}
                        onChange={handleChange}
                        className="pl-10"
                        required
                        autoComplete="tel"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Role Selection */}
              {step === 3 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="space-y-3">
                    <Label>Select Your Role</Label>
                    <div className="grid grid-cols-3 gap-3">
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.role === 'customer'
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => handleRoleChange('customer')}
                      >
                        <div className="text-center">
                          <UserCheck className="w-6 h-6 mx-auto mb-2 text-green-600" />
                          <h3 className="font-semibold text-xs">Customer</h3>
                          <p className="text-xs text-gray-600">Order & track</p>
                        </div>
                      </motion.div>

                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.role === 'driver'
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => handleRoleChange('driver')}
                      >
                        <div className="text-center">
                          <Truck className="w-6 h-6 mx-auto mb-2 text-green-600" />
                          <h3 className="font-semibold text-xs">Driver</h3>
                          <p className="text-xs text-gray-600">Deliver & earn</p>
                        </div>
                      </motion.div>

                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.role === 'store'
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => handleRoleChange('store')}
                      >
                        <div className="text-center">
                          <Store className="w-6 h-6 mx-auto mb-2 text-green-600" />
                          <h3 className="font-semibold text-xs">Store</h3>
                          <p className="text-xs text-gray-600">Manage shop</p>
                        </div>
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Additional Information */}
              {step === 4 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  {formData.role === 'customer' && (
                    <div className="text-center text-gray-600">
                      <p>No additional information needed for customers.</p>
                      <p>Click Next to continue.</p>
                    </div>
                  )}

                  {formData.role === 'driver' && (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900">Driver Information</h3>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="vehicleType">Vehicle Type</Label>
                          <Input
                            id="vehicleType"
                            name="vehicleType"
                            type="text"
                            placeholder="e.g., Motorcycle, Car"
                            value={formData.driverInfo?.vehicleType || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              driverInfo: { ...prev.driverInfo, vehicleType: e.target.value } as any
                            }))}
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="vehicleModel">Vehicle Model</Label>
                          <Input
                            id="vehicleModel"
                            name="vehicleModel"
                            type="text"
                            placeholder="e.g., Honda CBR, Toyota Camry"
                            value={formData.driverInfo?.vehicleModel || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              driverInfo: { ...prev.driverInfo, vehicleModel: e.target.value } as any
                            }))}
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="vehicleNumber">Vehicle Number</Label>
                          <Input
                            id="vehicleNumber"
                            name="vehicleNumber"
                            type="text"
                            placeholder="e.g., AB12CD3456"
                            value={formData.driverInfo?.vehicleNumber || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              driverInfo: { ...prev.driverInfo, vehicleNumber: e.target.value } as any
                            }))}
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="licenseNumber">License Number</Label>
                          <Input
                            id="licenseNumber"
                            name="licenseNumber"
                            type="text"
                            placeholder="e.g., DL123456789"
                            value={formData.driverInfo?.licenseNumber || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              driverInfo: { ...prev.driverInfo, licenseNumber: e.target.value } as any
                            }))}
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {formData.role === 'store' && (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900">Store Information</h3>
                      
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="storeName">Store Name</Label>
                          <Input
                            id="storeName"
                            name="storeName"
                            type="text"
                            placeholder="Enter your store name"
                            value={formData.storeInfo?.storeName || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              storeInfo: { ...prev.storeInfo, storeName: e.target.value } as any
                            }))}
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="storeDescription">Store Description</Label>
                          <Input
                            id="storeDescription"
                            name="storeDescription"
                            type="text"
                            placeholder="Brief description of your store"
                            value={formData.storeInfo?.storeDescription || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              storeInfo: { ...prev.storeInfo, storeDescription: e.target.value } as any
                            }))}
                            required
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="category">Category</Label>
                            <Input
                              id="category"
                              name="category"
                              type="text"
                              placeholder="e.g., Restaurant, Grocery"
                              value={formData.storeInfo?.category || ''}
                              onChange={(e) => setFormData(prev => ({
                                ...prev,
                                storeInfo: { ...prev.storeInfo, category: e.target.value } as any
                              }))}
                              required
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="businessLicense">Business License</Label>
                            <Input
                              id="businessLicense"
                              name="businessLicense"
                              type="text"
                              placeholder="Business license number"
                              value={formData.storeInfo?.businessLicense || ''}
                              onChange={(e) => setFormData(prev => ({
                                ...prev,
                                storeInfo: { ...prev.storeInfo, businessLicense: e.target.value } as any
                              }))}
                              required
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Step 5: Summary */}
              {step === 5 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <h3 className="font-semibold text-gray-900">Account Summary</h3>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p><strong>Name:</strong> {formData.name}</p>
                      <p><strong>Email:</strong> {formData.email}</p>
                      <p><strong>Phone:</strong> {formData.phone}</p>
                      <p><strong>Role:</strong> {formData.role ? formData.role.charAt(0).toUpperCase() + formData.role.slice(1) : 'Not selected'}</p>
                      
                      {formData.role === 'driver' && formData.driverInfo && (
                        <div className="mt-2 p-2 bg-blue-50 rounded">
                          <p><strong>Vehicle:</strong> {formData.driverInfo.vehicleType} - {formData.driverInfo.vehicleModel}</p>
                          <p><strong>Vehicle Number:</strong> {formData.driverInfo.vehicleNumber}</p>
                          <p><strong>License:</strong> {formData.driverInfo.licenseNumber}</p>
                        </div>
                      )}

                      {formData.role === 'store' && formData.storeInfo && (
                        <div className="mt-2 p-2 bg-orange-50 rounded">
                          <p><strong>Store:</strong> {formData.storeInfo.storeName}</p>
                          <p><strong>Category:</strong> {formData.storeInfo.category}</p>
                          <p><strong>License:</strong> {formData.storeInfo.businessLicense}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start space-x-2">
                    <input
                      id="terms"
                      type="checkbox"
                      required
                      className="mt-1 rounded border-gray-300 text-green-600 focus:ring-green-500"
                    />
                    <Label htmlFor="terms" className="text-sm text-gray-600">
                      I agree to the{' '}
                      <Link href="/terms" className="text-green-600 hover:underline">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link href="/privacy" className="text-green-600 hover:underline">
                        Privacy Policy
                      </Link>
                    </Label>
                  </div>
                </motion.div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col space-y-4">
              <div className="flex space-x-3 w-full">
                {step > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePrevStep}
                    className="flex-1"
                  >
                    Previous
                  </Button>
                )}
                
                {step < 5 ? (
                  <Button
                    type="button"
                    onClick={handleNextStep}
                    className="flex-1"
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Creating Account...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <span>Create Account</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    )}
                  </Button>
                )}
              </div>

              <div className="text-center text-sm text-gray-600">
                Already have an account?{' '}
                <Link
                  href="/auth/login"
                  className="text-green-600 hover:text-green-500 hover:underline font-medium"
                >
                  Sign in
                </Link>
              </div>
            </CardFooter>
          </form>
        </Card>
      </motion.div>
    </div>
  )
}