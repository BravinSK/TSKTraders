'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import apiClient from '@/lib/api'
import type { User, LoginCredentials, RegisterData, AuthResponse } from '@/types'

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
  updateProfile: (data: Partial<User>) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: React.ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  const isAuthenticated = !!user && !!token

  useEffect(() => {
    initializeAuth()
  }, [])

  const initializeAuth = async () => {
    try {
      const savedToken = apiClient.getToken()
      if (savedToken) {
        setToken(savedToken)
        await loadUserProfile()
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error)
      handleAuthError()
    } finally {
      setIsLoading(false)
    }
  }

  const loadUserProfile = async () => {
    try {
      const response = await apiClient.getProfile()
      if (response.success && response.user) {
        setUser(response.user)
      } else {
        throw new Error(response.message || 'Failed to load profile')
      }
    } catch (error) {
      console.error('Failed to load user profile:', error)
      handleAuthError()
      throw error
    }
  }

  const login = async (credentials: LoginCredentials) => {
    try {
      setIsLoading(true)
      const response = await apiClient.login(
        credentials.email,
        credentials.password
      )

      if (response.success && response.token && response.user) {
        const { token: authToken, user: userData } = response
        
        apiClient.setToken(authToken)
        setToken(authToken)
        setUser(userData)

        toast.success('Login successful!')
        
        // Redirect based on user role
        redirectAfterAuth(userData.role)
      } else {
        throw new Error(response.message || 'Login failed')
      }
    } catch (error: any) {
      console.error('Login error:', error)
      const message = error.response?.data?.message || error.message || 'Login failed'
      toast.error(message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (data: RegisterData) => {
    try {
      setIsLoading(true)
      const response = await apiClient.register(data)

      if (response.success && response.token && response.user) {
        const { token: authToken, user: userData } = response
        
        apiClient.setToken(authToken)
        setToken(authToken)
        setUser(userData)

        toast.success('Registration successful!')
        
        // Redirect based on user role
        redirectAfterAuth(userData.role)
      } else {
        throw new Error(response.message || 'Registration failed')
      }
    } catch (error: any) {
      console.error('Registration error:', error)
      const message = error.response?.data?.message || error.message || 'Registration failed'
      toast.error(message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await apiClient.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      // Clear auth state regardless of API call success
      apiClient.clearToken()
      setToken(null)
      setUser(null)
      toast.success('Logged out successfully')
      router.push('/auth/login')
    }
  }

  const refreshProfile = async () => {
    try {
      await loadUserProfile()
      toast.success('Profile refreshed')
    } catch (error) {
      toast.error('Failed to refresh profile')
      throw error
    }
  }

  const updateProfile = async (data: Partial<User>) => {
    try {
      const response = await apiClient.updateProfile(data)
      if (response.success && response.user) {
        setUser(response.user)
        toast.success('Profile updated successfully')
      } else {
        throw new Error(response.message || 'Failed to update profile')
      }
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to update profile'
      toast.error(message)
      throw error
    }
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      const response = await apiClient.changePassword(currentPassword, newPassword)
      if (response.success) {
        toast.success('Password changed successfully')
      } else {
        throw new Error(response.message || 'Failed to change password')
      }
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to change password'
      toast.error(message)
      throw error
    }
  }

  const redirectAfterAuth = (role: User['role']) => {
    switch (role) {
      case 'admin':
        router.push('/admin/dashboard')
        break
      case 'driver':
        router.push('/driver/dashboard')
        break
      case 'store':
        router.push('/store/dashboard')
        break
      case 'customer':
      default:
        router.push('/customer/dashboard')
        break
    }
  }

  const handleAuthError = () => {
    apiClient.clearToken()
    setToken(null)
    setUser(null)
  }

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshProfile,
    updateProfile,
    changePassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider