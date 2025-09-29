declare module 'sonner' {
  export interface ToasterProps {
    position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
    hotkey?: string[]
    richColors?: boolean
    expand?: boolean
    duration?: number
    gap?: number
    visibleToasts?: number
    closeButton?: boolean
    toastOptions?: {
      className?: string
      style?: React.CSSProperties
      duration?: number
    }
    className?: string
    style?: React.CSSProperties
    offset?: string | number
    dir?: 'rtl' | 'ltr' | 'auto'
    theme?: 'light' | 'dark' | 'system'
    children?: React.ReactNode
  }
  
  export interface ToastOptions {
    id?: string | number
    duration?: number
    position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
    className?: string
    style?: React.CSSProperties
    description?: string | React.ReactNode
    action?: {
      label: string
      onClick: () => void
    }
    cancel?: {
      label: string
      onClick?: () => void
    }
    onDismiss?: (toast: any) => void
    onAutoClose?: (toast: any) => void
  }

  export function toast(message: string | React.ReactNode, options?: ToastOptions): string | number
  export namespace toast {
    function success(message: string | React.ReactNode, options?: ToastOptions): string | number
    function error(message: string | React.ReactNode, options?: ToastOptions): string | number
    function info(message: string | React.ReactNode, options?: ToastOptions): string | number
    function warning(message: string | React.ReactNode, options?: ToastOptions): string | number
    function loading(message: string | React.ReactNode, options?: ToastOptions): string | number
    function dismiss(id?: string | number): void
    function promise<T>(
      promise: Promise<T>,
      options: {
        loading: string | React.ReactNode
        success: string | React.ReactNode | ((data: T) => string | React.ReactNode)
        error: string | React.ReactNode | ((error: any) => string | React.ReactNode)
      } & ToastOptions
    ): Promise<T>
  }
  
  export function Toaster(props: ToasterProps): JSX.Element
}

declare module 'lucide-react' {
  import { LucideIcon } from 'lucide-react'
  
  export interface LucideProps extends Partial<Omit<React.SVGProps<SVGSVGElement>, "ref">> {
    size?: string | number
    absoluteStrokeWidth?: boolean
  }
  
  export type Icon = LucideIcon
  
  // Export all the icons that are used in the project
  export const ArrowRight: LucideIcon
  export const Eye: LucideIcon
  export const EyeOff: LucideIcon
  export const Mail: LucideIcon
  export const Lock: LucideIcon
  export const User: LucideIcon
  export const Phone: LucideIcon
  export const MapPin: LucideIcon
  export const Truck: LucideIcon
  export const UserCheck: LucideIcon
  export const Store: LucideIcon
  export const ShoppingBag: LucideIcon
  export const Clock: LucideIcon
  export const Star: LucideIcon
  export const Plus: LucideIcon
  export const Search: LucideIcon
  export const Filter: LucideIcon
  export const Shield: LucideIcon
  export const CheckCircle: LucideIcon
  export const X: LucideIcon
  export const Users: LucideIcon
  export const TrendingUp: LucideIcon
  export const XCircle: LucideIcon
  export const AlertTriangle: LucideIcon
  export const Package: LucideIcon
  export const DollarSign: LucideIcon
  export const Edit: LucideIcon
  export const Trash2: LucideIcon
  export const Power: LucideIcon
  export const PowerOff: LucideIcon
  export const Navigation: LucideIcon
}

declare module '@radix-ui/react-slot' {
  import * as React from 'react'
  
  export interface SlotProps extends React.HTMLAttributes<HTMLElement> {
    children?: React.ReactNode
  }
  
  export const Slot: React.ForwardRefExoticComponent<
    SlotProps & React.RefAttributes<HTMLElement>
  >
  
  export const Slottable: React.FC<{ children: React.ReactNode }>
  
  export interface SlotCloneProps {
    children: React.ReactNode
  }
  
  export const SlotClone: React.FC<SlotCloneProps>
  
  export function mergeProps(
    slotProps: Record<string, any>,
    childProps: Record<string, any>
  ): Record<string, any>
}

declare module 'tailwindcss-animate' {
  const plugin: any
  export default plugin
}