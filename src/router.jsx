import { createBrowserRouter } from "react-router-dom"
import StoreLayout from "./components/layout/StoreLayout"
import { RequireAuth, RequireStaff, RouteError } from "./components/Guards"

// Each page is code-split; React Router's `lazy` loads it on navigation.
const page = (loader) => async () => ({ Component: (await loader()).default })

export const router = createBrowserRouter([
  {
    path: "/",
    element: <StoreLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, lazy: page(() => import("./pages/Home")) },
      { path: "shop", lazy: page(() => import("./pages/Shop")) },
      { path: "product/:slug", lazy: page(() => import("./pages/ProductDetail")) },
      { path: "cart", lazy: page(() => import("./pages/Cart")) },
      { path: "checkout", lazy: page(() => import("./pages/Checkout")) },
      { path: "order/:orderNumber", lazy: page(() => import("./pages/OrderSuccess")) },
      { path: "pay/:orderNumber/demo", lazy: page(() => import("./pages/DemoCheckout")) },
      { path: "pay/:orderNumber", element: <RequireAuth />, children: [{ index: true, lazy: page(() => import("./pages/Pay")) }] },
      { path: "track", lazy: page(() => import("./pages/Track")) },
      { path: "login", lazy: page(() => import("./pages/Login")) },
      { path: "register", lazy: page(() => import("./pages/Register")) },
      { path: "forgot-password", lazy: page(() => import("./pages/ForgotPassword")) },
      { path: "reset-password/:token", lazy: page(() => import("./pages/ResetPassword")) },
      { path: "about", lazy: page(() => import("./pages/About")) },
      { path: "contact", lazy: page(() => import("./pages/Contact")) },
      { path: "faq", lazy: page(() => import("./pages/Faq")) },
      { path: "privacy", lazy: async () => ({ Component: (await import("./pages/Legal")).Privacy }) },
      { path: "terms", lazy: async () => ({ Component: (await import("./pages/Legal")).Terms }) },
      {
        path: "account",
        element: <RequireAuth />,
        children: [
          {
            lazy: page(() => import("./pages/account/AccountLayout")),
            children: [
              { index: true, lazy: page(() => import("./pages/account/Profile")) },
              { path: "orders", lazy: page(() => import("./pages/account/Orders")) },
              { path: "orders/:id", lazy: page(() => import("./pages/account/OrderDetail")) },
              { path: "wishlist", lazy: page(() => import("./pages/account/Wishlist")) },
              { path: "addresses", lazy: page(() => import("./pages/account/Addresses")) },
              { path: "cards", lazy: page(() => import("./pages/account/Cards")) },
            ],
          },
        ],
      },
      { path: "*", lazy: page(() => import("./pages/NotFound")) },
    ],
  },
  // ── Admin: separate path, separate layout, separate bundle ──
  { path: "/admin/login", errorElement: <RouteError />, lazy: page(() => import("./admin/pages/AdminLogin")) },
  {
    path: "/admin",
    errorElement: <RouteError />,
    element: <RequireStaff />,
    children: [
      {
        lazy: page(() => import("./admin/AdminLayout")),
        children: [
          { index: true, lazy: page(() => import("./admin/pages/Dashboard")) },
          { path: "orders", lazy: page(() => import("./admin/pages/Orders")) },
          { path: "orders/new", lazy: page(() => import("./admin/pages/OrderForm")) },
          { path: "orders/:id", lazy: page(() => import("./admin/pages/OrderDetail")) },
          { path: "orders/:id/edit", lazy: page(() => import("./admin/pages/OrderForm")) },
          { path: "reports", lazy: page(() => import("./admin/pages/Reports")) },
          { path: "content", lazy: page(() => import("./admin/pages/Content")) },
          { path: "products", lazy: page(() => import("./admin/pages/Products")) },
          { path: "products/new", lazy: page(() => import("./admin/pages/ProductForm")) },
          { path: "products/:id", lazy: page(() => import("./admin/pages/ProductForm")) },
          { path: "categories", lazy: page(() => import("./admin/pages/Categories")) },
          { path: "coupons", lazy: page(() => import("./admin/pages/Coupons")) },
          { path: "customers", lazy: page(() => import("./admin/pages/Customers")) },
          { path: "customers/:id", lazy: page(() => import("./admin/pages/CustomerDetail")) },
          { path: "reviews", lazy: page(() => import("./admin/pages/Reviews")) },
          { path: "staff", lazy: page(() => import("./admin/pages/Staff")) },
          { path: "messages", lazy: page(() => import("./admin/pages/Messages")) },
          { path: "settings", lazy: page(() => import("./admin/pages/Settings")) },
          { path: "*", lazy: page(() => import("./pages/NotFound")) },
        ],
      },
    ],
  },
])
