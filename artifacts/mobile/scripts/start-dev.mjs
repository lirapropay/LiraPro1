import { createServer } from "http";
import { request } from "http";
import { spawn } from "child_process";

const PORT = parseInt(process.env.PORT ?? "8083", 10);
const EXPO_PORT = PORT + 1;

const env = {
  ...process.env,
  PORT: String(EXPO_PORT),
  EXPO_PACKAGER_PROXY_URL: `https://${process.env.REPLIT_EXPO_DEV_DOMAIN ?? "localhost"}`,
  EXPO_PUBLIC_DOMAIN: process.env.REPLIT_DEV_DOMAIN ?? "localhost",
  EXPO_PUBLIC_REPL_ID: process.env.REPL_ID ?? "",
  REACT_NATIVE_PACKAGER_HOSTNAME: process.env.REPLIT_DEV_DOMAIN ?? "localhost",
};

const expo = spawn(
  "pnpm",
  ["exec", "expo", "start", "--localhost", `--port`, String(EXPO_PORT)],
  { env, stdio: "inherit", shell: false }
);

expo.on("exit", (code) => {
  console.log(`Expo exited with code ${code}`);
  process.exit(code ?? 1);
});

function proxyRequest(req, res) {
  const opts = {
    hostname: "127.0.0.1",
    port: EXPO_PORT,
    path: req.url,
    method: req.method,
    headers: req.headers,
  };
  const proxyReq = request(opts, (proxyRes) => {
    res.writeHead(proxyRes.statusCode ?? 200, proxyRes.headers);
    proxyRes.pipe(res);
  });
  proxyReq.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(503, { "Content-Type": "text/html" });
      res.end(`<html><body>
        <h2>Expo is starting...</h2>
        <p>Please wait a moment and refresh the page.</p>
        <meta http-equiv="refresh" content="3">
      </body></html>`);
    }
  });
  req.pipe(proxyReq);
}

const server = createServer(proxyRequest);

server.on("upgrade", (req, socket, head) => {
  socket.pipe(socket);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`LiraPro Mobile proxy on port ${PORT} → Expo on port ${EXPO_PORT}`);
});

process.on("SIGTERM", () => { expo.kill("SIGTERM"); server.close(); });
process.on("SIGINT", () => { expo.kill("SIGINT"); server.close(); });
