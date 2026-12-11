# Cosmic Winter Clock

A frosted-glass cosmic winter clock & live snowfall screensaver for Windows, with two zero-dependency editions:

1. **Terminal Edition (`@timer-t` / `timer-t`)** — Runs directly inside **Windows Terminal** using 24-bit TrueColor ANSI graphics, Unicode half-block digits, calm snowfall, and auto-fullscreen.
2. **Chrome Kiosk Edition (`@timer-c` / `timer-c`)** — Runs locally in an isolated fullscreen Chrome/Edge window (`100%` offline via `127.0.0.1` loopback), featuring a snow-capped frosted pill, procedural HiDPI corner frost crystals, Aurora Borealis curtains, shooting stars, cursor constellation lines, and 1-second mouse cursor auto-hide.

---

## Requirements

- **Windows 10 / 11**
- **Node.js 18+** (`node` in `PATH`)
- **Windows Terminal** *(recommended for `@timer-t`)*
- **Google Chrome** or **Microsoft Edge** *(for `@timer-c`)*

---

## Installation

### Automatic (Recommended)
1. Clone or download this folder anywhere on your PC (for example `C:\Tools\cosmic-winter-clock`).
2. Open **Windows Terminal (PowerShell)** inside the folder and run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install.ps1
   ```
   *(Or double-click `install.cmd` in File Explorer.)*
3. Open a **new Windows Terminal tab** (or run `. $PROFILE` in your current tab).

What `install.ps1` does:
- Registers `timer-t`, `timer-c`, `timer`, and `@timer-t` / `@timer-c` / `@timer` in your PowerShell `$PROFILE`.
- Creates `timer-t.cmd`, `timer-c.cmd`, and `timer.cmd` in `%APPDATA%\npm` (and adds it to your User `PATH` if needed) so Command Prompt works too.

### Manual Run (No Install)
- **Terminal edition:** `node .\cosmic_terminal_clock.mjs`
- **Chrome edition:** `node .\cosmic_winter_launcher.mjs`
- **Standalone browser file:** Open `cosmic_winter_wallpaper.html` directly in Chrome and press `F11`.

---

## Commands & Controls

### Launch Commands
- `@timer-t` or `timer-t` *(also `@timer` / `timer`)* — Launch **Terminal** edition
- `@timer-c` or `timer-c` — Launch **Chrome** `--kiosk` fullscreen edition *(works 100% offline)*

### Terminal Edition (`@timer-t`)
- Auto-enters Windows Terminal fullscreen (`F11`) on start and restores window size on exit.
- `Ctrl+N` — Cycle 6 themes (`Aurora Flow`, `Obsidian Snow`, `Arctic Aurora`, `Midnight Rose`, `Emerald Mist`, `Solar Amber`)
- `Space` or `F` — Toggle `24H` / `12H`
- `Ctrl+C` — Exit cleanly back to your prompt

### Chrome Edition (`@timer-c`)
- `Alt+N` *(or `Ctrl+N` if not intercepted by Chrome)* — Cycle the 6 themes
- **Mouse:** Gentle snow wind, frosted pill rim glow, star constellation lines on hover, click sky for snow bursts; cursor hides automatically after 1 second of inactivity
- `Ctrl+C` *(on the fullscreen page or in Windows Terminal)* or `Alt+F4` — Close Chrome kiosk window and exit

---

## Files

- `cosmic_terminal_clock.mjs` — Windows Terminal ANSI/Unicode clock & snow engine
- `cosmic_winter_launcher.mjs` — Local `127.0.0.1` HTTP server & isolated Chrome kiosk launcher
- `cosmic_winter_wallpaper.html` — Chrome fullscreen frosted Clock Pill wallpaper
- `cosmic_chat_dock.html` — Bonus standalone frosted snow-capped prompt bar widget
- `install.ps1` / `install.cmd` — Windows installer
- `uninstall.ps1` — Cleanly removes PowerShell profile entries and CMD shims

---

## Uninstall

Run from the repo folder in PowerShell:
```powershell
powershell -ExecutionPolicy Bypass -File .\uninstall.ps1
```

## License

MIT
