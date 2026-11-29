import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Requests to /api and /uploads are forwarded to the Express backend, so the
// site works from a single URL (handy for tunnels like localhost.run / ngrok).
const backend = process.env.BACKEND_URL || 'http://localhost:5000'
const proxy = {
  '/api': { target: backend, xfwd: true },
  '/uploads': { target: backend, xfwd: true },
}
// Public tunnel domains allowed to reach the dev/preview server
const allowedHosts = ['.lhr.life', '.localhost.run', '.trycloudflare.com', '.ngrok-free.app', '.ngrok.app', '.loca.lt']

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy, allowedHosts },
  preview: { proxy, allowedHosts },
})
