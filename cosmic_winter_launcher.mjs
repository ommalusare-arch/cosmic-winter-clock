import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLOCK_HTML = fs.readFileSync(path.join(__dirname, "cosmic_winter_wallpaper.html"), "utf8");

const BROWSER_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"
];

const browserExe = BROWSER_CANDIDATES.find((p) => fs.existsSync(p));
if (!browserExe) {
  console.error("Could not find Chrome or Edge executable.");
  process.exit(1);
}

const profileDir = path.join(os.tmpdir(), `cosmic-winter-kiosk-${process.pid}`);
fs.mkdirSync(profileDir, { recursive: true });

let chromeProc = null;
let server = null;
let closing = false;

function cleanup(exitCode = 0) {
  if (closing) return;
  closing = true;

  if (chromeProc && chromeProc.pid) {
    try {
      execFileSync("taskkill", ["/PID", String(chromeProc.pid), "/T", "/F"], {
        stdio: "ignore"
      });
    } catch {
      try {
        chromeProc.kill("SIGKILL");
      } catch {}
    }
  }

  try {
    server?.close();
  } catch {}

  try {
    fs.rmSync(profileDir, { recursive: true, force: true });
  } catch {}

  console.log("\nCosmic Winter stopped.");
  process.exit(exitCode);
}

process.on("SIGINT", () => cleanup(0));
process.on("SIGBREAK", () => cleanup(0));
process.on("SIGTERM", () => cleanup(0));

server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || "/", "http://127.0.0.1");

  if (reqUrl.pathname === "/exit" && req.method === "POST") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    setImmediate(() => cleanup(0));
    return;
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(CLOCK_HTML);
});

server.listen(0, "127.0.0.1", () => {
  const { port } = server.address();
  const clockUrl = `http://127.0.0.1:${port}/?locked=1`;

  chromeProc = spawn(
    browserExe,
    [
      `--user-data-dir=${profileDir}`,
      "--kiosk",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-features=TranslateUI",
      "--autoplay-policy=no-user-gesture-required",
      clockUrl
    ],
    {
      stdio: "ignore",
      detached: false
    }
  );

  console.log("Cosmic Winter started in fullscreen.");
  console.log("Press Ctrl+C to stop and exit.");

  chromeProc.on("exit", () => {
    cleanup(0);
  });
});
