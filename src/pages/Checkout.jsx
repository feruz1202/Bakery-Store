import { useEffect, useMemo, useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Bike, Store, Banknote, CreditCard, Lock, MapPin, AlertTriangle, QrCode, Smartphone, Wallet } from "lucide-react"
import { api } from "../lib/api"
import { useAuth } from "../context/AuthContext"
import { useCart } from "../context/CartContext"
import { useToast } from "../context/ToastContext"
import { useDocumentTitle, useSettings } from "../hooks/queries"
import { useQuote } from "../hooks/useQuote"
import { cn, ONLINE_METHODS, slotDate, slotLabel, som } from "../lib/format"
import { CardPicker } from "../components/payments/CardPicker"
import { CouponBox, Totals } from "../components/OrderSummary"
import { Button, Input, PageLoader, Textarea } from "../components/ui"

const DRAFT_KEY = "fc_checkout_draft"
const DISTRICTS = ["Bektemir", "Chilonzor", "Mirobod", "Mirzo Ulugbek", "Olmazor", "Sergeli", "Shayxontohur", "Uchtepa", "Yakkasaroy", "Yashnobod", "Yunusobod", "Yangihayot"]

const slotStart = (slot) => {
  const m = /^(\d{1,2})(AM|PM)/i.exec(slot || "")
  if (!m) return null
  return (Number(m[1]) % 12) + (m[2].toUpperCase() === "PM" ? 12 : 0)
}

function Section({ n, title, children, aside }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold tracking-[-0.02em]">
          <span className="m-burst !size-11 !p-0 !text-base">{n}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Choice({ active, onClick, icon: Icon, title, sub, disabled }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-pressed={active} className={cn("flex items-center gap-3 rounded-xl border-2 p-4 text-left transition disabled:opacity-40", active ? "border-cocoa bg-cyan-pale" : "border-cocoa/20 hover:border-cocoa")}>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", active ? "bg-gold text-white" : "bg-cream")}><Icon className="size-5" /></span>
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-muted">{sub}</span></span>
    </button>
  )
}

export default function Checkout() {
  useDocumentTitle("Checkout")
  const { ready } = useAuth()
  // Wait for the session so the form can be prefilled from the profile
  return ready ? <CheckoutForm /> : <PageLoader />
}

function CheckoutForm() {
  const { user, setUser } = useAuth()
  const cart = useCart()
  const toast = useToast()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { data: s, isLoading: settingsLoading } = useSettings()

  const defaultAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0]
  const [form, setForm] = useState(() => {
    let draft = {}
    try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "{}") } catch { /* ignore */ }
    // Blank fields from a guest visit must not hide the profile after signing in
    draft = Object.fromEntries(Object.entries(draft).filter(([, v]) => v !== "" && v != null))
    return {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phone: user?.phone || defaultAddr?.phone || "",
      address: defaultAddr?.address || "",
      city: defaultAddr?.city || "Tashkent",
      district: defaultAddr?.district || "",
      notes: "",
      deliveryMethod: "delivery",
      paymentMethod: "cash",
      date: "",
      time: "",
      ...draft,
    }
  })
  const [errors, setErrors] = useState({})
  // signed-in customers: offer to keep a new address (and a first phone number) in the profile
  const [saveAddress, setSaveAddress] = useState(true)
  const same = (x, y) => String(x || "").trim().toLowerCase() === String(y || "").trim().toLowerCase()
  const addressIsNew = Boolean(user) && form.deliveryMethod !== "pickup" && form.address.trim().length >= 3 && !user.addresses?.some((a) => same(a.address, form.address) && same(a.city, form.city))
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }

  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form)) } catch { /* ignore */ }
  }, [form])

  const quote = useQuote({ deliveryMethod: form.deliveryMethod })

  // Effective date/slot: the customer's choice if still valid, else the first bookable one
  const date = s && (s.availableDates.includes(form.date) ? form.date : s.availableDates[0] || "")
  const slots = useMemo(() => {
    if (!s) return []
    return s.deliverySlots.map((t) => {
      const start = slotStart(t)
      const past = date === s.storeToday && start !== null && start <= s.storeHour
      return { value: t, disabled: past }
    })
  }, [s, date])
  const time = slots.find((x) => x.value === form.time && !x.disabled)?.value || slots.find((x) => !x.disabled)?.value || ""

  const place = useMutation({
    mutationFn: (body) => api("/orders", { method: "POST", body }),
    onSuccess: ({ order, paymentError }) => {
      try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
      cart.clear()
      qc.invalidateQueries({ queryKey: ["orders"] })
      qc.invalidateQueries({ queryKey: ["products"] })
      // the order may have saved a phone/address to the profile
      if (user) api("/auth/me").then((d) => setUser(d.user), () => {})
      if (ONLINE_METHODS.includes(order.paymentMethod) && order.paymentStatus !== "paid") {
        // Payme / Click / QR are paid on the next screen; a declined card can be retried there
        navigate(`/pay/${order.orderNumber}`, { replace: true, state: { order, error: paymentError, start: order.paymentMethod !== "card" } })
      } else {
        navigate(`/order/${order.orderNumber}`, { replace: true, state: { order } })
      }
    },
    onError: (err) => {
      toast.error(err.message)
      if (err.status === 409) qc.invalidateQueries({ queryKey: ["cart-products"] })
      if (err.details) setErrors(Object.fromEntries(err.details.map((d) => [d.field.split(".").pop(), d.message])))
    },
  })

  if (cart.lines.length === 0 && !place.isSuccess) return <Navigate to="/cart" replace />
  if (settingsLoading || !s) return <PageLoader />

  const pickup = form.deliveryMethod === "pickup"
  const pay = s.payments || {}
  const online = { payme: pay.payme, click: pay.click, qr: pay.qr, card: pay.cards }
  const anyOnline = Object.values(online).some(Boolean)
  // A draft may hold a method that's no longer offered
  const method = form.paymentMethod === "cash" || online[form.paymentMethod] || (!anyOnline && form.paymentMethod === "card_on_delivery") ? form.paymentMethod : "cash"
  const needsLogin = ONLINE_METHODS.includes(method) && !user
  const needsCard = method === "card" && user && !form.cardId
  const tomorrow = new Date(Date.parse(`${s.storeToday}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)
  const validate = () => {
    const e = {}
    if (!form.firstName.trim()) e.firstName = "Required"
    if (!form.lastName.trim()) e.lastName = "Required"
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email"
    if (!/^\+?[0-9\s\-()]{7,20}$/.test(form.phone.trim())) e.phone = "Enter a valid phone number"
    if (!pickup && form.address.trim().length < 3) e.address = "Enter your street address"
    if (!pickup && !form.city.trim()) e.city = "Required"
    if (!date) e.date = "Choose a date"
    if (!time) e.time = "Choose a time"
    if (needsCard) e.cardId = "Choose a card or add a new one"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = (e) => {
    e.preventDefault()
    if (cart.hasProblems) return toast.error("Some items in your cart changed. Please review your cart.")
    if (!validate()) return toast.error("Please check the highlighted fields")
    place.mutate({
      items: cart.orderItems,
      couponCode: quote.data?.couponError ? undefined : cart.couponCode || undefined,
      deliveryMethod: form.deliveryMethod,
      contact: { firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), phone: form.phone.trim() },
      address: pickup ? undefined : { address: form.address.trim(), city: form.city.trim(), district: form.district || undefined },
      deliverySlot: { date, time },
      paymentMethod: method,
      cardId: method === "card" ? form.cardId : undefined,
      notes: form.notes.trim() || undefined,
      saveAddress: user && (addressIsNew || !user.phone) ? saveAddress : undefined,
    })
  }

  const belowMin = s.minOrderAmount > 0 && (quote.data?.subtotal ?? 0) < s.minOrderAmount
  const blocked = !s.acceptingOrders || cart.hasProblems || belowMin || quote.isError || needsLogin

  return (
    <div className="container-page py-10">
      <h1 className="h-display text-display-s">Checkout</h1>
      {!user && (
        <p className="mt-2 text-sm text-muted">
          Have an account? <Link to="/login?next=/checkout" className="link">Log in</Link> for faster checkout and order history, or continue as a guest.
        </p>
      )}

      {!s.acceptingOrders && (
        <div className="mt-6 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertTriangle className="size-4" />We're not accepting orders right now. Please check back soon.</div>
      )}

      <form onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-6">
          <Section n={1} title="Contact details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" required autoComplete="given-name" value={form.firstName} onChange={set("firstName")} error={errors.firstName} />
              <Input label="Last name" required autoComplete="family-name" value={form.lastName} onChange={set("lastName")} error={errors.lastName} />
              <Input label="Email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} hint="We'll send your receipt here" />
              <Input label="Phone" type="tel" required autoComplete="tel" placeholder="+998 90 123 45 67" value={form.phone} onChange={set("phone")} error={errors.phone} hint="Our courier will call on arrival" />
            </div>
          </Section>

          <Section n={2} title="Delivery">
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice active={!pickup} onClick={() => set("deliveryMethod")("delivery")} icon={Bike} title="Home delivery" sub={quote.data?.subtotal >= s.freeDeliveryThreshold ? "Free for this order" : `${som(s.deliveryFee)} · free over ${som(s.freeDeliveryThreshold)}`} />
              <Choice active={pickup} disabled={!s.pickupEnabled} onClick={() => set("deliveryMethod")("pickup")} icon={Store} title="Pick up in store" sub={s.pickupEnabled ? `Free · ${s.address}` : "Currently unavailable"} />
            </div>

            {!pickup && (
              <div className="mt-6 space-y-4">
                {user?.addresses?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {user.addresses.map((a) => (
                      <button type="button" key={a._id} onClick={() => setForm((f) => ({ ...f, address: a.address, city: a.city, district: a.district || "", phone: f.phone || a.phone || "" }))} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium", form.address === a.address ? "border-cocoa bg-cyan-pale" : "border-line hover:bg-cream")}>
                        <MapPin className="size-3.5" />{a.label || "Saved"}: {a.address}
                      </button>
                    ))}
                  </div>
                )}
                <Input label="Street address" required autoComplete="street-address" placeholder="House, street, apartment" value={form.address} onChange={set("address")} error={errors.address} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="City" required autoComplete="address-level2" value={form.city} onChange={set("city")} error={errors.city} />
                  <div>
                    <label className="label" htmlFor="district">District</label>
                    <input id="district" list="districts" className="input" placeholder="e.g. Yunusobod" value={form.district} onChange={set("district")} />
                    <datalist id="districts">{DISTRICTS.map((d) => <option key={d} value={d} />)}</datalist>
                  </div>
                </div>
                {addressIsNew && (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] bg-cyan-pale px-3.5 py-3 text-[15px]">
                    <input type="checkbox" className="size-4 accent-[var(--color-magenta)]" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                    <span><span className="font-display font-bold">Save this address to my profile</span> so next time it’s filled in for you</span>
                  </label>
                )}
              </div>
            )}

            <div className="mt-6">
              <p className="label">{pickup ? "Pickup" : "Delivery"} date</p>
              <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {s.availableDates.map((d) => (
                  <button type="button" key={d} onClick={() => set("date")(d)} aria-pressed={date === d} className={cn("flex w-20 shrink-0 flex-col items-center rounded-xl border-2 py-2.5 text-sm transition", date === d ? "border-cocoa bg-cyan-pale" : "border-cocoa/20 hover:border-cocoa")}>
                    <span className="text-xs text-muted">{d === s.storeToday ? "Today" : d === tomorrow ? "Tomorrow" : slotDate(d).split(",")[0]}</span>
                    <span className="font-semibold">{slotDate(d).split(", ")[1]}</span>
                  </button>
                ))}
              </div>
              {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
            </div>
            <div className="mt-5">
              <p className="label">Time window</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {slots.map((t) => (
                  <button type="button" key={t.value} disabled={t.disabled} onClick={() => set("time")(t.value)} aria-pressed={time === t.value} className={cn("rounded-xl border-2 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-35 disabled:line-through", time === t.value ? "border-cocoa bg-cyan-pale" : "border-cocoa/20 hover:border-cocoa")}>
                    {slotLabel(t.value)}
                  </button>
                ))}
              </div>
              {slots.length > 0 && slots.every((x) => x.disabled) && <p className="mt-2 text-xs text-amber-700">No slots left for today. Please pick another date.</p>}
              {errors.time && <p className="mt-1 text-xs text-red-600">{errors.time}</p>}
            </div>
            <Textarea className="mt-5" label="Notes for the baker or courier" rows={2} maxLength={500} placeholder="Door code, allergy notes, cake message…" value={form.notes} onChange={set("notes")} />
          </Section>

          <Section n={3} title="Payment">
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice active={method === "cash"} onClick={() => set("paymentMethod")("cash")} icon={Banknote} title="Cash" sub={`Pay when you ${pickup ? "collect" : "receive"} your order`} />
              {anyOnline ? (
                <>
                  {online.card && <Choice active={method === "card"} onClick={() => set("paymentMethod")("card")} icon={CreditCard} title="Card" sub="Uzcard, Humo, Visa or Mastercard, saved to your account" />}
                  {online.payme && <Choice active={method === "payme"} onClick={() => set("paymentMethod")("payme")} icon={Wallet} title="Payme" sub="Pay in the Payme app or on its page" />}
                  {online.click && <Choice active={method === "click"} onClick={() => set("paymentMethod")("click")} icon={Smartphone} title="Click" sub="Pay in the Click app or on its page" />}
                  {online.qr && <Choice active={method === "qr"} onClick={() => set("paymentMethod")("qr")} icon={QrCode} title="QR code" sub="Scan with your phone's banking app" />}
                </>
              ) : (
                <Choice active={method === "card_on_delivery"} onClick={() => set("paymentMethod")("card_on_delivery")} icon={CreditCard} title="Card on delivery" sub="Pay by card or QR on arrival" />
              )}
            </div>

            {needsLogin && (
              <div className="mt-5 rounded-2xl border border-line bg-cream/50 p-5">
                <p className="font-medium">Sign in to pay online</p>
                <p className="mt-1 text-sm text-muted">Online payments and saved cards need an account, so your receipts and cards stay with you. Your checkout details are kept.</p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <Button to="/login?next=/checkout" size="sm">Log in</Button>
                  <Link to="/register?next=/checkout" className="link text-sm">Create an account</Link>
                </div>
              </div>
            )}

            {method === "card" && user && (
              <div className="mt-5">
                <CardPicker cfg={pay} value={form.cardId} onChange={set("cardId")} />
                {errors.cardId && <p className="mt-2 text-sm text-red-700">{errors.cardId}</p>}
              </div>
            )}

            {user && ["payme", "click", "qr"].includes(method) && (
              <p className="mt-4 text-sm text-muted">
                {method === "qr" ? "After you place the order we'll show a QR code to scan with your phone." : `After you place the order you'll go to ${method === "payme" ? "Payme" : "Click"} to pay, then come back here.`}
                {" "}Unpaid orders are released after 30 minutes.
              </p>
            )}
          </Section>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card p-6">
            <h2 className="h-display mb-5 text-xl">Your order</h2>
            {quote.isError ? (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{quote.error.message} <Link to="/cart" className="font-semibold underline">Review cart</Link></div>
            ) : (
              <Totals quote={quote.data} loading={quote.isLoading} showLines />
            )}
            <div className="mt-5"><CouponBox quoteError={quote.data?.couponError} /></div>
            {belowMin && <p className="mt-3 text-sm text-red-600">Minimum order is {som(s.minOrderAmount)}</p>}
            <Button type="submit" size="lg" className="mt-6 w-full" loading={place.isPending} disabled={blocked || quote.isLoading}>
              {ONLINE_METHODS.includes(method) && user ? (method === "card" ? "Pay" : "Place order and pay") : "Place order"} {quote.data && `· ${som(quote.data.totalPrice)}`}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted"><Lock className="size-3" />By placing your order you agree to our <Link to="/terms" className="underline">terms</Link>.</p>
          </div>
        </aside>
      </form>
    </div>
  )
}
