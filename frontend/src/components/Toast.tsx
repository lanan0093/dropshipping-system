import { useEffect } from 'react'
import { useToastStore, type ToastType } from '@/store/toastStore'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

const toastIcons: Record<ToastType, typeof CheckCircle> = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

const toastStyles: Record<ToastType, string> = {
  success: 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#22C55E]',
  error: 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]',
  warning: 'bg-[#FF6B35]/10 border-[#FF6B35]/30 text-[#FF6B35]',
  info: 'bg-[#3B82F6]/10 border-[#3B82F6]/30 text-[#3B82F6]',
}

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore()

  return (
    <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 w-full max-w-sm">
      {toasts.map((toast) => {
        const Icon = toastIcons[toast.type]
        return (
          <div
            key={toast.id}
            className={`
              relative flex items-start gap-3 p-4 rounded-lg border-2 shadow-lg
              transform transition-all duration-300 animate-slideIn
              ${toastStyles[toast.type]}
            `}
            role="alert"
          >
            <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" strokeWidth={2} />
            <div className="flex-1 min-w-0">
              <h4 className="font-mono text-sm font-semibold uppercase tracking-wider">
                {toast.title}
              </h4>
              {toast.message && (
                <p className="font-sans text-sm mt-1 opacity-90">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Progress bar */}
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-current opacity-20">
              <div
                className="h-full bg-current animate-shrink"
                style={{ animationDuration: `${toast.duration || 4000}ms` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
