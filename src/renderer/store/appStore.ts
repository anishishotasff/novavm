import { create } from 'zustand'
import type { VirtualMachine, CapabilityManifest, Snapshot, VMStats } from '../../shared/types'

interface AppState {
  vms:          VirtualMachine[]
  capabilities: CapabilityManifest | null
  snapshots:    Record<string, Snapshot[]>   // keyed by vmId
  stats:        Record<string, VMStats>      // keyed by vmId
  loading:      boolean
  error:        string | null

  setVMs:          (vms: VirtualMachine[]) => void
  addVM:           (vm: VirtualMachine)    => void
  updateVM:        (id: string, patch: Partial<VirtualMachine>) => void
  removeVM:        (id: string)            => void
  setCapabilities: (caps: CapabilityManifest) => void
  setSnapshots:    (vmId: string, snaps: Snapshot[]) => void
  addSnapshot:     (snap: Snapshot)        => void
  removeSnapshot:  (snapId: string, vmId: string) => void
  setStats:        (vmId: string, stats: VMStats)  => void
  setLoading:      (v: boolean)            => void
  setError:        (msg: string | null)    => void
}

export const useAppStore = create<AppState>((set) => ({
  vms:          [],
  capabilities: null,
  snapshots:    {},
  stats:        {},
  loading:      false,
  error:        null,

  setVMs:          (vms)          => set({ vms }),
  addVM:           (vm)           => set((s) => ({ vms: [...s.vms, vm] })),
  updateVM:        (id, patch)    => set((s) => ({ vms: s.vms.map((v) => v.id === id ? { ...v, ...patch } : v) })),
  removeVM:        (id)           => set((s) => ({ vms: s.vms.filter((v) => v.id !== id) })),
  setCapabilities: (capabilities) => set({ capabilities }),
  setSnapshots:    (vmId, snaps)  => set((s) => ({ snapshots: { ...s.snapshots, [vmId]: snaps } })),
  addSnapshot:     (snap)         => set((s) => ({
    snapshots: {
      ...s.snapshots,
      [snap.vmId]: [...(s.snapshots[snap.vmId] ?? []), snap],
    },
  })),
  removeSnapshot:  (snapId, vmId) => set((s) => ({
    snapshots: {
      ...s.snapshots,
      [vmId]: (s.snapshots[vmId] ?? []).filter((sn) => sn.id !== snapId),
    },
  })),
  setStats:   (vmId, stats) => set((s) => ({ stats: { ...s.stats, [vmId]: stats } })),
  setLoading: (loading)     => set({ loading }),
  setError:   (error)       => set({ error }),
}))
