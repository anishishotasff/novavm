import os from 'os'
import type { CapabilityManifest, Architecture } from '../../shared/types'

export class CapabilityDetector {
  static getCapabilities(): CapabilityManifest {
    const platform = process.platform as 'win32' | 'darwin' | 'linux'
    const arch = this.mapArch(os.arch())

    const isWindows = platform === 'win32'
    const isMac = platform === 'darwin'
    const isLinux = platform === 'linux'

    // Windows backend: available on Windows hosts
    const windowsSupported = isWindows || isLinux // QEMU can run Windows on Linux too
    // Linux backend: available on Windows (Hyper-V/QEMU), macOS (QEMU), Linux (KVM/QEMU)
    const linuxSupported = true
    // macOS backend: only available on Apple Silicon Macs via Apple Virtualization Framework
    const macosSupported = isMac && arch === 'arm64'

    const macosConditions: string[] = []
    if (!isMac) macosConditions.push('Requires an Apple Mac host computer')
    if (isMac && arch !== 'arm64') macosConditions.push('Requires Apple Silicon (M1/M2/M3) processor')
    if (isMac && arch === 'arm64') macosConditions.push('Apple Virtualization Framework required')

    return {
      hostPlatform: platform,
      hostArchitecture: arch,
      backendName: this.getBackendName(platform),
      backendAvailable: true,
      guestOS: {
        windows: {
          supported: windowsSupported,
          reason: windowsSupported ? undefined : 'Windows virtualization not available on this host',
        },
        linux: {
          supported: linuxSupported,
          reason: undefined,
        },
        macos: {
          supported: macosSupported,
          reason: macosSupported
            ? undefined
            : 'macOS virtualization is only available on Apple Silicon Mac hosts using the Apple Virtualization Framework.',
          conditions: macosConditions.length > 0 ? macosConditions : undefined,
        },
        other: {
          supported: true,
          reason: undefined,
        },
      },
      features: {
        secureBoot: isWindows || isMac,
        vtpm: isWindows,
        uefi: true,
        snapshots: true,
        import: true,
        export: true,
      },
      disclaimer:
        'NovaVM supports multiple operating systems where the host hardware, virtualization backend, guest architecture, and applicable licensing requirements allow it.',
    }
  }

  private static mapArch(nodeArch: string): Architecture {
    if (nodeArch === 'x64') return 'x86_64'
    if (nodeArch === 'arm64') return 'arm64'
    if (nodeArch === 'ia32') return 'i386'
    return 'x86_64'
  }

  private static getBackendName(platform: string): string {
    if (platform === 'win32') return 'Windows Hypervisor Platform (QEMU)'
    if (platform === 'darwin') return 'Apple Virtualization Framework (QEMU)'
    return 'KVM / QEMU'
  }
}
