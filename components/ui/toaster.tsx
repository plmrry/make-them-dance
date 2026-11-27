'use client'

import { Toast } from '@base-ui/react/toast'
import { toastManager } from '#/hooks/use-toast'
import type { ReactNode } from 'react'

function Notifications() {
  const { toasts } = Toast.useToastManager<{ action?: ReactNode }>()
  return <Toast.Portal><Toast.Viewport className="fixed bottom-4 right-4 z-50 grid gap-2">{toasts.map(item => <Toast.Root key={item.id} toast={item} className="rounded-lg border bg-background p-4 shadow-lg"><Toast.Content><Toast.Title className="font-semibold" /><Toast.Description className="text-sm" />{item.data?.action}<Toast.Close aria-label="Dismiss notification">Dismiss</Toast.Close></Toast.Content></Toast.Root>)}</Toast.Viewport></Toast.Portal>
}

export function Toaster() {
  return <Toast.Provider toastManager={toastManager} limit={1}><Notifications /></Toast.Provider>
}
