import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { date } from "../../lib/format"
import { PasswordInput, StrengthMeter } from "../AuthPages"
import { Button, ConfirmDialog, Input } from "../../components/ui"

export default function Profile() {
  useDocumentTitle("My account")
  const { user, setUser, applySession, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: user.firstName, lastName: user.lastName, phone: user.phone || "" })
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" })
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false)

  const save = useMutation({
    mutationFn: () => api("/auth/me", { method: "PATCH", body: form }),
    onSuccess: (d) => { setUser(d.user); toast.success("Profile updated") },
    onError: (e) => toast.error(e.message),
  })
  const changePw = useMutation({
    mutationFn: () => api("/auth/change-password", { method: "POST", body: pw }),
    onSuccess: (d) => { applySession(d); setPw({ currentPassword: "", newPassword: "" }); toast.success("Password changed. Other devices were signed out.") },
    onError: (e) => toast.error(e.message),
  })
  const logoutAll = useMutation({
    mutationFn: () => api("/auth/logout-all", { method: "POST" }),
    onSuccess: () => { logout(); navigate("/login"); toast.success("Signed out on all devices") },
  })

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="h-display text-xl">Personal details</h2>
        <p className="mt-1 text-sm text-muted">Member since {date(user.createdAt)}</p>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="mt-6 grid gap-4 sm:grid-cols-2">
          <Input label="First name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          <Input label="Last name" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          <Input label="Email" value={user.email} disabled hint="Contact us to change your email" />
          <Input label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998 90 123 45 67" />
          <div className="sm:col-span-2"><Button type="submit" loading={save.isPending}>Save changes</Button></div>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="h-display text-xl">Change password</h2>
        <form onSubmit={(e) => { e.preventDefault(); changePw.mutate() }} className="mt-6 grid max-w-md gap-4">
          <PasswordInput label="Current password" autoComplete="current-password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <div>
            <PasswordInput label="New password" autoComplete="new-password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            <StrengthMeter password={pw.newPassword} />
          </div>
          <div><Button type="submit" loading={changePw.isPending}>Update password</Button></div>
        </form>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-semibold">Sign out everywhere</h2>
          <p className="text-sm text-muted">Lost a phone? This ends every session, including this one.</p>
        </div>
        <Button variant="danger-soft" onClick={() => setConfirmLogoutAll(true)}>Sign out all devices</Button>
      </section>
      <ConfirmDialog open={confirmLogoutAll} onClose={() => setConfirmLogoutAll(false)} onConfirm={() => logoutAll.mutate()} loading={logoutAll.isPending} title="Sign out of all devices?" confirmLabel="Sign out all" danger>
        You'll need to log in again on every device.
      </ConfirmDialog>
    </div>
  )
}
