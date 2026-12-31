'use client'
import React, { createContext, useContext, useState, useCallback, useRef } from 'react'

type ToastType = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  message: string
  type: ToastType
}

interface ConfirmOptions {
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void
  confirmDialog: (options: ConfirmOptions) => Promise<boolean>
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null)
  const resolverRef = useRef<((value: boolean) => void) | null>(null)
  const nextId = useRef(1)

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = nextId.current++
      setToasts((prev) => [...prev.slice(-3), { id, message, type }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4500)
    },
    []
  )

  const confirmDialog = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve
      setConfirmState(options)
    })
  }, [])

  const handleConfirmChoice = (accepted: boolean) => {
    setConfirmState(null)
    if (resolverRef.current) {
      resolverRef.current(accepted)
      resolverRef.current = null
    }
  }

  return (
    <ToastContext.Provider value={{ toast, confirmDialog }}>
      {children}

      {/* Toast stack */}
      <div
        className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-[100] flex flex-col gap-2 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-200 ${
              item.type === 'success'
                ? 'bg-white/95 dark:bg-[#22192c]/95 border-gold/40 text-ink dark:text-white'
                : item.type === 'error'
                  ? 'bg-red-50/95 dark:bg-red-950/90 border-red-400/40 text-red-900 dark:text-red-100'
                  : 'bg-white/95 dark:bg-[#22192c]/95 border-gold/25 text-ink dark:text-white'
            }`}
          >
            <span className="text-base leading-none mt-0.5 shrink-0">
              {item.type === 'success' ? '✦' : item.type === 'error' ? '⚠' : '🕊'}
            </span>
            <p className="text-sm leading-snug flex-1 whitespace-pre-line">{item.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="text-xs opacity-50 hover:opacity-100 px-1 leading-none"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation dialog */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-parchment dark:bg-[#21182b] border border-gold/25 p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            {confirmState.title && (
              <h3 className="font-serif text-xl font-semibold text-ink dark:text-white mb-2">
                {confirmState.title}
              </h3>
            )}
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-6">
              {confirmState.message}
            </p>
            <div className="flex gap-2.5 justify-end">
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
              >
                {confirmState.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmChoice(true)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  confirmState.danger
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'btn-gold bg-gold/10 hover:bg-gold/20 text-ink dark:text-white'
                }`}
              >
                {confirmState.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return ctx
}
