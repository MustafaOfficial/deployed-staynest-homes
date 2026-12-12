import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Vite configuration for the StayNest Homes React frontend.
export default defineConfig({
  plugins: [react()],

  // During development, Vite serves React on port 5173 while Express runs on port 3001.
  // Forwarding /api and /uploads requests to Express keeps everything on the same browser
  // origin (localhost:5173), so Express session cookies work as-is without CORS setup.
  server: {
    proxy: {
      // Forward JSON API calls (auth, homes, favourites, host actions) to Express
      "/api": "http://localhost:3001",
      // Forward uploaded home photo requests (/uploads/<filename>) to Express static middleware
      "/uploads": "http://localhost:3001",
    },
  },
});
