import { useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Dialog, DialogPortal } from '@/components/ui/dialog'
import { useModalStore } from '@/store/modal'
import { getModalComponent } from '@/features/modal/registry'
import { ModalLayout } from '@/features/modal/ModalLayout'

export function ModalHost() {
  const stack = useModalStore((state) => state.stack)
  const pop = useModalStore((state) => state.pop)

  // Страховка: при пустом стеке явно сбрасываем блокировку body,
  // которую Radix может оставить из-за forceMount/AnimatePresence.
  useEffect(() => {
    if (stack.length === 0) {
      document.body.style.pointerEvents = ''
      document.body.removeAttribute('aria-hidden')
    }
  }, [stack.length])

  return (
    <Dialog
      open={stack.length > 0}
      onOpenChange={(open) => {
        if (!open && stack.length > 0) {
          pop()
        }
      }}
    >
      <DialogPortal>
        <AnimatePresence mode="sync">
          {stack.map((entry, index) => {
            const depth = stack.length - 1 - index
            const isTop = depth === 0
            const Component = getModalComponent(entry.type)
            const size =
              (entry.props?.size as 'default' | 'wide' | 'xl' | undefined) ??
              (entry.type === 'articleForm' ? 'wide' : 'default')
            return (
              <ModalLayout
                key={entry.id}
                index={index}
                depth={depth}
                isTop={isTop}
                onClose={pop}
                size={size}
              >
                <Component props={entry.props} />
              </ModalLayout>
            )
          })}
        </AnimatePresence>
      </DialogPortal>
    </Dialog>
  )
}
