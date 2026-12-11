import process from "node:process";
import { execFile, execFileSync } from "node:child_process";

const ESC = "\x1b";
const ALT_SCREEN_ON = `${ESC}[?1049h`;
const ALT_SCREEN_OFF = `${ESC}[?1049l`;
const CURSOR_HIDE = `${ESC}[?25l`;
const CURSOR_SHOW = `${ESC}[?25h`;
const RESET = `${ESC}[0m`;

const fg = (r, g, b) => `${ESC}[38;2;${r};${g};${b}m`;
const bg = (r, g, b) => `${ESC}[48;2;${r};${g};${b}m`;

// 7x5 pixel bitmaps packed into 4 half-block terminal rows
const GLYPHS = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ":": ["000", "010", "010", "000", "010", "010", "000"]
};

function renderBigTimeLines(str) {
  const rows = ["", "", "", ""];
  for (let idx = 0; idx < str.length; idx++) {
    const g = GLYPHS[str[idx]];
    if (!g) continue;
    if (idx > 0) {
      for (let r = 0; r < 4; r++) rows[r] += "  ";
    }
    const w = g[0].length;
    for (let pr = 0; pr < 4; pr++) {
      const topRow = g[pr * 2] || "0".repeat(w);
      const botRow = g[pr * 2 + 1] || "0".repeat(w);
      let seg = "";
      for (let c = 0; c < w; c++) {
        const t = topRow[c] === "1";
        const b = botRow[c] === "1";
        seg += t && b ? "█" : t ? "▀" : b ? "▄" : " ";
      }
      rows[pr] += seg;
    }
  }
  return rows;
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255)
  ];
}

const THEMES = [
  {
    id: "aurora-flow",
    label: "Aurora Flow",
    dynamicAurora: true,
    skyBg: [0, 0, 0],
    pillBg: [15, 17, 23],
    borderRgb: [155, 185, 225],
    topBorderRgb: [225, 240, 255],
    accentRgb: [96, 175, 250],
    flakeRgb: [236, 245, 255],
    auroraBase: [20, 90, 120]
  },
  {
    id: "obsidian",
    label: "Obsidian Snow",
    dynamicAurora: false,
    skyBg: [0, 0, 0],
    pillBg: [17, 18, 22],
    borderRgb: [120, 130, 148],
    topBorderRgb: [225, 234, 248],
    accentRgb: [96, 165, 250],
    flakeRgb: [240, 245, 255],
    auroraBase: [16, 26, 46]
  },
  {
    id: "arctic",
    label: "Arctic Aurora",
    dynamicAurora: false,
    skyBg: [1, 4, 10],
    pillBg: [12, 20, 34],
    borderRgb: [110, 195, 235],
    topBorderRgb: [195, 242, 255],
    accentRgb: [56, 189, 248],
    flakeRgb: [215, 246, 255],
    auroraBase: [14, 64, 96]
  },
  {
    id: "rose",
    label: "Midnight Rose",
    dynamicAurora: false,
    skyBg: [5, 2, 7],
    pillBg: [24, 14, 24],
    borderRgb: [196, 126, 172],
    topBorderRgb: [248, 208, 232],
    accentRgb: [244, 114, 182],
    flakeRgb: [255, 232, 244],
    auroraBase: [68, 20, 56]
  },
  {
    id: "emerald",
    label: "Emerald Mist",
    dynamicAurora: false,
    skyBg: [1, 6, 5],
    pillBg: [11, 22, 18],
    borderRgb: [95, 188, 152],
    topBorderRgb: [185, 245, 220],
    accentRgb: [52, 211, 153],
    flakeRgb: [220, 252, 238],
    auroraBase: [12, 68, 48]
  },
  {
    id: "amber",
    label: "Solar Amber",
    dynamicAurora: false,
    skyBg: [6, 4, 2],
    pillBg: [24, 17, 12],
    borderRgb: [198, 156, 98],
    topBorderRgb: [252, 230, 165],
    accentRgb: [251, 191, 36],
    flakeRgb: [255, 242, 214],
    auroraBase: [64, 42, 14]
  }
];

let W = Math.max(40, process.stdout.columns || 100);
let H = Math.max(18, process.stdout.rows || 30);
let themeIdx = 0;
let use24h = true;
let toastMsg = "";
let toastUntil = 0;
let running = true;

// Calm delta-time snow + stars
const SNOW_GLYPHS = ["·", "•", "∘", "*", "✦"];
let flakes = [];
let stars = [];

function initParticles() {
  const flakeCount = Math.max(38, Math.floor((W * H) / 48));
  flakes = Array.from({ length: flakeCount }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vy: 1.8 + Math.random() * 2.6, // calm rows/sec
    vx: (Math.random() - 0.5) * 0.8,
    swayAmp: 0.6 + Math.random() * 1.1,
    swaySpd: 0.4 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
    glyph: SNOW_GLYPHS[Math.floor(Math.random() * SNOW_GLYPHS.length)],
    bright: 0.45 + Math.random() * 0.55
  }));

  const starCount = Math.max(22, Math.floor((W * H) / 110));
  stars = Array.from({ length: starCount }, () => ({
    x: Math.floor(Math.random() * W),
    y: Math.floor(Math.random() * Math.max(4, Math.floor(H * 0.7))),
    phase: Math.random() * Math.PI * 2,
    spd: 0.5 + Math.random() * 0.9
  }));
}

initParticles();

function showToast(msg) {
  toastMsg = msg;
  toastUntil = Date.now() + 1400;
}

let didToggleFullscreen = false;

function buildWtFullscreenPs(wantFullscreen) {
  const op = wantFullscreen ? "-not $isFull" : "$isFull";
  return [
    "Add-Type -AssemblyName System.Windows.Forms;",
    "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class WtWin { [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; } [DllImport(\"user32.dll\")] public static extern IntPtr GetForegroundWindow(); [DllImport(\"user32.dll\")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect); [DllImport(\"user32.dll\")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo); }';",
    "$h = [WtWin]::GetForegroundWindow();",
    "if ($h -ne [IntPtr]::Zero) {",
    "  $r = New-Object WtWin+RECT;",
    "  [WtWin]::GetWindowRect($h, [ref]$r) | Out-Null;",
    "  $s = [System.Windows.Forms.Screen]::FromHandle($h).Bounds;",
    "  $isFull = (($r.Right - $r.Left) -ge $s.Width) -and (($r.Bottom - $r.Top) -ge $s.Height);",
    `  if (${op}) {`,
    "    [WtWin]::keybd_event(0x7A, 0, 0, [UIntPtr]::Zero);",
    "    [WtWin]::keybd_event(0x7A, 0, 2, [UIntPtr]::Zero);",
    "    Write-Output 'TOGGLED';",
    "  }",
    "}"
  ].join(" ");
}

if (process.stdout.isTTY && process.env.WT_SESSION) {
  execFile(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", buildWtFullscreenPs(true)],
    { windowsHide: true },
    (err, stdout) => {
      if (!err && String(stdout).includes("TOGGLED")) {
        didToggleFullscreen = true;
      }
    }
  );
}

function cleanupAndExit() {
  if (!running) return;
  running = false;
  if (didToggleFullscreen) {
    try {
      execFileSync(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-Command", buildWtFullscreenPs(false)],
        { windowsHide: true, stdio: "ignore" }
      );
    } catch {}
  }
  try {
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.stdin.pause();
  } catch {}
  process.stdout.write(`${RESET}${CURSOR_SHOW}${ALT_SCREEN_OFF}\nCosmic Winter stopped.\n`);
  process.exit(0);
}

process.on("SIGINT", cleanupAndExit);
process.on("SIGTERM", cleanupAndExit);

process.stdout.on("resize", () => {
  W = Math.max(40, process.stdout.columns || 100);
  H = Math.max(18, process.stdout.rows || 30);
  initParticles();
});

// Raw keyboard handling
if (process.stdin.isTTY) {
  process.stdin.setRawMode(true);
}
process.stdin.resume();
process.stdin.setEncoding("utf8");

process.stdin.on("data", (chunk) => {
  // Ctrl+C
  if (chunk === "\x03") {
    cleanupAndExit();
    return;
  }

  // Ctrl+N
  if (chunk === "\x0e") {
    themeIdx = (themeIdx + 1) % THEMES.length;
    showToast(THEMES[themeIdx].label);
    return;
  }

  if (chunk === " " || chunk.toLowerCase() === "f") {
    use24h = !use24h;
    showToast(use24h ? "24H" : "12H");
  }
});

// Enter alternate screen
process.stdout.write(`${ALT_SCREEN_ON}${CURSOR_HIDE}`);

function getAuroraBgAt(x, y, t, theme) {
  if (y > H * 0.72) return theme.skyBg;
  const nx = x / Math.max(1, W);
  const ny = y / Math.max(1, H);
  const wave1 = Math.sin(nx * 4.5 + t * 0.45) * 0.5 + 0.5;
  const wave2 = Math.cos(nx * 3.1 - t * 0.32 + ny * 3.0) * 0.5 + 0.5;
  const band = Math.exp(-Math.pow((ny - (0.26 + wave1 * 0.14)) / 0.19, 2));
  const intensity = band * (0.35 + 0.65 * wave2);

  if (theme.dynamicAurora) {
    const hue = (t * 24 + nx * 95 + ny * 40) % 360;
    const [ar, ag, ab] = hslToRgb(hue, 0.85, 0.22 * intensity);
    return [
      Math.min(255, theme.skyBg[0] + ar),
      Math.min(255, theme.skyBg[1] + ag),
      Math.min(255, theme.skyBg[2] + ab)
    ];
  }

  return [
    Math.min(255, Math.round(theme.skyBg[0] + theme.auroraBase[0] * intensity * 0.65)),
    Math.min(255, Math.round(theme.skyBg[1] + theme.auroraBase[1] * intensity * 0.65)),
    Math.min(255, Math.round(theme.skyBg[2] + theme.auroraBase[2] * intensity * 0.65))
  ];
}

function centerPad(text, width) {
  if (text.length >= width) return text.slice(0, width);
  const left = Math.floor((width - text.length) / 2);
  return " ".repeat(left) + text + " ".repeat(width - text.length - left);
}

function buildPillLines(theme, nowDate) {
  const pillW = Math.min(58, Math.max(36, W - 6));
  const innerW = pillW - 2;
  const [pr, pg, pb] = theme.pillBg;
  const [br, bgc, bb] = theme.borderRgb;
  const [tr, tgc, tb] = theme.topBorderRgb;
  const [ar, ag, ab] = theme.accentRgb;

  const lines = [];

  // Organic snow cap row directly above the top rim
  let snowRow = "";
  for (let c = 0; c < pillW; c++) {
    if (c < 2 || c >= pillW - 2) {
      snowRow += " ";
    } else {
      const n = Math.sin(c * 0.35) + Math.cos(c * 0.85);
      const ch = n > 0.55 ? "█" : n > -0.25 ? "▄" : " ";
      snowRow += ch;
    }
  }
  lines.push({ kind: "snow", text: snowRow, w: pillW });

  lines.push({
    kind: "borderTop",
    text: `╭${"─".repeat(innerW)}╮`,
    w: pillW
  });

  let h = nowDate.getHours();
  const m = String(nowDate.getMinutes()).padStart(2, "0");
  const s = String(nowDate.getSeconds()).padStart(2, "0");
  let ampm = "";
  if (!use24h) {
    ampm = h >= 12 ? " PM" : " AM";
    h = h % 12 || 12;
  }
  const hh = String(h).padStart(2, "0");
  const bigRows = renderBigTimeLines(`${hh}:${m}`);

  const dateStr = nowDate.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  const metaStr = `● ${use24h ? "24H" : "12H"}  ·  ${dateStr.toUpperCase()}`;

  lines.push({ kind: "pillEmpty", text: `│${" ".repeat(innerW)}│`, w: pillW });

  for (let r = 0; r < 4; r++) {
    const secPart = r === 3 ? ` :${s}${ampm}` : " ".repeat((`:${s}${ampm}`).length);
    const composed = bigRows[r] + secPart;
    const padded = centerPad(composed, innerW);
    lines.push({
      kind: "clockDigits",
      text: `│${padded}│`,
      w: pillW
    });
  }

  lines.push({
    kind: "divider",
    text: `│  ${"─".repeat(Math.max(4, innerW - 4))}  │`,
    w: pillW
  });

  lines.push({
    kind: "meta",
    text: `│${centerPad(metaStr, innerW)}│`,
    w: pillW
  });

  lines.push({
    kind: "borderBot",
    text: `╰${"─".repeat(innerW)}╯`,
    w: pillW
  });

  return lines.map((entry) => ({ ...entry, pr, pg, pb, br, bgc, bb, tr, tgc, tb, ar, ag, ab }));
}

let lastNow = Date.now();
function renderFrame() {
  if (!running) return;
  const nowMs = Date.now();
  const dt = Math.min(0.08, (nowMs - lastNow) / 1000);
  lastNow = nowMs;
  const t = nowMs / 1000;
  const theme = THEMES[themeIdx];

  const pillLines = buildPillLines(theme, new Date(nowMs));
  const pillW = pillLines[0].w;
  const pillH = pillLines.length;
  const pillX = Math.floor((W - pillW) / 2);
  const pillY = Math.floor((H - pillH) / 2);

  // Update snow particles
  for (const f of flakes) {
    f.phase += f.swaySpd * dt;
    f.y += f.vy * dt;
    f.x += (f.vx + Math.sin(f.phase) * f.swayAmp) * dt;
    if (f.x < 0) f.x += W;
    if (f.x >= W) f.x -= W;

    // Settle onto snow cap
    const fx = Math.floor(f.x);
    const fy = Math.floor(f.y);
    if (fy === pillY && fx >= pillX + 2 && fx <= pillX + pillW - 3) {
      f.y = 0;
      f.x = Math.random() * W;
    } else if (f.y >= H) {
      f.y = 0;
      f.x = Math.random() * W;
    }
  }

  // Index flakes & stars by cell for O(1) lookup per row
  const skyChars = new Map();
  for (const s of stars) {
    const twinkle = 0.45 + 0.55 * Math.sin(t * s.spd + s.phase);
    if (twinkle > 0.55) {
      skyChars.set(`${s.x},${s.y}`, { ch: "·", bright: twinkle * 0.45 });
    }
  }
  for (const f of flakes) {
    const fx = Math.floor(f.x);
    const fy = Math.floor(f.y);
    if (fx >= 0 && fx < W && fy >= 0 && fy < H) {
      skyChars.set(`${fx},${fy}`, { ch: f.glyph, bright: f.bright });
    }
  }

  let out = "";
  const [fr, fgc, fb] = theme.flakeRgb;

  // Optional bottom toast
  const showT = nowMs < toastUntil && toastMsg;
  const toastRowY = H - 2;
  const toastBox = showT ? ` ${toastMsg} ` : "";
  const toastStartX = Math.floor((W - toastBox.length) / 2);

  let curBg = "";
  let curFg = "";
  const emit = (b, f, ch) => {
    let s = "";
    if (b !== curBg) { curBg = b; s += b; }
    if (f !== curFg) { curFg = f; s += f; }
    return s + ch;
  };

  for (let y = 0; y < H; y++) {
    let rowStr = `${ESC}[${y + 1};1H`;
    const pIdx = y - pillY;
    const isPillRow = pIdx >= 0 && pIdx < pillH;
    const pEntry = isPillRow ? pillLines[pIdx] : null;

    for (let x = 0; x < W; x++) {
      // Pill region
      if (isPillRow && x >= pillX && x < pillX + pillW) {
        const localX = x - pillX;
        const ch = pEntry.text[localX] || " ";

        if (pEntry.kind === "snow") {
          if (ch !== " ") {
            const snowFg = ch === "█" ? fg(248, 251, 255) : fg(188, 212, 238);
            const [sr, sg, sb] = getAuroraBgAt(x, y, t, theme);
            rowStr += emit(bg(sr, sg, sb), snowFg, ch);
            continue;
          }
        } else {
          const isBorder =
            pEntry.kind === "borderTop" ||
            pEntry.kind === "borderBot" ||
            localX === 0 ||
            localX === pillW - 1;

          const edgeDist = Math.min(localX, pillW - 1 - localX);
          const isFrostSpot =
            !isBorder &&
            ch === " " &&
            edgeDist >= 1 &&
            edgeDist <= 4 &&
            ((localX * 37 + pIdx * 19) % 7 === 0);

          const cellBg = bg(pEntry.pr, pEntry.pg, pEntry.pb);
          let cellFg;
          let drawCh = ch;

          if (isBorder) {
            const [r, g, b] = pEntry.kind === "borderTop" ? [pEntry.tr, pEntry.tgc, pEntry.tb] : [pEntry.br, pEntry.bgc, pEntry.bb];
            cellFg = fg(r, g, b);
          } else if (isFrostSpot) {
            drawCh = (localX + pIdx) % 2 === 0 ? "·" : "░";
            cellFg = fg(155, 175, 200);
          } else if (pEntry.kind === "clockDigits") {
            cellFg = fg(242, 246, 254);
          } else if (pEntry.kind === "divider") {
            cellFg = fg(52, 58, 70);
          } else if (pEntry.kind === "meta") {
            cellFg = ch === "●" ? fg(pEntry.ar, pEntry.ag, pEntry.ab) : fg(156, 166, 182);
          } else {
            cellFg = fg(220, 226, 236);
          }

          rowStr += emit(cellBg, cellFg, drawCh);
          continue;
        }
      }

      // Theme toast
      if (showT && y === toastRowY && x >= toastStartX && x < toastStartX + toastBox.length) {
        const ch = toastBox[x - toastStartX];
        rowStr += emit(bg(24, 27, 35), fg(220, 232, 248), ch);
        continue;
      }

      // Sky cell (Aurora background + snow/stars)
      const [sr, sg, sb] = getAuroraBgAt(x, y, t, theme);
      const particle = skyChars.get(`${x},${y}`);
      if (particle) {
        const pr = Math.min(255, Math.round(sr + (fr - sr) * particle.bright));
        const pg = Math.min(255, Math.round(sg + (fgc - sg) * particle.bright));
        const pb = Math.min(255, Math.round(sb + (fb - sb) * particle.bright));
        rowStr += emit(bg(sr, sg, sb), fg(pr, pg, pb), particle.ch);
      } else {
        rowStr += emit(bg(sr, sg, sb), fg(fr, fgc, fb), " ");
      }
    }

    out += rowStr;
  }

  process.stdout.write(out);
}

setInterval(renderFrame, 45);
renderFrame();
