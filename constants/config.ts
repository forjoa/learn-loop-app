// Point a dev session at a local backend with EXPO_PUBLIC_API_URL in .env (LAN or Tailscale IP); builds use production
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://learn-loop-backend.onrender.com'
// Invite links point at the web join page, which works with or without the app installed
export const WEB_URL = 'https://learn-loop-platform.vercel.app'
