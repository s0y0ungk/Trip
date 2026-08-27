import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { placesApiPlugin, geocodeApiPlugin } from './src/server/middleware.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), placesApiPlugin(), geocodeApiPlugin()],
})
