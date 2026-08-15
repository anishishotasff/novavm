import fs from 'fs'
import path from 'path'
import type { IsoDetectionResult, OSFamily, GuestOSVersion, Architecture, Firmware } from '../../shared/types'
import { OS_PRESETS, GENERIC_PRESET } from '../../shared/osProfiles'

interface IsoSignature {
  osFamily: OSFamily
  osVersion: GuestOSVersion
  distribution: string
  version: string
  architecture: Architecture
  firmware: Firmware
  displayName: string
}

// Known ISO filename / label patterns for detection
const ISO_PATTERNS: Array<{ pattern: RegExp; result: Omit<IsoSignature, 'architecture'> }> = [
  // Windows 11
  {
    pattern: /win(dows)?[_\s\-.]?11/i,
    result: { osFamily: 'windows', osVersion: 'windows-11', distribution: 'Windows', version: '11', firmware: 'uefi', displayName: 'Windows 11' },
  },
  // Windows 10
  {
    pattern: /win(dows)?[_\s\-.]?10/i,
    result: { osFamily: 'windows', osVersion: 'windows-10', distribution: 'Windows', version: '10', firmware: 'uefi', displayName: 'Windows 10' },
  },
  // Windows Server 2022
  {
    pattern: /win(dows)?[_\s\-.]?server[_\s\-.]?2022/i,
    result: { osFamily: 'windows', osVersion: 'windows-server-2022', distribution: 'Windows Server', version: '2022', firmware: 'uefi', displayName: 'Windows Server 2022' },
  },
  // Windows Server 2019
  {
    pattern: /win(dows)?[_\s\-.]?server[_\s\-.]?2019/i,
    result: { osFamily: 'windows', osVersion: 'windows-server-2019', distribution: 'Windows Server', version: '2019', firmware: 'uefi', displayName: 'Windows Server 2019' },
  },
  // Ubuntu
  {
    pattern: /ubuntu[_\s\-.]?(\d{2}[\._]\d{2})/i,
    result: { osFamily: 'linux', osVersion: 'ubuntu', distribution: 'Ubuntu', version: '', firmware: 'uefi', displayName: 'Ubuntu' },
  },
  {
    pattern: /ubuntu/i,
    result: { osFamily: 'linux', osVersion: 'ubuntu', distribution: 'Ubuntu', version: '', firmware: 'uefi', displayName: 'Ubuntu' },
  },
  // Debian
  {
    pattern: /debian/i,
    result: { osFamily: 'linux', osVersion: 'debian', distribution: 'Debian', version: '', firmware: 'uefi', displayName: 'Debian GNU/Linux' },
  },
  // Fedora
  {
    pattern: /fedora/i,
    result: { osFamily: 'linux', osVersion: 'fedora', distribution: 'Fedora', version: '', firmware: 'uefi', displayName: 'Fedora' },
  },
  // Arch Linux
  {
    pattern: /arch(linux)?/i,
    result: { osFamily: 'linux', osVersion: 'arch', distribution: 'Arch Linux', version: '', firmware: 'uefi', displayName: 'Arch Linux' },
  },
  // Linux Mint
  {
    pattern: /linuxmint|linux[_\s\-.]?mint/i,
    result: { osFamily: 'linux', osVersion: 'linuxmint', distribution: 'Linux Mint', version: '', firmware: 'uefi', displayName: 'Linux Mint' },
  },
  // Kali Linux
  {
    pattern: /kali/i,
    result: { osFamily: 'linux', osVersion: 'kali', distribution: 'Kali Linux', version: '', firmware: 'uefi', displayName: 'Kali Linux' },
  },
  // openSUSE
  {
    pattern: /opensuse|open[_\s\-.]?suse/i,
    result: { osFamily: 'linux', osVersion: 'opensuse', distribution: 'openSUSE', version: '', firmware: 'uefi', displayName: 'openSUSE' },
  },
  // FreeBSD
  {
    pattern: /freebsd/i,
    result: { osFamily: 'other', osVersion: 'freebsd', distribution: 'FreeBSD', version: '', firmware: 'uefi', displayName: 'FreeBSD' },
  },
  // macOS / macOS Sonoma
  {
    pattern: /sonoma/i,
    result: { osFamily: 'macos', osVersion: 'macos-sonoma', distribution: 'macOS', version: 'Sonoma', firmware: 'uefi', displayName: 'macOS Sonoma' },
  },
  {
    pattern: /ventura/i,
    result: { osFamily: 'macos', osVersion: 'macos-ventura', distribution: 'macOS', version: 'Ventura', firmware: 'uefi', displayName: 'macOS Ventura' },
  },
  {
    pattern: /monterey/i,
    result: { osFamily: 'macos', osVersion: 'macos-monterey', distribution: 'macOS', version: 'Monterey', firmware: 'uefi', displayName: 'macOS Monterey' },
  },
]

export class IsoDetector {
  static async detect(isoPath: string): Promise<IsoDetectionResult> {
    if (!isoPath || !fs.existsSync(isoPath)) {
      return { detected: false }
    }

    const filename = path.basename(isoPath)

    // Try to extract a version number from ubuntu filenames like ubuntu-24.04-...
    let versionMatch = ''
    const ubuntuVer = filename.match(/ubuntu[_\s\-.]?(\d{2}[._]\d{2})/i)
    if (ubuntuVer) versionMatch = ubuntuVer[1].replace('_', '.')

    for (const sig of ISO_PATTERNS) {
      if (sig.pattern.test(filename)) {
        const architecture = this.detectArchFromFilename(filename)
        const version = versionMatch || sig.result.version
        const displayName = version ? `${sig.result.displayName} ${version}` : sig.result.displayName
        const preset = OS_PRESETS[sig.result.osVersion] ?? GENERIC_PRESET

        return {
          detected: true,
          osFamily: sig.result.osFamily,
          osVersion: sig.result.osVersion,
          distribution: sig.result.distribution,
          version,
          architecture,
          firmware: sig.result.firmware,
          displayName,
          recommendedConfig: {
            osFamily: sig.result.osFamily,
            osVersion: sig.result.osVersion,
            architecture,
            firmware: sig.result.firmware,
            cpuCores: preset.cpuCores,
            ramMB: preset.ramMB,
            storage: {
              sizeGB: preset.storageSizeGB,
              path: '',
              type: 'qcow2',
            },
            network: {
              mode: preset.networkMode,
              adapterType: 'virtio',
            },
          },
        }
      }
    }

    // No pattern matched — unknown ISO
    return { detected: false }
  }

  private static detectArchFromFilename(filename: string): Architecture {
    if (/aarch64|arm64/i.test(filename)) return 'arm64'
    if (/i386|i686|x86(?!_64)/i.test(filename)) return 'i386'
    return 'x86_64'
  }
}
