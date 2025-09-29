'use client'

import React from 'react'
import { AuthProvider } from './AuthContext'
import { SocketProvider } from './SocketContext'
import { CartProvider } from './CartContext'

interface ProvidersProps {
  children: React.ReactNode
}

export const Providers: React.FC<ProvidersProps> = ({ children }) => {
  return (
    <AuthProvider>
      <SocketProvider>
        <CartProvider>
          {children}
        </CartProvider>
      </SocketProvider>
    </AuthProvider>
  )
}

export default Providers