import { X } from 'lucide-react'
import { motion } from 'framer-motion'
import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

export interface ModalLayoutProps {
  index: number
  depth: number
  children: React.ReactNode
  onClose?: () => void
  closeOnOverlay?: boolean
  isTop: boolean
  size?: 'default' | 'wide' | 'xl'
}

export function ModalLayout({
  index,
  depth,
  children,
  onClose,
  closeOnOverlay = true,
  isTop,
  size = 'default',
}: ModalLayoutProps) {
  const handleOverlayClick = React.useCallback(() => {
    if (isTop && closeOnOverlay) {
      onClose?.()
    }
  }, [isTop, closeOnOverlay, onClose])

  const zIndex = 50 + index

  const sizeClass =
  size === 'wide'
    ? 'w-full sm:max-w-[70vw]'
    : size === 'xl'
      ? 'w-full sm:max-w-[90vw]'
      : 'max-w-lg'
  return (
    <>
      <motion.div
        className="fixed inset-0 bg-black backdrop-blur-sm"
        onClick={handleOverlayClick}
        initial={{ opacity: 0 }}
        animate={{ opacity: Math.max(0.2, 0.5 - depth * 0.1) }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        style={{
          zIndex,
          pointerEvents: isTop ? 'auto' : 'none',
        }}
      />
      <DialogPrimitive.Content asChild>
        <motion.div
          className={cn(
            'relative fixed left-1/2 top-1/2 w-full -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-4 shadow-xl focus:outline-none flex flex-col max-h-[90vh] overflow-y-auto',
            sizeClass,
            isTop ? 'pointer-events-auto' : 'pointer-events-none',
          )}
          initial={{ opacity: 0, scale: 0.95, y: 8 }}
          animate={{
            x: -depth * 24,
            scale: 1 - depth * 0.05,
            opacity: 1 - depth * 0.15,
            y: 0,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          exit={{ x: 20, opacity: 0, scale: 0.95 }}
          style={{ zIndex, pointerEvents: isTop ? 'auto' : 'none' }}
        >
          {isTop && (
            <DialogPrimitive.Close
              className="absolute right-4 top-4 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Закрыть"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">{children}</div>
        </motion.div>
      </DialogPrimitive.Content>
    </>
  )
}
