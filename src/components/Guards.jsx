import { Component } from "react"
import { Navigate, Outlet, useLocation, useRouteError, isRouteErrorResponse, Link } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { PageLoader } from "./ui"

export function RequireAuth() {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <PageLoader />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  return <Outlet />
}

export function RequireStaff() {
  const { user, ready, isStaff } = useAuth()
  const location = useLocation()
  if (!ready) return <PageLoader />
  if (!user || !isStaff) return <Navigate to={`/admin/login?next=${encodeURIComponent(location.pathname)}`} replace />
  return <Outlet />
}

/** Route-level error UI (render errors + failed lazy chunks after a deploy) */
export function RouteError() {
  const err = useRouteError()
  const chunkFailed = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(err?.message || "")
  const notFound = isRouteErrorResponse(err) && err.status === 404
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
      <div>
        <p className="font-display text-6xl text-gold">{notFound ? "404" : "Oops"}</p>
        <h1 className="mt-4 font-display text-2xl text-cocoa">
          {notFound ? "Page not found" : chunkFailed ? "A new version is available" : "Something went wrong"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          {chunkFailed ? "We just updated the bakery. Reload to get the latest version." : "Please try again. If the problem continues, contact us."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => window.location.reload()} className="rounded-xl bg-cocoa px-5 py-2.5 text-sm font-semibold text-white">Reload</button>
          <Link to="/" reloadDocument className="rounded-xl border border-cocoa px-5 py-2.5 text-sm font-semibold text-cocoa">Go home</Link>
        </div>
      </div>
    </div>
  )
}

export class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    console.error(error, info)
  }
  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-dvh place-items-center p-6 text-center">
          <div>
            <h1 className="font-display text-2xl">Something went wrong</h1>
            <button onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-cocoa px-5 py-2.5 text-sm font-semibold text-white">Reload page</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
