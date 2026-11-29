import { useDocumentTitle } from "../hooks/queries"
import { Button } from "../components/ui"

export default function NotFound() {
  useDocumentTitle("Page not found")
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-14 text-center">
      <div>
        <p className="font-display text-8xl text-gold">404</p>
        <h1 className="h-display mt-4 text-3xl">This page went stale</h1>
        <p className="mt-2 text-muted">We couldn't find what you were looking for.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button to="/">Back home</Button>
          <Button variant="outline" to="/shop">Browse the shop</Button>
        </div>
      </div>
    </div>
  )
}
