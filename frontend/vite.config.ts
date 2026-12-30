import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
    // The tests do not read the .env file
    env: {
      VITE_CHAIN_ID: '31337',
      VITE_TICKET_NFT_ADDRESS: '0x1111111111111111111111111111111111111111',
      VITE_EVENT_MANAGER_ADDRESS: '0x2222222222222222222222222222222222222222',
      VITE_DEPLOYMENT_BLOCK: '0',
      VITE_IPFS_GATEWAY: 'https://ipfs.example/ipfs/',
    },
  },
})
