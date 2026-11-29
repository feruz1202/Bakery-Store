import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "../lib/api"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"

export const useSettings = () =>
  useQuery({ queryKey: ["settings"], queryFn: () => api("/settings"), staleTime: 60_000 })

export const useCategories = () =>
  useQuery({ queryKey: ["categories"], queryFn: () => api("/categories"), staleTime: 5 * 60_000, select: (d) => d.items })

export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

/** Wishlist lives on the user document; toggling needs a login. */
export function useWishlist() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const ids = new Set((user?.wishlist || []).map(String))

  const toggle = useMutation({
    mutationFn: (productId) => api(`/auth/me/wishlist/${productId}`, { method: "POST" }),
    onSuccess: (d) => {
      setUser((u) => ({ ...u, wishlist: d.wishlist }))
      qc.invalidateQueries({ queryKey: ["me", "wishlist"] })
      toast.success(d.added ? "Saved to your wishlist" : "Removed from wishlist")
    },
    onError: (e) => toast.error(e.message),
  })

  return {
    has: (id) => ids.has(String(id)),
    toggle: (id) => {
      if (!user) return toast.info("Log in to save favourites", { action: { label: "Log in", onClick: () => (window.location.href = "/login") } })
      toggle.mutate(id)
    },
    pending: toggle.isPending,
  }
}

export const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} · Farine & Co.` : "Farine & Co. · Artisan Bakery"
  }, [title])
}

/** All categories incl. inactive (admin) */
export const useAdminCategories = () =>
  useQuery({ queryKey: ["admin", "categories"], queryFn: () => api("/admin/categories"), select: (d) => d.items })
