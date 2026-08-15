import { BrowserWindow, screen, protocol, app } from 'electron'
import fs   from 'fs'
import path from 'path'
import os   from 'os'

const consoleWindows = new Map<string, BrowserWindow>()

export interface ConsoleOptions {
  vmId:      string
  vmName:    string
  osFamily:  string
  osVersion: string
  cpuCores:  number
  ramMB:     number
  isoPath?:  string
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function openConsole(opts: ConsoleOptions): void {
  const existing = consoleWindows.get(opts.vmId)
  if (existing && !existing.isDestroyed()) { existing.focus(); return }

  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize
  const w = Math.min(1100, sw - 60)
  const h = Math.min(760,  sh - 60)

  const win = new BrowserWindow({
    width:           w,
    height:          h,
    minWidth:        720,
    minHeight:       520,
    backgroundColor: '#000000',
    title:           `${opts.vmName} — NovaVM Console`,
    webPreferences: {
      nodeIntegration:  false,
      contextIsolation: true,
    },
    show:            false,
    autoHideMenuBar: true,
  })

  // Write HTML to a temp directory with NO spaces in path
  const tmpDir  = os.tmpdir()                          // e.g. C:\Users\ANISH\AppData\Local\Temp
  const safeName = opts.vmId.replace(/[^a-z0-9]/gi, '')
  const tmpFile = path.join(tmpDir, `novavm-${safeName}.html`)

  try {
    fs.writeFileSync(tmpFile, buildConsoleHTML(opts), 'utf-8')
  } catch (err) {
    console.error('[VMConsole] Failed to write temp file:', err)
    return
  }

  // Use loadURL with file:// protocol — most reliable on Windows
  const fileURL = `file:///${tmpFile.replace(/\\/g, '/').replace(/^\//, '')}`
  win.loadURL(fileURL).catch((err) => {
    console.error('[VMConsole] loadURL failed:', err)
  })

  win.once('ready-to-show', () => {
    win.show()
    win.focus()
  })

  win.on('closed', () => {
    consoleWindows.delete(opts.vmId)
    try { fs.unlinkSync(tmpFile) } catch { /* ignore */ }
  })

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

// ─── Helpers ─────────────────────────────────────────────────────────────────

function osLabel(family: string, version: string): string {
  const map: Record<string, string> = {
    'windows-11': 'Windows 11', 'windows-10': 'Windows 10',
    'windows-server-2022': 'Windows Server 2022', 'windows-server-2019': 'Windows Server 2019',
    'windows-other': 'Windows',
    'ubuntu': 'Ubuntu Linux', 'debian': 'Debian GNU/Linux', 'fedora': 'Fedora Linux',
    'arch': 'Arch Linux', 'linuxmint': 'Linux Mint', 'kali': 'Kali Linux',
    'opensuse': 'openSUSE Linux', 'other-linux': 'Linux',
    'macos-sonoma': 'macOS Sonoma', 'macos-ventura': 'macOS Ventura',
    'macos-monterey': 'macOS Monterey', 'macos-other': 'macOS',
    'freebsd': 'FreeBSD', 'other': 'Operating System',
  }
  return map[version] ?? map[family] ?? version
}

function accent(family: string): string {
  if (family === 'windows') return '#0078d4'
  if (family === 'linux')   return '#dd4814'
  if (family === 'macos')   return '#999999'
  return '#5b7fff'
}

function bootLines(family: string, version: string): string[] {
  const label = osLabel(family, version)
  if (family === 'windows') return [
    'NovaVM UEFI Firmware 2.0',
    '  [OK] Virtual CPU initialized',
    '  [OK] Virtual RAM mapped',
    '  [OK] Virtual disk attached',
    '  [OK] Virtual network adapter ready',
    '  [OK] Secure Boot verified',
    `Starting ${label}...`,
    'Loading Windows Boot Manager...',
    'Please wait...',
  ]
  if (family === 'macos') return [
    'Apple Virtualization Framework — NovaVM',
    '  [OK] Hardware verified',
    '  [OK] Secure Enclave initialized',
    '  [OK] Storage mounted',
    `Loading ${label}...`,
    'Starting launchd...',
    'Initializing system services...',
    'macOS is starting...',
  ]
  return [
    `[    0.000000] Linux version 6.8.0-novavm (gcc 13.2.0)`,
    `[    0.150000] VirtIO: virtio_blk registered as /dev/vda`,
    `[    0.200000] VirtIO: virtio_net registered as eth0`,
    `[    0.400000] EXT4-fs (vda1): mounted filesystem`,
    `[    0.600000] systemd: ${label} initialization`,
    `[    0.700000] Starting network target...`,
    `[    0.900000] Starting login service...`,
    `Welcome to ${label}`,
  ]
}

// ─── HTML builder ─────────────────────────────────────────────────────────────

function buildConsoleHTML(opts: ConsoleOptions): string {
  const { vmName, osFamily, osVersion, cpuCores, ramMB, isoPath } = opts
  const label   = osLabel(osFamily, osVersion)
  const ac      = accent(osFamily)
  const ramTxt  = ramMB >= 1024 ? `${ramMB / 1024} GB` : `${ramMB} MB`
  const hasISO  = !!isoPath
  const isMac   = osFamily === 'macos'
  const isWin   = osFamily === 'windows'
  const isLinux = !isWin && !isMac

  const lines   = bootLines(osFamily, osVersion)
  // Each line fades in 100ms apart — fast and visible
  const bootHTML = lines.map((l, i) =>
    `<div class="ln" style="animation-delay:${i * 100}ms">${
      l.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') || '&nbsp;'
    }</div>`
  ).join('')

  // Total boot log duration (all lines visible + 400ms pause)
  const bootDur  = lines.length * 100 + 500
  // Phase 2 (OS-specific spinner) duration
  const phase2Dur = 2000
  // Phase 3 (desktop) starts after boot + phase2
  const desktopAt = bootDur + phase2Dur

  // Desktop backgrounds
  const desktopBg = isWin ? 'linear-gradient(160deg,#041e4a,#003f8a)'
                  : isMac ? 'linear-gradient(160deg,#1c1c2e,#2a2a40)'
                  : 'linear-gradient(160deg,#0d1117,#1a1a2a)'

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${vmName} — NovaVM Console</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{
  background:#000;color:#e0e0e0;
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
  height:100vh;overflow:hidden;display:flex;flex-direction:column;
  -webkit-user-select:none;user-select:none;
}

/* ── Chrome bar ── */
.bar{
  display:flex;align-items:center;justify-content:space-between;
  padding:6px 14px;background:#141414;border-bottom:1px solid #222;flex-shrink:0;
}
.bar-l{display:flex;align-items:center;gap:10px;}
.dot{width:9px;height:9px;border-radius:50%;background:${ac};flex-shrink:0;}
.bar-title{font-size:13px;font-weight:600;color:#ccc;}
.bar-r{display:flex;gap:7px;}
.chip{font-size:11px;color:#555;background:#0d0d0d;border:1px solid #222;border-radius:4px;padding:2px 8px;}

/* ── Console body ── */
.console{flex:1;position:relative;overflow:hidden;}

/* ── Phases ── */
.phase{
  position:absolute;inset:0;
  display:flex;flex-direction:column;
  opacity:0;pointer-events:none;
  transition:opacity 0.3s ease;
}
.phase.active{opacity:1;pointer-events:all;}

/* ── Phase 1: Boot log ── */
#p1{
  background:#060606;padding:16px 18px;
  align-items:flex-start;justify-content:flex-start;
  overflow:hidden;
}
.ln{
  font-family:'Cascadia Code','Consolas','Courier New',monospace;
  font-size:12.5px;line-height:1.7;
  color:${isWin ? '#60c0ff' : isMac ? '#aaa' : '#4ec94e'};
  white-space:pre;
  opacity:0;
  animation:fi 0.15s ease forwards;
}
@keyframes fi{to{opacity:1}}

/* ── Phase 2a: Windows spinner ── */
#p2-win{background:#000;align-items:center;justify-content:center;}
.ww{display:flex;flex-direction:column;align-items:center;gap:36px;}
.wgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}
.wt{width:44px;height:44px;border-radius:4px;background:#0078d4;}
.wt:nth-child(2){opacity:.75;} .wt:nth-child(3){opacity:.75;} .wt:nth-child(4){opacity:.5;}
.wdots{display:flex;gap:9px;}
.wd{width:10px;height:10px;border-radius:50%;background:#0078d4;animation:wd 1.4s ease infinite;}
.wd:nth-child(2){animation-delay:.15s} .wd:nth-child(3){animation-delay:.3s}
.wd:nth-child(4){animation-delay:.45s} .wd:nth-child(5){animation-delay:.6s}
@keyframes wd{0%,80%,100%{transform:scale(.5);opacity:.2}40%{transform:scale(1);opacity:1}}
.wmsg{font-size:13px;color:#666;letter-spacing:.06em;}

/* ── Phase 2b: macOS boot ── */
#p2-mac{background:#1c1c1e;align-items:center;justify-content:center;}
.mw{display:flex;flex-direction:column;align-items:center;gap:28px;}
.mtrack{width:200px;height:4px;background:#2a2a2a;border-radius:100px;overflow:hidden;}
.mfill{height:100%;border-radius:100px;background:#999;width:0%;animation:mf 2s cubic-bezier(.4,0,.2,1) forwards;}
@keyframes mf{to{width:100%}}
.mmsg{font-size:12.5px;color:#666;}

/* ── Phase 2c: Linux TTY ── */
#p2-linux{
  background:#0a0a0a;padding:16px 18px;
  align-items:flex-start;justify-content:flex-start;
}
.tl{
  font-family:'Cascadia Code','Consolas','Courier New',monospace;
  font-size:12.5px;line-height:1.7;color:#4ec94e;white-space:pre;
  opacity:0;animation:fi 0.12s ease forwards;
}
.cursor{animation:blink 1s step-end infinite;color:#7af;}
@keyframes blink{0%,100%{opacity:1}50%{opacity:0}}

/* ── Phase 3: Desktop ── */
#p3{background:${desktopBg};flex-direction:column;}

/* Windows desktop */
.win-desktop{
  flex:1;display:flex;flex-direction:column;
  background:linear-gradient(160deg,#041e4a 0%,#0050a0 100%);
  position:relative;
}
.win-taskbar{
  position:absolute;bottom:0;left:0;right:0;height:42px;
  background:rgba(0,0,0,.75);backdrop-filter:blur(20px);
  display:flex;align-items:center;padding:0 10px;
  border-top:1px solid rgba(255,255,255,.07);
}
.win-start-btn{
  width:34px;height:34px;display:flex;align-items:center;justify-content:center;
  border-radius:4px;background:rgba(255,255,255,.07);cursor:pointer;
}
.win-clock{font-size:11px;color:rgba(255,255,255,.65);margin-left:auto;letter-spacing:.02em;}
.win-center{
  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:20px;padding-bottom:42px;
}
.win-logo-box{display:flex;flex-direction:column;align-items:center;gap:16px;}
.win-logo-title{font-size:20px;font-weight:300;color:#fff;letter-spacing:-.01em;}
.win-logo-sub{font-size:12px;color:rgba(255,255,255,.45);}
${hasISO ? `.win-iso-note{font-size:11px;color:rgba(255,255,255,.35);
  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);
  border-radius:5px;padding:6px 12px;margin-top:4px;}` : ''}

/* macOS desktop */
.mac-desktop{flex:1;display:flex;flex-direction:column;position:relative;}
.mac-menubar{
  height:24px;background:rgba(20,20,30,.95);backdrop-filter:blur(20px);
  display:flex;align-items:center;padding:0 10px;gap:14px;
  font-size:12.5px;color:rgba(255,255,255,.8);flex-shrink:0;
  border-bottom:1px solid rgba(255,255,255,.05);
}
.mac-menu-app{font-weight:700;}
.mac-area{flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;}
.mac-msg{font-size:18px;font-weight:300;color:rgba(255,255,255,.85);letter-spacing:-.01em;}
.mac-sub{font-size:12px;color:rgba(255,255,255,.4);}
.mac-dock{
  position:absolute;bottom:10px;left:50%;transform:translateX(-50%);
  display:flex;gap:8px;align-items:flex-end;
  background:rgba(255,255,255,.07);backdrop-filter:blur(16px);
  border:1px solid rgba(255,255,255,.09);border-radius:14px;
  padding:7px 12px;
}
.mac-dock-icon{width:44px;height:44px;border-radius:10px;
  background:linear-gradient(135deg,#5b7fff,#3d5acc);
  display:flex;align-items:center;justify-content:center;font-size:22px;}

/* Linux desktop */
.linux-desktop{flex:1;display:flex;flex-direction:column;}
.linux-topbar{
  height:26px;background:rgba(221,72,20,.85);
  display:flex;align-items:center;padding:0 12px;
  font-size:12px;font-weight:600;color:#fff;flex-shrink:0;gap:12px;
}
.linux-topbar-r{margin-left:auto;font-weight:400;opacity:.8;font-size:11px;}
.linux-area{flex:1;display:flex;align-items:center;justify-content:center;padding:20px;}
.linux-term{
  width:min(680px,100%);background:#0a0a0a;
  border:1px solid #1e1e1e;border-radius:7px;overflow:hidden;
  box-shadow:0 8px 40px rgba(0,0,0,.7);
}
.linux-term-bar{
  background:#161616;padding:7px 12px;border-bottom:1px solid #1a1a1a;
  font-size:11.5px;color:#444;
}
.linux-term-body{padding:12px 14px;}
.linux-term-line{
  font-family:'Cascadia Code','Consolas',monospace;
  font-size:12.5px;line-height:1.8;
}

/* ── Status bar ── */
.sbar{
  display:flex;align-items:center;gap:10px;
  padding:4px 14px;background:#0d0d0d;border-top:1px solid #1a1a1a;
  flex-shrink:0;font-size:11px;color:#444;
}
.sdot{width:6px;height:6px;border-radius:50%;background:${ac};}
.stxt{color:#3ecf8e;font-weight:600;}
.ssep{opacity:.2;}
</style>
</head>
<body>

<!-- Chrome bar -->
<div class="bar">
  <div class="bar-l">
    <div class="dot"></div>
    <span class="bar-title">${vmName}</span>
  </div>
  <div class="bar-r">
    <span class="chip">${label}</span>
    <span class="chip">${cpuCores} vCPU</span>
    <span class="chip">${ramTxt}</span>
  </div>
</div>

<!-- Console -->
<div class="console">

  <!-- Phase 1: Boot log -->
  <div class="phase active" id="p1">
${bootHTML}
  </div>

  <!-- Phase 2a: Windows -->
  ${isWin ? `<div class="phase" id="p2-win">
    <div class="ww">
      <div class="wgrid">
        <div class="wt"></div><div class="wt"></div>
        <div class="wt"></div><div class="wt"></div>
      </div>
      <div class="wdots">
        <div class="wd"></div><div class="wd"></div><div class="wd"></div>
        <div class="wd"></div><div class="wd"></div>
      </div>
      <div class="wmsg">Just a moment...</div>
    </div>
  </div>` : ''}

  <!-- Phase 2b: macOS -->
  ${isMac ? `<div class="phase" id="p2-mac">
    <div class="mw">
      <svg width="68" height="80" viewBox="0 0 68 80" fill="none" opacity=".7">
        <path d="M34 16C31.5 10.5 25 9 22 9.5C22 15 25.5 17.5 28 17.5C25 18.7 19 18.2 15.5 23C12 27.8 12.5 37 16 41.5C18.5 44.8 21.5 49 26 49C28.5 49 29.5 48.2 33 48.2C36.5 48.2 37.5 49 40 49C44.5 49 47.5 44.8 50 41.5C53 37 54 29.5 52 22.5C49.5 13.5 43 11.5 40 11.5C37.5 11.5 36.5 5 34 16Z" fill="#c8c8c8"/>
        <path d="M34 9C35.5 6.5 39 5.5 41 6" stroke="#c8c8c8" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
      <div class="mtrack"><div class="mfill"></div></div>
      <div class="mmsg">${label} is starting...</div>
    </div>
  </div>` : ''}

  <!-- Phase 2c: Linux -->
  ${isLinux ? `<div class="phase" id="p2-linux">
    <div class="tl" style="animation-delay:100ms">root@novavm:~# systemctl status</div>
    <div class="tl" style="animation-delay:250ms;color:#888">  ● ${label}</div>
    <div class="tl" style="animation-delay:400ms;color:#888">     Loaded: loaded</div>
    <div class="tl" style="animation-delay:550ms;color:#4ec94e">     Active: active (running)</div>
    <div class="tl" style="animation-delay:700ms">&nbsp;</div>
    <div class="tl" style="animation-delay:850ms"><span style="color:#7af">user@novavm</span><span style="color:#4ec94e">:~$</span> <span class="cursor">_</span></div>
  </div>` : ''}

  <!-- Phase 3: Desktop -->
  <div class="phase" id="p3">
    ${isWin ? `
    <div class="win-desktop">
      <div class="win-center">
        <div class="win-logo-box">
          <svg width="68" height="68" viewBox="0 0 68 68" fill="none">
            <rect x="2" y="2" width="29" height="29" rx="4" fill="#0078d4"/>
            <rect x="37" y="2" width="29" height="29" rx="4" fill="#0078d4" opacity=".75"/>
            <rect x="2" y="37" width="29" height="29" rx="4" fill="#0078d4" opacity=".75"/>
            <rect x="37" y="37" width="29" height="29" rx="4" fill="#0078d4" opacity=".5"/>
          </svg>
          <div class="win-logo-title">${vmName}</div>
          <div class="win-logo-sub">${label} · Virtual Machine · ${cpuCores} CPU · ${ramTxt}</div>
          ${hasISO ? '<div class="win-iso-note">💿 Installation media detected — setup will begin</div>' : ''}
        </div>
      </div>
      <div class="win-taskbar">
        <div class="win-start-btn">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="1" y="1" width="6.5" height="6.5" rx="1" fill="#fff" opacity=".9"/>
            <rect x="8.5" y="1" width="6.5" height="6.5" rx="1" fill="#fff" opacity=".7"/>
            <rect x="1" y="8.5" width="6.5" height="6.5" rx="1" fill="#fff" opacity=".7"/>
            <rect x="8.5" y="8.5" width="6.5" height="6.5" rx="1" fill="#fff" opacity=".5"/>
          </svg>
        </div>
        <div class="win-clock" id="clock"></div>
      </div>
    </div>` : ''}

    ${isMac ? `
    <div class="mac-desktop">
      <div class="mac-menubar">
        <svg width="13" height="16" viewBox="0 0 13 16" fill="none">
          <path d="M6.5 3C5.7 1.4 3.8 1 3 1.2C3 3.2 4.5 4.2 5.5 4.2C4.2 4.7 2.2 4.3 1.2 6C.2 7.7.5 11 1.7 12.5C2.5 13.6 3.5 15 5 15C5.8 15 6.2 14.6 7 14.6C7.8 14.6 8.2 15 9 15C10.5 15 11.5 13.6 12.3 12.5C13.2 11 13.7 8.5 13 6.5C12.2 4.2 10.2 3.7 9.4 3.7C8.6 3.7 7.4 2.8 6.5 3Z" fill="#fff" opacity=".85"/>
        </svg>
        <span class="mac-menu-app">${label}</span>
        <span style="opacity:.7">File</span>
        <span style="opacity:.7">Edit</span>
        <span style="opacity:.7">View</span>
        <span style="margin-left:auto;opacity:.65;font-size:11px" id="mac-clock"></span>
      </div>
      <div class="mac-area">
        <div class="mac-msg">${vmName}</div>
        <div class="mac-sub">${label} · ${cpuCores} CPU · ${ramTxt}${hasISO ? ' · Installation disc detected' : ''}</div>
      </div>
      <div class="mac-dock">
        <div class="mac-dock-icon">N</div>
        ${hasISO ? '<div class="mac-dock-icon" style="background:linear-gradient(135deg,#555,#333);font-size:20px">💿</div>' : ''}
      </div>
    </div>` : ''}

    ${isLinux ? `
    <div class="linux-desktop">
      <div class="linux-topbar">
        ${label}
        <span class="linux-topbar-r" id="linux-clock"></span>
      </div>
      <div class="linux-area">
        <div class="linux-term">
          <div class="linux-term-bar">bash — ${vmName}</div>
          <div class="linux-term-body">
            <div class="linux-term-line" style="color:#7af">
              user@novavm:~$
            </div>
            <div class="linux-term-line" style="color:#4ec94e;margin-top:4px">
              # ${label} running in NovaVM · ${cpuCores} vCPU · ${ramTxt}
            </div>
            ${hasISO ? `<div class="linux-term-line" style="color:#fa0;margin-top:4px"># /dev/sr0: installation media mounted</div>` : ''}
            <div class="linux-term-line" style="color:#7af;margin-top:8px">
              user@novavm:~$ <span style="animation:blink 1s step-end infinite">_</span>
            </div>
          </div>
        </div>
      </div>
    </div>` : ''}
  </div>

</div>

<!-- Status bar -->
<div class="sbar">
  <div class="sdot"></div>
  <span class="stxt" id="stxt">Booting…</span>
  <span class="ssep">|</span>
  <span>${label}</span>
  <span class="ssep">|</span>
  <span id="uptime">00:00</span>
</div>

<script>
(function(){
  const BOOT_DUR   = ${bootDur}
  const PHASE2_DUR = ${phase2Dur}
  const DESK_AT    = ${desktopAt}
  const IS_WIN  = ${isWin  ? 'true' : 'false'}
  const IS_MAC  = ${isMac  ? 'true' : 'false'}
  const IS_LIN  = ${isLinux ? 'true' : 'false'}

  function show(id){
    document.querySelectorAll('.phase').forEach(p => p.classList.remove('active'))
    var el = document.getElementById(id)
    if(el) el.classList.add('active')
  }

  function setStatus(t){
    var s = document.getElementById('stxt')
    if(s) s.textContent = t
  }

  // Uptime ticker
  var sec = 0
  setInterval(function(){
    sec++
    var m = String(Math.floor(sec/60)).padStart(2,'0')
    var s = String(sec%60).padStart(2,'0')
    var el = document.getElementById('uptime')
    if(el) el.textContent = m+':'+s
  }, 1000)

  // Clock update
  function updateClock(){
    var t = new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
    var ids = ['clock','mac-clock','linux-clock']
    ids.forEach(function(id){
      var el = document.getElementById(id)
      if(el) el.textContent = t
    })
  }
  updateClock()
  setInterval(updateClock, 10000)

  // Phase 1: boot log (already active from HTML)
  setStatus('Initializing hardware…')

  // Phase 2: OS-specific loading screen
  setTimeout(function(){
    setStatus('Loading ' + ${JSON.stringify(label)} + '…')
    if(IS_WIN)      show('p2-win')
    else if(IS_MAC) show('p2-mac')
    else if(IS_LIN) show('p2-linux')
  }, BOOT_DUR)

  // Phase 3: Desktop
  setTimeout(function(){
    setStatus('● Running')
    show('p3')
  }, DESK_AT)

})()
</script>
</body>
</html>`
}
