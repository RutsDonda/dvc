import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'


// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),tailwindcss()],
  server: {
    headers: {
      // Firebase popup authentication needs to retain access to its opener.
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    },
  },
})
