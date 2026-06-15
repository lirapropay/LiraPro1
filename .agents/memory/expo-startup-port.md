---
name: Expo startup port fix
description: Replit workflow health check requires port to open immediately, but Expo's Metro takes ~20s. Use a proxy wrapper.
---

## Rule
Never point `"dev"` script directly at `expo start` in a Replit workflow. Wrap it with a Node.js proxy server that binds the service port immediately.

**Why:** Replit's workflow runner checks that `localPort` is open within a fixed timeout. Expo's Metro bundler takes ~20 seconds to bind its port, which causes the health check to time out and mark the workflow as FAILED even though Expo eventually starts.

**How to apply:**
- Create `scripts/start-dev.mjs` that:
  1. Binds `PORT` (e.g. 8083) immediately with a plain `http.createServer` proxy
  2. Spawns `expo start --localhost --port ${PORT+1}` (e.g. 8084) as a child process
  3. Proxies all incoming requests to the Expo port
- Set `"dev": "node scripts/start-dev.mjs"` in package.json
- The artifact.toml `localPort` matches the proxy port (8083), not Expo's internal port (8084)
