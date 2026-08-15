import type { GuestConfig, OSFamily, GuestOSVersion, LinuxDistro, WindowsVersion } from './types'

// ─── OS Display Names ────────────────────────────────────────────────────────

export const OS_DISPLAY_NAMES: Record<string, string> = {
  // Windows
  'windows-11': 'Windows 11',
  'windows-10': 'Windows 10',
  'windows-server-2022': 'Windows Server 2022',
  'windows-server-2019': 'Windows Server 2019',
  'windows-other': 'Windows (Other)',
  // Linux
  ubuntu: 'Ubuntu',
  debian: 'Debian',
  fedora: 'Fedora',
  arch: 'Arch Linux',
  linuxmint: 'Linux Mint',
  kali: 'Kali Linux',
  opensuse: 'openSUSE',
  'other-linux': 'Other Linux',
  // macOS
  'macos-sonoma': 'macOS Sonoma',
  'macos-ventura': 'macOS Ventura',
  'macos-monterey': 'macOS Monterey',
  'macos-other': 'macOS (Other)',
  // Other
  freebsd: 'FreeBSD',
  netbsd: 'NetBSD',
  openbsd: 'OpenBSD',
  other: 'Other OS',
}

// ─── OS Family Display Names ─────────────────────────────────────────────────

export const OS_FAMILY_NAMES: Record<OSFamily, string> = {
  windows: 'Windows',
  linux: 'Linux',
  macos: 'macOS',
  other: 'Other',
}

// ─── Default Configurations Per OS Version ───────────────────────────────────

type PartialHW = Pick<GuestConfig, 'cpuCores' | 'ramMB' | 'firmware'> & {
  storageSizeGB: number
  networkMode: 'nat' | 'bridged' | 'host-only' | 'none'
}

export const OS_PRESETS: Partial<Record<GuestOSVersion, PartialHW>> = {
  // ─── Windows ───────────────────────────────────────────────────────────────
  'windows-11': {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 80,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'windows-10': {
    cpuCores: 2,
    ramMB: 4096,
    storageSizeGB: 60,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'windows-server-2022': {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 80,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'windows-server-2019': {
    cpuCores: 4,
    ramMB: 4096,
    storageSizeGB: 60,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'windows-other': {
    cpuCores: 2,
    ramMB: 4096,
    storageSizeGB: 64,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  // ─── Linux ─────────────────────────────────────────────────────────────────
  ubuntu: {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 50,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  debian: {
    cpuCores: 2,
    ramMB: 4096,
    storageSizeGB: 30,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  fedora: {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 50,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  arch: {
    cpuCores: 2,
    ramMB: 4096,
    storageSizeGB: 30,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  linuxmint: {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 50,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  kali: {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 80,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  opensuse: {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 50,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'other-linux': {
    cpuCores: 2,
    ramMB: 4096,
    storageSizeGB: 30,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  // ─── macOS ─────────────────────────────────────────────────────────────────
  'macos-sonoma': {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 80,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'macos-ventura': {
    cpuCores: 4,
    ramMB: 8192,
    storageSizeGB: 60,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'macos-monterey': {
    cpuCores: 4,
    ramMB: 4096,
    storageSizeGB: 50,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  'macos-other': {
    cpuCores: 4,
    ramMB: 4096,
    storageSizeGB: 50,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  // ─── Other ─────────────────────────────────────────────────────────────────
  freebsd: {
    cpuCores: 2,
    ramMB: 2048,
    storageSizeGB: 20,
    firmware: 'uefi',
    networkMode: 'nat',
  },
  other: {
    cpuCores: 2,
    ramMB: 2048,
    storageSizeGB: 20,
    firmware: 'uefi',
    networkMode: 'nat',
  },
}

// ─── Generic Fallback Preset ─────────────────────────────────────────────────

export const GENERIC_PRESET: PartialHW = {
  cpuCores: 2,
  ramMB: 4096,
  storageSizeGB: 30,
  firmware: 'uefi',
  networkMode: 'nat',
}

// ─── Linux Distros List ──────────────────────────────────────────────────────

export const LINUX_DISTROS: Array<{ id: LinuxDistro; label: string; description: string }> = [
  { id: 'ubuntu', label: 'Ubuntu', description: 'Ubuntu Desktop / Server' },
  { id: 'debian', label: 'Debian', description: 'Debian GNU/Linux' },
  { id: 'fedora', label: 'Fedora', description: 'Fedora Workstation / Server' },
  { id: 'arch', label: 'Arch Linux', description: 'Arch Linux (rolling release)' },
  { id: 'linuxmint', label: 'Linux Mint', description: 'Linux Mint Desktop' },
  { id: 'kali', label: 'Kali Linux', description: 'Kali Linux (security & pentesting)' },
  { id: 'opensuse', label: 'openSUSE', description: 'openSUSE Leap / Tumbleweed' },
  { id: 'other-linux', label: 'Other Linux', description: 'Any compatible Linux distribution' },
]

// ─── Windows Versions List ───────────────────────────────────────────────────

export const WINDOWS_VERSIONS: Array<{ id: WindowsVersion; label: string; description: string }> = [
  { id: 'windows-11', label: 'Windows 11', description: 'Windows 11 Home / Pro / Enterprise' },
  { id: 'windows-10', label: 'Windows 10', description: 'Windows 10 Home / Pro / Enterprise' },
  { id: 'windows-server-2022', label: 'Windows Server 2022', description: 'Windows Server 2022' },
  { id: 'windows-server-2019', label: 'Windows Server 2019', description: 'Windows Server 2019' },
  { id: 'windows-other', label: 'Other Windows', description: 'Other Windows version' },
]
