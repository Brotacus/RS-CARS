import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'

const target = 'http://127.0.0.1:8000'
export default defineConfig({
  plugins:[react()],
  server:{
    host: '127.0.0.1', port: 5173, strictPort:true,
    proxy:{
      '/uploads': target,
      '/api': {target, configure(proxy) {
        proxy.on('proxyReq', (out, req) => {
          if (req.headers.origin === 'http://127.0.0.1:5173') out.setHeader('Origin', target)
        })
      }}
    }
  }
})
