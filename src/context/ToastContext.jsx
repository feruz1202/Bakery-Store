import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react"
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react"

const ToastCtx = createContext(null)

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info }
const TONES = {
  success: "border-cocoa bg-cyan text-cocoa",
  error: "border-cocoa bg-[#ffd3d6] text-[#5c0b10]",
  info: "border-cocoa bg-honey text-cocoa",
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const push = useCallback(
    (type, message, opts = {}) => {
      const id = ++idRef.current
      setToasts((t) => [...t.slice(-3), { id, type, message, action: opts.action }])
      setTimeout(() => dismiss(id), opts.duration ?? (type === "error" ? 6000 : 3500))
    },
    [dismiss]
  )

  const toast = useMemo(
    () => ({
      success: (m, o) => push("success", m, o),
      error: (m, o) => push("error", m, o),
      info: (m, o) => push("info", m, o),
    }),
    [push]
  )

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end">
        {toasts.map((t) => {
          const Icon = ICONS[t.type]
          return (
            <div key={t.id} role={t.type === "error" ? "alert" : "status"} className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[18px] border-2 px-4 py-3 font-display text-[15px] font-bold shadow-[var(--shadow-lift)] animate-fade-in ${TONES[t.type]}`}>
              <Icon className="mt-0.5 size-4 shrink-0" />
              <p className="flex-1">{t.message}</p>
              {t.action && (
                <button onClick={() => { t.action.onClick(); dismiss(t.id) }} className="shrink-0 font-semibold underline underline-offset-2">
                  {t.action.label}
                </button>
              )}
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="shrink-0 opacity-60 hover:opacity-100">
                <X className="size-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)
