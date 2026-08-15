# NovaVM

A multi-OS virtualization platform supporting Windows, Linux, macOS, and other guest operating systems through a unified interface.

## Architecture

```
src/
├── shared/               # OS-independent types & OS profiles (shared by main + renderer)
│   ├── types.ts          # GuestConfig, VirtualMachine, CapabilityManifest, etc.
│   └── osProfiles.ts     # Per-OS recommended presets, display names, distro lists
│
├── main/                 # Electron main process
│   ├── main.ts           # App lifecycle + IPC handlers
│   ├── preload.ts        # Context bridge (novavm API)
│   ├── backends/         # Pluggable virtualization backend interface
│   ├── capabilities/     # Host capability detection (per-OS support, features)
│   ├── iso/              # ISO filename-based OS detection
│   └── store/            # JSON-backed VM persistence
│
└── renderer/             # React + TypeScript UI
    ├── App.tsx            # Router
    ├── pages/
    │   ├── Dashboard      # VM library grid
    │   ├── CreateVM       # 3-step wizard: OS → Hardware → Review
    │   ├── VMDetail       # VM controls + config + delete
    │   └── Settings       # Capability report + macOS restrictions
    ├── components/
    │   ├── layout/        # AppShell, Sidebar, TitleBar
    │   ├── ui/            # Button, Badge, OSIcon
    │   └── wizard/        # OSSelector, HardwareForm, ReviewStep
    ├── hooks/             # useNovaVM (IPC bridge + store updates)
    └── store/             # Zustand global state
```

## Guest OS Support

| Guest OS | Support |
|---|---|
| Windows 10 / 11 / Server | Full (UEFI, Secure Boot, vTPM, all virtual hardware) |
| Linux (Ubuntu/Debian/Fedora/Arch/Mint/Kali/openSUSE/Other) | Full with per-distro recommended presets |
| macOS | Available only on Apple Silicon hosts via Apple Virtualization Framework |
| Other (FreeBSD, BSD, etc.) | Generic VM, user-supplied ISO |

NovaVM respects all OS licensing requirements and does not bypass any security mechanisms.

## Development

```bash
# Install dependencies
npm install

# Build renderer
npm run build:renderer

# Build main process
npm run build:main

# Start in development mode (run renderer dev server first)
npm run dev:renderer   # in one terminal
npm run electron       # in another terminal after build
```

## Key Design Decisions

- **OS-independent GuestConfig model** — one config schema for all guest OS types
- **Pluggable backend interface** — Windows Hypervisor Platform, Apple Virtualization Framework, future backends isolated behind `IVirtualizationBackend`
- **Dynamic capability detection** — UI reflects only what the current host actually supports
- **macOS isolation** — macOS backend code is fully isolated; its absence never affects Windows/Linux VM operations
- **No hard-coded distro list** — "Other Linux" / "Other" allow arbitrary compatible ISOs
