import { useQuery } from "@tanstack/react-query"
import { Heart } from "lucide-react"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useDocumentTitle } from "../../hooks/queries"
import ProductCard, { ProductCardSkeleton } from "../../components/ProductCard"
import { Button, EmptyState, ErrorState } from "../../components/ui"

export default function Wishlist() {
  useDocumentTitle("Wishlist")
  const { user } = useAuth()
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["me", "wishlist", user?.wishlist?.length],
    queryFn: () => api("/auth/me/wishlist"),
  })
  if (isError) return <ErrorState error={error} onRetry={refetch} />
  if (isLoading) return <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{[1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)}</div>
  // Hide items the user just un-hearted without waiting for a refetch
  const items = data.items.filter((p) => user.wishlist?.map(String).includes(p._id))
  if (!items.length) {
    return <EmptyState icon={Heart} title="Your wishlist is empty" action={<Button to="/shop">Discover our bakes</Button>}>Tap the heart on any product to save it here.</EmptyState>
  }
  return <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
}
