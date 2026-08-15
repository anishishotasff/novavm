import { useCallback } from 'react'
import { useAppStore } from '../store/appStore'

export function useNovaVM() {
  const {
    setVMs, setCapabilities, updateVM, removeVM, addVM,
    setSnapshots, addSnapshot, removeSnapshot, setStats, setError,
  } = useAppStore()

  // ─── Bootstrap ────────────────────────────────────────────────────────────
  const loadAll = useCallback(async () => {
    try {
      const [vms, caps] = await Promise.all([
        window.novavm.vms.list(),
        window.novavm.capabilities.get(),
      ])
      setVMs(vms)
      setCapabilities(caps)
    } catch (err) { setError(String(err)) }
  }, [setVMs, setCapabilities, setError])

  // ─── VM CRUD ──────────────────────────────────────────────────────────────
  const createVM = useCallback(async (config: Parameters<typeof window.novavm.vms.create>[0]) => {
    const vm = await window.novavm.vms.create(config)
    addVM(vm)
    return vm
  }, [addVM])

  const updateVMConfig = useCallback(async (id: string, patch: Parameters<typeof window.novavm.vms.update>[1]) => {
    const vm = await window.novavm.vms.update(id, patch)
    if (vm) updateVM(id, vm)
    return vm
  }, [updateVM])

  const deleteVM = useCallback(async (id: string) => {
    await window.novavm.vms.delete(id)
    removeVM(id)
  }, [removeVM])

  // ─── Lifecycle ────────────────────────────────────────────────────────────
  const startVM = useCallback(async (id: string) => {
    const r = await window.novavm.vms.start(id)
    if (r.success) updateVM(id, { state: 'running' })
    return r
  }, [updateVM])

  const stopVM = useCallback(async (id: string) => {
    const r = await window.novavm.vms.stop(id)
    if (r.success) updateVM(id, { state: 'stopped' })
    return r
  }, [updateVM])

  const forceStopVM = useCallback(async (id: string) => {
    const r = await window.novavm.vms.forceStop(id)
    if (r.success) updateVM(id, { state: 'stopped' })
    return r
  }, [updateVM])

  const pauseVM = useCallback(async (id: string) => {
    const r = await window.novavm.vms.pause(id)
    if (r.success) updateVM(id, { state: 'paused' })
    return r
  }, [updateVM])

  const resumeVM = useCallback(async (id: string) => {
    const r = await window.novavm.vms.resume(id)
    if (r.success) updateVM(id, { state: 'running' })
    return r
  }, [updateVM])

  // ─── Stats ────────────────────────────────────────────────────────────────
  const refreshStats = useCallback(async (id: string) => {
    const s = await window.novavm.vms.stats(id)
    if (s) setStats(id, s)
    return s
  }, [setStats])

  // ─── Snapshots ────────────────────────────────────────────────────────────
  const loadSnapshots = useCallback(async (vmId: string) => {
    const snaps = await window.novavm.snapshots.list(vmId)
    setSnapshots(vmId, snaps)
    return snaps
  }, [setSnapshots])

  const createSnapshot = useCallback(async (vmId: string, name: string, desc: string) => {
    const snap = await window.novavm.snapshots.create(vmId, name, desc)
    addSnapshot(snap)
    return snap
  }, [addSnapshot])

  const restoreSnapshot = useCallback(async (snapId: string, vmId: string) => {
    const r = await window.novavm.snapshots.restore(snapId, vmId)
    if (r.success) updateVM(vmId, { state: 'stopped' })
    return r
  }, [updateVM])

  const deleteSnapshot = useCallback(async (snapId: string, vmId: string) => {
    await window.novavm.snapshots.delete(snapId)
    removeSnapshot(snapId, vmId)
  }, [removeSnapshot])

  // ─── Import / Export ──────────────────────────────────────────────────────
  const exportVM = useCallback(async (id: string) => {
    return window.novavm.vms.export(id)
  }, [])

  const importVM = useCallback(async () => {
    const r = await window.novavm.vms.import()
    if (r.success && r.vm) addVM(r.vm)
    return r
  }, [addVM])

  return {
    loadAll,
    createVM, updateVMConfig, deleteVM,
    startVM, stopVM, forceStopVM, pauseVM, resumeVM,
    refreshStats,
    loadSnapshots, createSnapshot, restoreSnapshot, deleteSnapshot,
    exportVM, importVM,
  }
}
