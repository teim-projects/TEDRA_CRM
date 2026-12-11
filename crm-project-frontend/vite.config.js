import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[/\\]node_modules[/\\](?:react|react-dom|react-router|react-router-dom|scheduler)[/\\]/.test(id)) {
            return "react-vendor";
          }
          if (
            /[/\\]node_modules[/\\](?:@react-pdf|pdfkit|fontkit|yoga-layout|brotli|linebreak|restructure|unicode-properties|png-js)/.test(id)
          ) {
            return "pdf-vendor";
          }
          if (/[/\\]node_modules[/\\]xlsx[/\\]/.test(id)) {
            return "excel-vendor";
          }
          if (
            /[/\\]node_modules[/\\](?:apexcharts|react-apexcharts|chart\.js|react-chartjs-2)[/\\]/.test(id)
          ) {
            return "charts-vendor";
          }
          if (/[/\\]node_modules[/\\]country-state-city[/\\]/.test(id)) {
            return "geo-vendor";
          }
          if (
            /[/\\]node_modules[/\\](?:lucide-react|react-icons|@fortawesome)[/\\]/.test(id)
          ) {
            return "icons-vendor";
          }
          if (
            /[/\\]node_modules[/\\](?:framer-motion|sweetalert2|react-select|@emotion|motion-dom|motion-utils)[/\\]/.test(id)
          ) {
            return "ui-vendor";
          }
        },
      },
    },
  },

  server: {
    host : true,
    port : 5173,

    watch:{
      usePolling:true,
    },

  },
})
