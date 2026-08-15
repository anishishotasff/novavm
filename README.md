# NovaVM

A multi-OS virtualization platform that lets you create and manage virtual machines running **Windows**, **Linux**, **macOS**, and other compatible operating systems — all from a single unified interface.

Built with Electron + React + TypeScript.

![NovaVM](https://img.shields.io/badge/NovaVM-v1.0.0-5b7fff?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

---

## Features

| Feature | Description |
|---|---|
| **Multi-OS Support** | Windows, Linux (Ubuntu/Debian/Fedora/Arch/Mint/Kali/openSUSE), macOS, FreeBSD |
| **VM Console** | Live boot animation window — boot log → OS spinner → desktop screen |
| **Snapshots** | Take, restore, and delete VM state snapshots |
| **Resource Monitor** | Live CPU, RAM, Disk I/O, Network sparkline charts |
| **ISO Detection** | Auto-detects OS from ISO filename and pre-fills recommended config |
| **Import / Export** | Export VM configs as `.novavm` files, import on any host |
| **Edit Config** | Change CPU, RAM, disk, network, firmware, security in-place |
| **Capability Detection** | Dynamically shows only what your host actually supports |

## Supported Guest OS

| OS | Support |
|---|---|
| Windows 10 / 11 / Server | ✅ Full — UEFI, Secure Boot, vTPM |
| Ubuntu, Debian, Fedora, Arch, Mint, Kali, openSUSE | ✅ Full — per-distro presets |
| macOS (Sonoma / Ventura / Monterey) | ⚠️ Requires Apple Silicon host (Apple Virtualization Framework) |
| FreeBSD / Other | ✅ Generic VM |

> NovaVM never bypasses OS licensing, activation, or hardware restrictions.

## Architecture

```
src/
├── main/                  # Electron main process
│   ├── backends/          # Pluggable virtualization backend
│   ├── capabilities/      # Host capability detection
│   ├── console/           # VM console window (per-OS boot animation)
│   ├── iso/               # ISO filename-based OS detection
│   ├── stats/             # Live resource stats engine
│   └── store/             # JSON-backed VM + snapshot persistence
│
├── renderer/              # React UI
│   ├── pages/
│   │   ├── Dashboard      # VM library grid
│   │   ├── CreateVM       # 3-step wizard: OS → Hardware → Review
│   │   ├── VMDetail       # Controls + quick-nav + config tabs
│   │   ├── Monitor        # Live sparkline resource monitor
│   │   ├── Snapshots      # Snapshot management
│   │   ├── EditVM         # In-place config editor
│   │   └── Settings       # Capability report + About
│   └── components/
│       ├── layout/        # AppShell, Sidebar, TitleBar
│       ├── ui/            # Button, Badge, OSIcon
│       └── wizard/        # OSSelector, HardwareForm, ReviewStep
│
└── shared/                # Types + OS profiles (shared main ↔ renderer)
```

## Getting Started

```bash
# Install dependencies
npm install

# Build and run
npm run build
npm run electron

# Build Windows installer (.exe)
npm run dist:win
```

## Build Output

| Command | Output |
|---|---|
| `npm run dist:win` | `release/` — NSIS installer + portable EXE |
| `npm run build` | `dist/` — compiled main + renderer |

## Tech Stack

- **Electron** 28 — desktop shell
- **React** 18 + **TypeScript** 5 — UI
- **Vite** 5 — renderer bundler
- **Zustand** — state management
- **electron-builder** — packaging

---

> NovaVM supports multiple operating systems where the host hardware, virtualization backend, guest architecture, and applicable licensing requirements allow it.
