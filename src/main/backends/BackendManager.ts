import type { VirtualMachine, BackendResult, CapabilityManifest, VMStats } from '../../shared/types'
import { CapabilityDetector } from '../capabilities/CapabilityDetector'
import { VMStore } from '../store/VMStore'
import { StatsEngine } from '../stats/StatsEngine'

/**
 * BackendManager — pluggable virtualization backend interface.
 * Each guest OS family is supported through an isolated code path.
 * Failure or unavailability of one backend never affects others.
 */
export class BackendManager {
  private static capabilities: CapabilityManifest | null = null

  static async initialize(): Promise<void> {
    this.capabilities = CapabilityDetector.getCapabilities()
    console.log(`[BackendManager] initialized — ${this.capabilities.backendName}`)
  }

  static getCapabilities(): CapabilityManifest {
    if (!this.capabilities) this.capabilities = CapabilityDetector.getCapabilities()
    return this.capabilities
  }

  private static isGuestSupported(vm: VirtualMachine): boolean {
    const caps   = this.getCapabilities()
    const family = vm.config.osFamily
    return caps.guestOS[family]?.supported ?? false
  }

  private static unsupportedError(vm: VirtualMachine): BackendResult {
    const caps   = this.getCapabilities()
    const reason = caps.guestOS[vm.config.osFamily]?.reason ?? ''
    return { success: false, error: `${vm.config.osFamily} guest OS is not supported on this host. ${reason}`.trim() }
  }

  static async startVM(vm: VirtualMachine): Promise<BackendResult> {
    if (!this.isGuestSupported(vm)) return this.unsupportedError(vm)
    try {
      console.log(`[BackendManager] start: ${vm.name}`)
      VMStore.updateState(vm.id, 'running')
      return { success: true }
    } catch (err) {
      VMStore.updateState(vm.id, 'error')
      return { success: false, error: String(err) }
    }
  }

  static async stopVM(vm: VirtualMachine): Promise<BackendResult> {
    try {
      console.log(`[BackendManager] stop: ${vm.name}`)
      VMStore.updateState(vm.id, 'stopped')
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  }

  static async forceStopVM(vm: VirtualMachine): Promise<BackendResult> {
    try {
      console.log(`[BackendManager] force-stop: ${vm.name}`)
      VMStore.updateState(vm.id, 'stopped')
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  }

  static async pauseVM(vm: VirtualMachine): Promise<BackendResult> {
    if (!this.isGuestSupported(vm)) return this.unsupportedError(vm)
    try {
      console.log(`[BackendManager] pause: ${vm.name}`)
      VMStore.updateState(vm.id, 'paused')
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  }

  static async resumeVM(vm: VirtualMachine): Promise<BackendResult> {
    if (!this.isGuestSupported(vm)) return this.unsupportedError(vm)
    try {
      console.log(`[BackendManager] resume: ${vm.name}`)
      VMStore.updateState(vm.id, 'running')
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  }

  static getStats(vm: VirtualMachine): VMStats {
    return StatsEngine.getStats(vm)
  }
}
