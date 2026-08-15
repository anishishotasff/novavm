// ─── OS Family ───────────────────────────────────────────────────────────────

export type OSFamily = 'windows' | 'linux' | 'macos' | 'other'

export type WindowsVersion =
  | 'windows-11' | 'windows-10'
  | 'windows-server-2022' | 'windows-server-2019' | 'windows-other'

export type LinuxDistro =
  | 'ubuntu' | 'debian' | 'fedora' | 'arch'
  | 'linuxmint' | 'kali' | 'opensuse' | 'other-linux'

export type MacOSVersion =
  | 'macos-sonoma' | 'macos-ventura' | 'macos-monterey' | 'macos-other'

export type OtherOS = 'freebsd' | 'netbsd' | 'openbsd' | 'other'

export type GuestOSVersion = WindowsVersion | LinuxDistro | MacOSVersion | OtherOS

// ─── Architecture / Firmware ─────────────────────────────────────────────────

export type Architecture = 'x86_64' | 'arm64' | 'i386'
export type Firmware     = 'uefi' | 'bios'
export type NetworkMode  = 'nat' | 'bridged' | 'host-only' | 'none'

// ─── VM State ────────────────────────────────────────────────────────────────

export type VMState = 'stopped' | 'running' | 'paused' | 'suspended' | 'unsupported' | 'error'

// ─── Config sub-types ────────────────────────────────────────────────────────

export interface SecurityConfig {
  secureBoot: boolean
  vtpm:       boolean
}

export interface StorageConfig {
  sizeGB: number
  path:   string
  type:   'qcow2' | 'vhd' | 'vmdk' | 'raw'
}

export interface NetworkConfig {
  mode:        NetworkMode
  adapterType: 'virtio' | 'e1000' | 'rtl8139'
  macAddress?: string
}

export interface DisplayConfig {
  type:             'vga' | 'virtio-gpu' | 'vmsvga'
  vramMB:           number
  resolutionWidth:  number
  resolutionHeight: number
  is3dAccel?:       boolean
}

// ─── Guest Config (OS-independent) ───────────────────────────────────────────

export interface GuestConfig {
  guestOS:      string
  osFamily:     OSFamily
  osVersion:    GuestOSVersion
  architecture: Architecture
  firmware:     Firmware
  cpuCores:     number
  ramMB:        number
  storage:      StorageConfig
  network:      NetworkConfig
  display:      DisplayConfig
  security:     SecurityConfig
  isoPath?:     string
}

// ─── Snapshot ────────────────────────────────────────────────────────────────

export interface Snapshot {
  id:          string
  vmId:        string
  name:        string
  description: string
  createdAt:   string
  stateAtSnap: VMState
}

// ─── Resource Stats ──────────────────────────────────────────────────────────

export interface VMStats {
  vmId:       string
  cpuPercent: number
  ramMB:      number
  diskReadMB: number
  diskWriteMB:number
  netRxMB:    number
  netTxMB:    number
  timestamp:  number
}

// ─── Virtual Machine ─────────────────────────────────────────────────────────

export interface VirtualMachine {
  id:        string
  name:      string
  state:     VMState
  config:    GuestConfig
  createdAt: string
  updatedAt: string
  notes?:    string
}

// ─── ISO Detection ───────────────────────────────────────────────────────────

export interface IsoDetectionResult {
  detected:         boolean
  osFamily?:        OSFamily
  osVersion?:       GuestOSVersion
  distribution?:    string
  version?:         string
  architecture?:    Architecture
  firmware?:        Firmware
  displayName?:     string
  recommendedConfig?: Partial<GuestConfig>
}

// ─── Capability Manifest ─────────────────────────────────────────────────────

export interface OSCapability {
  supported:   boolean
  reason?:     string
  conditions?: string[]
}

export interface CapabilityManifest {
  hostPlatform:     'win32' | 'darwin' | 'linux'
  hostArchitecture: Architecture
  backendName:      string
  backendAvailable: boolean
  guestOS: {
    windows: OSCapability
    linux:   OSCapability
    macos:   OSCapability
    other:   OSCapability
  }
  features: {
    secureBoot: boolean
    vtpm:       boolean
    uefi:       boolean
    snapshots:  boolean
    import:     boolean
    export:     boolean
  }
  disclaimer: string
}

// ─── Backend Result ───────────────────────────────────────────────────────────

export interface BackendResult {
  success: boolean
  error?:  string
}

export interface IVirtualizationBackend {
  name: string
  isAvailable():                        Promise<boolean>
  getCapabilities():                    Promise<CapabilityManifest>
  createVM(vm: VirtualMachine):         Promise<BackendResult>
  startVM(vm: VirtualMachine):          Promise<BackendResult>
  stopVM(vm: VirtualMachine):           Promise<BackendResult>
  forceStopVM(vm: VirtualMachine):      Promise<BackendResult>
  pauseVM(vm: VirtualMachine):          Promise<BackendResult>
  resumeVM(vm: VirtualMachine):         Promise<BackendResult>
  deleteVM(vm: VirtualMachine):         Promise<BackendResult>
  getStats(vm: VirtualMachine):         Promise<VMStats>
}
