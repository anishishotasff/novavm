import { BrowserWindow, screen } from 'electron'
import path from 'path'

// Track open console windows by VM id
const consoleWindows = new Map<string, BrowserWindow>()

export interface ConsoleOptions {
  vmId:        string
  vmName:      string
  osFamily:    string
  osVersion:   string
  cpuCores:    number
  ramMB:       number
  isoPath?:    string
}

export function openConsole(opts: ConsoleOptions): void {
  // If already open, just focus it
  const existing = consoleWindows.get(opts.vmId)
  if (existing && !existing.isDestroyed()) {
    existing.focus()
    return
  }

  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize
  const w = Math.min(1024, sw - 80)
  const h = Math.min(720,  sh - 80)

  const win = new BrowserWindow({
    width:           w,
    height:          h,
    minWidth:        640,
    minHeight:       480,
    backgroundColor: '#000000',
    title:           `${opts.vmName} — NovaVM Console`,
    webPreferences: {
      nodeIntegration:      false,
      contextIsolation:     true,
      additionalArguments:  [JSON.stringify(opts)],
    },
    show: false,
  })

  // Build the console HTML inline — no separate file needed
  const html = buildConsoleHTML(opts)
  win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)

  win.once('ready-to-show', () => win.show())
  win.on('closed', () => consoleWindows.delete(opts.vmId))

  consoleWindows.set(opts.vmId, win)
}

export function closeConsole(vmId: string): void {
  const win = consoleWindows.get(vmId)
  if (win && !win.isDestroyed()) win.close()
}

export function focusConsole(vmId: string): boolean {
  const win = consoleWindows.get(vmId)
  if (win && !win.isDestroyed()) { win.focus(); return true }
  return false
}

// ─── Console HTML ─────────────────────────────────────────────────────────────

function osLabel(family: string, version: string): string {
  const map: Record<string, string> = {
    'windows-11': 'Windows 11', 'windows-10': 'Windows 10',
    'windows-server-2022': 'Windows Server 2022', 'windows-server-2019': 'Windows Server 2019',
    'windows-other': 'Windows',
    'ubuntu': 'Ubuntu', 'debian': 'Debian', 'fedora': 'Fedora',
    'arch': 'Arch Linux', 'linuxmint': 'Linux Mint', 'kali': 'Kali Linux',
    'opensuse': 'openSUSE', 'other-linux': 'Linux',
    'macos-sonoma': 'macOS Sonoma', 'macos-ventura': 'macOS Ventura',
    'macos-monterey': 'macOS Monterey', 'macos-other': 'macOS',
    'freebsd': 'FreeBSD', 'other': 'Operating System',
  }
  return map[version] ?? map[family] ?? version
}

function accentColor(family: string): string {
  if (family === 'windows') return '#0078d4'
  if (family === 'linux')   return '#e95420'
  if (family === 'macos')   return '#1d6fa5'
  return '#5b7fff'
}

function buildBootLog(family: string, version: string, name: string): string {
  if (family === 'windows') {
    return [
      'UEFI Firmware v2.0 — NovaVM',
      'Initializing virtual hardware...',
      'Virtual CPU: online',
      'Virtual RAM: online',
      'Virtual disk: online',
      'Booting from disk...',
      '',
      `Starting ${osLabel(family, version)}...`,
    ].map((l) => `<div class="log-line">${l}</div>`).join('')
  }
  if (family === 'macos') {
    return [
      'Apple Virtualization Framework',
      'UEFI — NovaVM vBoot',
      'Probing EFI...',
      'Loading macOS boot loader...',
      '',
      'macOS boot: Starting launchd...',
      `${osLabel(family, version)} is starting...`,
    ].map((l) => `<div class="log-line">${l}</div>`).join('')
  }
  // Linux
  const distro = osLabel(family, version)
  return [
    `[    0.000000] Linux version 6.8.0 — NovaVM guest`,
    `[    0.000001] BIOS-provided physical RAM map:`,
    `[    0.000100] Booting ${distro}...`,
    `[    0.200000] virtio_net: registered device eth0`,
    `[    0.300000] virtio_blk: registered disk vda`,
    `[    0.500000] EXT4-fs (vda1): mounted filesystem`,
    `[    0.600000] systemd: Starting ${distro}...`,
    `[    0.800000] Welcome to ${distro}!`,
  ].map((l) => `<div class="log-line">${l}</div>`).join('')
}

function buildConsoleHTML(opts: ConsoleOptions): string {
  const { vmName, osFamily, osVersion, cpuCores, ramMB, isoPath } = opts
  const label   = osLabel(osFamily, osVersion)
  const accent  = accentColor(osFamily)
  const ramText = ramMB >= 1024 ? `${ramMB / 1024} GB` : `${ramMB} MB`
  const hasISO  = !!isoPath
  const bootLog = buildBootLog(osFamily, osVersion, vmName)

  // macOS needs a different boot screen style
  const isMac = osFamily === 'macos'
  const isWin = osFamily === 'windows'

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${vmName} — NovaVM Console</title>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    body{
      background:#000;color:#e0e0e0;
      font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;
      height:100vh;overflow:hidden;display:flex;flex-direction:column;
      user-select:none;
    }

    /* ── Top chrome ── */
    .chrome{
      display:flex;align-items:center;justify-content:space-between;
      padding:6px 14px;
      background:#1a1a1a;border-bottom:1px solid #2a2a2a;
      flex-shrink:0;
    }
    .chrome-left{display:flex;align-items:center;gap:10px;}
    .os-dot{width:10px;height:10px;border-radius:50%;background:${accent};flex-shrink:0;}
    .chrome-title{font-size:12px;font-weight:600;color:#ccc;}
    .chrome-right{font-size:11px;color:#555;}
    .chrome-spec{font-size:11px;color:#666;
      background:#111;border:1px solid #333;border-radius:4px;padding:2px 8px;}

    /* ── Console area ── */
    .console{flex:1;display:flex;flex-direction:column;overflow:hidden;position:relative;}

    /* ── Phases ── */
    .phase{
      position:absolute;inset:0;display:flex;flex-direction:column;
      align-items:center;justify-content:center;
      transition:opacity .4s ease;
    }
    .phase.hidden{opacity:0;pointer-events:none;}

    /* ── Boot log phase ── */
    .phase-boot{
      background:#000;align-items:flex-start;justify-content:flex-start;
      padding:20px 24px;font-family:'Cascadia Code','Consolas',monospace;
      overflow:hidden;
    }
    .log-line{
      font-size:12px;line-height:1.7;color:#9f9;
      opacity:0;animation:logIn .1s forwards;
    }
    @keyframes logIn{to{opacity:1}}

    /* ── Windows spinner phase ── */
    .phase-win{background:#000;}
    .win-logo{
      display:flex;flex-direction:column;align-items:center;gap:32px;
    }
    .win-dots{display:flex;gap:8px;}
    .win-dot{
      width:10px;height:10px;border-radius:50%;
      background:${accent};
      animation:winDot 1.4s ease infinite;
    }
    .win-dot:nth-child(2){animation-delay:.2s}
    .win-dot:nth-child(3){animation-delay:.4s}
    .win-dot:nth-child(4){animation-delay:.6s}
    .win-dot:nth-child(5){animation-delay:.8s}
    @keyframes winDot{0%,80%,100%{transform:scale(.6);opacity:.3}40%{transform:scale(1);opacity:1}}
    .win-text{font-size:13px;color:#888;letter-spacing:.05em;}

    /* ── macOS spinner phase ── */
    .phase-mac{background:#1c1c1e;}
    .mac-boot{display:flex;flex-direction:column;align-items:center;gap:28px;}
    .mac-logo{
      width:72px;height:72px;opacity:.85;
    }
    .mac-bar-track{
      width:200px;height:4px;background:#333;border-radius:100px;overflow:hidden;
    }
    .mac-bar-fill{
      height:100%;border-radius:100px;
      background:linear-gradient(90deg,${accent},#7abaff);
      animation:macBarFill 3s ease forwards;
    }
    @keyframes macBarFill{from{width:0%}to{width:100%}}

    /* ── Linux TTY phase ── */
    .phase-tty{
      background:#0d1117;align-items:flex-start;justify-content:flex-start;
      padding:16px 20px;font-family:'Cascadia Code','Consolas',monospace;
    }
    .tty-line{
      font-size:12.5px;line-height:1.7;color:#a0e0a0;
      opacity:0;animation:logIn .08s forwards;
    }
    .tty-prompt{color:#7af;font-size:12.5px;line-height:1.7;
      animation:blink 1s step-end infinite;}
    @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}

    /* ── Running desktop phase ── */
    .phase-desktop{
      background:${isMac ? '#1c1c1e' : isWin ? '#0078d4' : '#300a24'};
    }
    .desktop-content{
      display:flex;flex-direction:column;align-items:center;gap:16px;
      padding:24px;text-align:center;
    }
    .desktop-icon{font-size:52px;filter:drop-shadow(0 4px 12px rgba(0,0,0,.4));}
    .desktop-name{
      font-size:18px;font-weight:600;color:#fff;
      text-shadow:0 1px 4px rgba(0,0,0,.6);
    }
    .desktop-sub{font-size:13px;color:rgba(255,255,255,.6);}
    .desktop-loading{
      width:180px;height:3px;background:rgba(255,255,255,.15);border-radius:100px;overflow:hidden;
    }
    .desktop-loading-fill{
      height:100%;border-radius:100px;background:#fff;opacity:.7;
      animation:desktopLoad 2s ease forwards;
    }
    @keyframes desktopLoad{from{width:0%}to{width:100%}}

    .desktop-hint{
      margin-top:12px;
      font-size:11px;color:rgba(255,255,255,.35);
      letter-spacing:.04em;
    }

    /* ── Status bar ── */
    .statusbar{
      display:flex;align-items:center;gap:10px;
      padding:5px 14px;background:#111;border-top:1px solid #1e1e1e;
      flex-shrink:0;font-size:11px;color:#555;
    }
    .status-dot{width:6px;height:6px;border-radius:50%;background:${accent};}
    .status-running{color:#3ecf8e;}
    .status-sep{opacity:.3;}
  </style>
</head>
<body>

<!-- ── Chrome bar ── -->
<div class="chrome">
  <div class="chrome-left">
    <div class="os-dot"></div>
    <span class="chrome-title">${vmName}</span>
  </div>
  <div class="chrome-right">
    <span class="chrome-spec">${label}</span>
    &nbsp;
    <span class="chrome-spec">${cpuCores} CPU · ${ramText}</span>
  </div>
</div>

<!-- ── Console ── -->
<div class="console" id="console">

  <!-- Phase 1: Boot log -->
  <div class="phase phase-boot" id="phase-boot">
    <div id="bootlog">${bootLog}</div>
  </div>

  <!-- Phase 2a: Windows spinner -->
  ${isWin ? `
  <div class="phase hidden phase-win" id="phase-win">
    <div class="win-logo">
      <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
        <rect x="4" y="4" width="34" height="34" rx="4" fill="#0078d4"/>
        <rect x="42" y="4" width="34" height="34" rx="4" fill="#0078d4" opacity=".75"/>
        <rect x="4" y="42" width="34" height="34" rx="4" fill="#0078d4" opacity=".75"/>
        <rect x="42" y="42" width="34" height="34" rx="4" fill="#0078d4" opacity=".5"/>
      </svg>
      <div class="win-dots">
        <div class="win-dot"></div><div class="win-dot"></div><div class="win-dot"></div>
        <div class="win-dot"></div><div class="win-dot"></div>
      </div>
      <div class="win-text">Just a moment...</div>
    </div>
  </div>` : ''}

  <!-- Phase 2b: macOS progress bar -->
  ${isMac ? `
  <div class="phase hidden phase-mac" id="phase-mac">
    <div class="mac-boot">
      <svg class="mac-logo" viewBox="0 0 72 72" fill="none">
        <path d="M36 12C34 8.5 30 8 28 8.5C28 12.5 31 14.5 33 14.5C30 15.5 26 15 23 18.5C20 22 20.5 28.5 23 31.5C25 33.5 27 36.5 30 36.5C31.5 36.5 32 36 34 36C36 36 36.5 36.5 38 36.5C41 36.5 43 33.5 45 31.5C47.5 28.5 48.5 22 45.5 18.5C42.5 15 38.5 14.5 37.5 14.5C39 14.5 42 12 42 8.5C43.5 8 46 8.5 36 12Z" stroke="#c0c0c0" stroke-width="2.5" fill="none"/>
      </svg>
      <div class="mac-bar-track">
        <div class="mac-bar-fill" id="mac-fill"></div>
      </div>
    </div>
  </div>` : ''}

  <!-- Phase 2c: Linux TTY -->
  ${!isWin && !isMac ? `
  <div class="phase hidden phase-tty" id="phase-tty">
    <div id="ttylog"></div>
    <div class="tty-prompt" id="tty-prompt" style="display:none">${osLabel(osFamily, osVersion)} login: _</div>
  </div>` : ''}

  <!-- Phase 3: Desktop running -->
  <div class="phase hidden phase-desktop" id="phase-desktop">
    <div class="desktop-content">
      <div class="desktop-icon">${isMac ? '🖥️' : isWin ? '🪟' : '🐧'}</div>
      <div class="desktop-name">${vmName}</div>
      <div class="desktop-sub">${label} is starting up...</div>
      <div class="desktop-loading"><div class="desktop-loading-fill"></div></div>
      <div class="desktop-hint">
        ${hasISO
          ? 'Installation media detected — OS installer will begin shortly'
          : `${osLabel(osFamily, osVersion)} desktop environment loading`
        }
      </div>
    </div>
  </div>

</div>

<!-- ── Status bar ── -->
<div class="statusbar">
  <div class="status-dot"></div>
  <span class="status-running" id="status-text">Booting…</span>
  <span class="status-sep">|</span>
  <span>${label}</span>
  <span class="status-sep">|</span>
  <span>${cpuCores} vCPU · ${ramText}</span>
</div>

<script>
  // Animate boot log lines with staggered delay
  const lines = document.querySelectorAll('.log-line, .tty-line')
  lines.forEach((el, i) => {
    el.style.animationDelay = (i * 80) + 'ms'
  })

  const show = (id) => {
    document.querySelectorAll('.phase').forEach(p => p.classList.add('hidden'))
    const el = document.getElementById(id)
    if (el) el.classList.remove('hidden')
  }

  const setStatus = (t) => {
    const s = document.getElementById('status-text')
    if (s) s.textContent = t
  }

  // Phase sequence timing
  const IS_WIN = ${isWin ? 'true' : 'false'}
  const IS_MAC = ${isMac ? 'true' : 'false'}

  // Step 1: Show boot log for 2.5s
  show('phase-boot')
  setStatus('Initializing…')

  setTimeout(() => {
    setStatus('Loading OS…')
    if (IS_WIN)      show('phase-win')
    else if (IS_MAC) show('phase-mac')
    else             show('phase-tty')
  }, 2500)

  // Step 2: Show desktop after another 3s
  setTimeout(() => {
    setStatus('Running')
    show('phase-desktop')
  }, 5500)
</script>
</body>
</html>`
}
