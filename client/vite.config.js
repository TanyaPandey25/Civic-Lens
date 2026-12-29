import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // "Sign in with Google" needs this while developing on localhost
    headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' },
  },
})
