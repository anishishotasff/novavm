import type { VMStats, VirtualMachine } from '../../shared/types'

/**
 * Simulates VM resource statistics.
 * In production this would read from the hypervisor API (e.g. QEMU QMP, Hyper-V WMI).
 */
export class StatsEngine {
  private static cache = new Map<string, VMStats>()

  static getStats(vm: VirtualMachine): VMStats {
    if (vm.state !== 'running') {
      return this.zeroStats(vm.id)
    }

    const prev = this.cache.get(vm.id)
    const cpuBase  = prev ? prev.cpuPercent : Math.random() * 30
    const cpu      = Math.min(100, Math.max(0, cpuBase + (Math.random() - 0.5) * 10))
    const ramUsed  = Math.floor(vm.config.ramMB * (0.35 + Math.random() * 0.4))
    const diskRead  = parseFloat((Math.random() * 5).toFixed(2))
    const diskWrite = parseFloat((Math.random() * 3).toFixed(2))
    const netRx     = parseFloat((Math.random() * 2).toFixed(2))
    const netTx     = parseFloat((Math.random() * 1).toFixed(2))

    const stats: VMStats = {
      vmId:        vm.id,
      cpuPercent:  parseFloat(cpu.toFixed(1)),
      ramMB:       ramUsed,
      diskReadMB:  diskRead,
      diskWriteMB: diskWrite,
      netRxMB:     netRx,
      netTxMB:     netTx,
      timestamp:   Date.now(),
    }

    this.cache.set(vm.id, stats)
    return stats
  }

  private static zeroStats(vmId: string): VMStats {
    return {
      vmId,
      cpuPercent:  0,
      ramMB:       0,
      diskReadMB:  0,
      diskWriteMB: 0,
      netRxMB:     0,
      netTxMB:     0,
      timestamp:   Date.now(),
    }
  }
}
