# Graph Report - Bakery Store  (2026-12-05)

## Corpus Check
- 162 files · ~91,023 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 966 nodes · 3534 edges · 48 communities (28 shown, 20 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 110 edges (avg confidence: 0.84)
- Token cost: 222,347 input · 0 output

## Community Hubs (Navigation)
- Storefront & Admin UI Core
- Backend App, Seeding & Tests
- Store Layout, Cart & Checkout
- Frontend Build & Dependencies
- Order Model & Validation Schemas
- Uploads, Content & Public Routes
- Catalog Models & Routes
- Docs, SEO & Hairline Bench
- Online Payments Service
- Admin Reports (PDF/XLSX/CSV)
- Homepage Sections & Motion
- Hairline Animation Kernel
- Order Pricing & Coupons
- JWT Auth Middleware
- Env Config, Email & Rate Limits
- Auth Pages & Order Flow
- Backend CI Workflow
- Frontend CI Workflow
- Backend Core Dependencies
- App Shell & Error Boundary
- Backend Package Metadata
- Saved Payment Cards
- Demo Mode & Test Tooling
- Backend npm Scripts
- Hairline Rack Figure (source)
- Hairline Rack Figure (public copy)
- Legal Pages
- Bread & Baker Imagery
- Vercel Hosting Config
- Cloudinary Dependency
- Compression Dependency
- CORS Dependency
- Dotenv Dependency
- Express Dependency
- JSON Web Token Dependency
- Morgan Logging Dependency
- Multer Upload Dependency
- Nodemailer Dependency
- Bakery Counter Photos
- Drink Photos
- Uzbek Pastry Photos
- Loaf Photos
- Berry Cake Photo
- Croissant Photo
- Cupcake Photo
- Jam Pie Photo
- Hero Display Case Photo

## God Nodes (most connected - your core abstractions)
1. `api()` - 102 edges
2. `Button` - 92 edges
3. `useDocumentTitle()` - 80 edges
4. `cn()` - 76 edges
5. `useAuth()` - 65 edges
6. `useToast()` - 62 edges
7. `react` - 53 edges
8. `lucide-react` - 46 edges
9. `router` - 45 edges
10. `@tanstack/react-query` - 44 edges

## Surprising Connections (you probably didn't know these)
- `reducedMotion / setReducedMotion` --semantically_similar_to--> `8B template motion gate (data-8b-live)`  [INFERRED] [semantically similar]
  hairline/hairline-rack.html → index.html
- `paymeOrder()` --indirect_call--> `api()`  [INFERRED]
  bakery-backend/tests/payments.test.js → src/lib/api.js
- `Rack figure: five scored loaves cooling on a wire rack` --conceptually_related_to--> `Farine & Co. Bakery Store`  [INFERRED]
  hairline/hairline-rack.html → README.md
- `robots.txt: disallow /admin, /account, /checkout` --references--> `Customer accounts features`  [INFERRED]
  public/robots.txt → README.md
- `robots.txt: disallow /admin, /account, /checkout` --references--> `Admin dashboard (/admin)`  [INFERRED]
  public/robots.txt → README.md

## Import Cycles
- 2-file cycle: `bakery-backend/src/services/orders.js -> bakery-backend/src/services/payments.js -> bakery-backend/src/services/orders.js`

## Hyperedges (group relationships)
- **Rack figure mount/animate/hit-test loop** — hairline_hairline_rack_mount, hairline_hairline_rack_register, hairline_hairline_rack_pointer, hairline_hairline_rack_hit, hairline_hairline_rack_setactive, hairline_hairline_rack_tween [EXTRACTED 1.00]
- **Backend reliability & security guarantees** — readme_server_side_pricing, readme_atomic_stock_reservation, readme_order_status_flow, readme_token_revocation, readme_security_hardening [EXTRACTED 1.00]
- **Bakery product catalog photos** — public_berry_cake_berry_cake_photo, public_bread_sliced_seeded_bread_photo, public_crossaint_croissant_photo, public_cupcake_cupcake_photo [INFERRED 0.75]
- **Bread and pastry product imagery** — public_round_bread_round_bread_loaf_photo, public_sourdough_sourdough_loaf_photo, public_pie_lattice_jam_pie_photo, public_somsa_somsa_photo, public_pishiriq_pishiriq_pastry_platter_photo [INFERRED 0.75]

## Communities (48 total, 20 thin omitted)

### Community 0 - "Storefront & Admin UI Core"
Cohesion: 0.07
Nodes (149): lucide-react, react, react-router-dom, @tanstack/react-query, AdminLayout(), NAV, BulkBar(), Check() (+141 more)

### Community 1 - "Backend App, Seeding & Tests"
Cohesion: 0.05
Nodes (56): run(), main(), run(), coupons, products, start(), compression, cors (+48 more)

### Community 2 - "Store Layout, Cart & Checkout"
Cohesion: 0.07
Nodes (64): OrderForm(), CartDrawer(), Announcement(), CartButton(), Footer(), Logo(), Mark(), NAV (+56 more)

### Community 3 - "Frontend Build & Dependencies"
Cohesion: 0.05
Nodes (48): dependencies, chart.js@^4.5.1, lucide-react@^1.20.0, qrcode.react@^4.2.0, react@^19.2.6, react-chartjs-2@^5.3.1, react-dom@^19.2.6, react-router-dom@^7.18.0 (+40 more)

### Community 4 - "Order Model & Validation Schemas"
Cohesion: 0.04
Nodes (44): ONLINE_METHODS, PAYMENT_METHODS, address, adminOrderBody, adminOrderItem, adminUser, bool, bulkIds (+36 more)

### Community 5 - "Uploads, Content & Public Routes"
Cohesion: 0.07
Nodes (28): ALLOWED, multer, upload, validate(), messageSchema, mongoose, settingsSchema, staffSchema (+20 more)

### Community 6 - "Catalog Models & Routes"
Cohesion: 0.08
Nodes (32): categorySchema, mongoose, couponSchema, mongoose, mongoose, ORDER_STATUSES, orderItemSchema, orderSchema (+24 more)

### Community 7 - "Docs, SEO & Hairline Bench"
Cohesion: 0.07
Nodes (33): Noto Sans font (Regular, Bold) for PDF reports, SIL Open Font License 1.1, Hairline bench (window.hairline mount page: slider, theme, play, ?at/?play/?theme params), Cam / proj / unproj / fit (isometric camera), css / inject (hairline palette stylesheet, light/dark), hit() (nearest loaf rest centre), Hairline kernel (HL): isometric line-figure engine from @lucasmarkes/hairline, mount() (rack figure) (+25 more)

### Community 8 - "Online Payments Service"
Cohesion: 0.10
Nodes (32): router, brandOf(), chargeCard(), checkoutUrl(), clickReply(), clickSigned(), crypto, demo (+24 more)

### Community 9 - "Admin Reports (PDF/XLSX/CSV)"
Cohesion: 0.15
Nodes (30): BUILDERS, buildReport(), C, col(), createdRange(), csvCell(), customerName(), customersReport() (+22 more)

### Community 10 - "Homepage Sections & Motion"
Cohesion: 0.14
Nodes (24): HairlineRack(), loadFigure(), HowItsMade(), Pop(), CONTENT_ICONS, contentIcon(), fillText(), live() (+16 more)

### Community 11 - "Hairline Animation Kernel"
Cohesion: 0.11
Nodes (19): css(), entry(), fade(), fit(), frame(), ghost(), hull(), inject() (+11 more)

### Community 12 - "Order Pricing & Coupons"
Cohesion: 0.19
Nodes (27): ensureCategory(), consumeCoupon(), evaluateCoupon(), releaseCoupon(), adminCreateOrder(), adminDeleteOrder(), adminUpdateOrder(), applyOrderFields() (+19 more)

### Community 13 - "JWT Auth Middleware"
Cohesion: 0.16
Nodes (16): adminOnly, jwt, optionalAuth(), protect(), readToken(), requireRole(), resolveUser(), signToken() (+8 more)

### Community 14 - "Env Config, Email & Rate Limits"
Cohesion: 0.20
Nodes (16): main(), env, make(), rateLimit, esc(), layout(), mailMode(), nodemailer (+8 more)

### Community 15 - "Auth Pages & Order Flow"
Cohesion: 0.23
Nodes (12): FLOW, NEXT_STEP, safeNext(), AuthShell(), fieldErrors(), ForgotPasswordPage(), LoginPage(), PasswordInput() (+4 more)

### Community 16 - "Backend CI Workflow"
Cohesion: 0.13
Nodes (14): jobs, test, name, on, pull_request, push, branches, run (+6 more)

### Community 17 - "Frontend CI Workflow"
Cohesion: 0.13
Nodes (14): runs-on, steps, jobs, build, name, on, pull_request, push (+6 more)

### Community 18 - "Backend Core Dependencies"
Cohesion: 0.14
Nodes (14): dependencies, bcryptjs@^3.0.3, exceljs@^4.4.0, express-rate-limit@^8.5.2, helmet@^8.2.0, mongoose@^9.7.0, pdfkit@^0.21.0, zod@^3.25.76 (+6 more)

### Community 19 - "App Shell & Error Boundary"
Cohesion: 0.18
Nodes (6): ErrorBoundary, RequireAuth(), RequireStaff(), RouteError(), ToastProvider(), queryClient

### Community 20 - "Backend Package Metadata"
Cohesion: 0.18
Nodes (10): author, description, engines, node, keywords, license, main, name (+2 more)

### Community 21 - "Saved Payment Cards"
Cohesion: 0.22
Nodes (8): mongoose, paymentCardSchema, addCard(), assert, auth(), crypto, rpc(), { test, before, after, beforeEach, describe }

### Community 22 - "Demo Mode & Test Tooling"
Cohesion: 0.22
Nodes (8): devDependencies, mongodb-memory-server@^11.4.0, nodemon@^3.1.14, supertest@^7.3.2, { MongoMemoryServer }, mongodb-memory-server, nodemon, supertest

### Community 23 - "Backend npm Scripts"
Cohesion: 0.25
Nodes (8): scripts, create-admin, demo, dev, seed, start, test, test-email

### Community 24 - "Hairline Rack Figure (source)"
Cohesion: 0.32
Nodes (5): loafPaths(), LOAVES, mount(), draw(), REST

### Community 25 - "Hairline Rack Figure (public copy)"
Cohesion: 0.32
Nodes (5): loafPaths(), LOAVES, mount(), draw(), REST

### Community 26 - "Legal Pages"
Cohesion: 0.83
Nodes (3): Doc(), Privacy(), Terms()

### Community 27 - "Bread & Baker Imagery"
Cohesion: 0.67
Nodes (3): Sliced Seeded Bread Photo, Baker Employee Portrait, Wheat Stalk Favicon

## Knowledge Gaps
- **22 isolated node(s):** `npm run demo (in-memory DB with demo data)`, `Storefront features`, `Roles: admin and staff`, `SEO / Open Graph meta (Farine & Co. Artisan Bakery, Tashkent)`, `Google Fonts: Bricolage Grotesque, Host Grotesk, Playpen Sans` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 283 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `api()` connect `Storefront & Admin UI Core` to `Backend App, Seeding & Tests`, `Store Layout, Cart & Checkout`, `Homepage Sections & Motion`, `Auth Pages & Order Flow`, `Saved Payment Cards`?**
  _High betweenness centrality (0.224) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `api()` (e.g. with `admin-control.test.js` and `api.test.js`) actually correct?**
  _`api()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npm run demo (in-memory DB with demo data)`, `Storefront features`, `Roles: admin and staff` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Storefront & Admin UI Core` be split into smaller, more focused modules?**
  _Cohesion score 0.07406819984139572 - nodes in this community are weakly interconnected._
- **Why does `Staff()` connect `Storefront & Admin UI Core` to `Uploads, Content & Public Routes`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **Should `Backend App, Seeding & Tests` be split into smaller, more focused modules?**
  _Cohesion score 0.05253077975376197 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `Storefront & Admin UI Core` to `Homepage Sections & Motion`, `Store Layout, Cart & Checkout`, `App Shell & Error Boundary`, `Auth Pages & Order Flow`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._