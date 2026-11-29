const nodemailer = require("nodemailer")
const { env } = require("../config/env")
const { formatSom } = require("../utils/helpers")

let transporter = null
if (env.SMTP_HOST && env.SMTP_USER) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  })
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

const layout = (title, body) => `
<div style="font-family:Helvetica,Arial,sans-serif;background:#f2ede3;padding:32px">
  <div style="max-width:560px;margin:auto;background:#fffdf9;border-radius:16px;padding:32px;color:#3b2314">
    <h1 style="font-family:Georgia,serif;color:#3b2314;margin:0 0 4px">Farine &amp; Co.</h1>
    <p style="color:#c8973a;margin:0 0 24px;letter-spacing:2px;font-size:12px">ARTISAN BAKERY</p>
    <h2 style="font-size:20px">${esc(title)}</h2>
    ${body}
    <p style="color:#7a6855;font-size:12px;margin-top:32px">You received this email because of activity on your Farine &amp; Co. account.</p>
  </div>
</div>`

async function send({ to, subject, html }) {
  if (!to) return
  if (!transporter) {
    if (!env.isTest) console.log(`[email:dev] To: ${to} | ${subject}\n${html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 400)}`)
    return
  }
  try {
    await transporter.sendMail({ from: env.MAIL_FROM, to, subject, html })
  } catch (err) {
    // Email failures must never break checkout or auth flows
    console.error("[email] failed:", err.message)
  }
}

function sendPasswordReset(user, link) {
  return send({
    to: user.email,
    subject: "Reset your Farine & Co. password",
    html: layout(
      "Reset your password",
      `<p>Hi ${esc(user.firstName)},</p>
       <p>Click the button below to choose a new password. This link expires in 30 minutes.</p>
       <p><a href="${esc(link)}" style="display:inline-block;background:#3b2314;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none">Reset password</a></p>
       <p style="color:#7a6855;font-size:13px">If you didn't request this, you can safely ignore this email.</p>
       <p style="color:#7a6855;font-size:12px;word-break:break-all">${esc(link)}</p>`
    ),
  })
}

function sendOrderConfirmation(order) {
  const rows = order.items
    .map((i) => `<tr><td style="padding:6px 0">${esc(i.name)} × ${i.quantity}</td><td style="text-align:right">${formatSom(i.price * i.quantity)}</td></tr>`)
    .join("")
  return send({
    to: order.deliveryAddress?.email,
    subject: `Order ${order.orderNumber} received`,
    html: layout(
      `Thank you, ${order.deliveryAddress?.firstName || "friend"}!`,
      `<p>We've received your order <strong>${esc(order.orderNumber)}</strong>. We'll let you know as soon as it's confirmed.</p>
       <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
        <tr><td style="padding-top:12px;border-top:1px solid #eee">Delivery</td><td style="text-align:right;padding-top:12px;border-top:1px solid #eee">${formatSom(order.deliveryFee)}</td></tr>
        ${order.discount ? `<tr><td>Discount</td><td style="text-align:right">−${formatSom(order.discount)}</td></tr>` : ""}
        <tr><td><strong>Total</strong></td><td style="text-align:right"><strong>${formatSom(order.totalPrice)}</strong></td></tr>
       </table>
       <p>Delivery slot: <strong>${esc(order.deliverySlot?.date)} · ${esc(order.deliverySlot?.time)}</strong></p>
       <p><a href="${esc(env.PUBLIC_CLIENT_URL)}/track?order=${esc(order.orderNumber)}" style="color:#c8973a">Track your order</a></p>`
    ),
  })
}

const STATUS_COPY = {
  confirmed: "Your order is confirmed and scheduled for baking.",
  preparing: "Our bakers are preparing your order right now.",
  ready: "Your order is ready!",
  out_for_delivery: "Your order is on its way.",
  delivered: "Your order was delivered. Enjoy!",
  cancelled: "Your order has been cancelled.",
}

function sendOrderStatus(order) {
  const copy = STATUS_COPY[order.status]
  if (!copy) return
  return send({
    to: order.deliveryAddress?.email,
    subject: `Order ${order.orderNumber}: ${order.status.replace(/_/g, " ")}`,
    html: layout(
      copy,
      `<p>Order <strong>${esc(order.orderNumber)}</strong> — total ${formatSom(order.totalPrice)}.</p>
       <p><a href="${esc(env.PUBLIC_CLIENT_URL)}/track?order=${esc(order.orderNumber)}" style="color:#c8973a">View order status</a></p>`
    ),
  })
}

module.exports = { sendPasswordReset, sendOrderConfirmation, sendOrderStatus }
