import type {
  CapabilityManifest, VirtualMachine, GuestConfig,
  IsoDetectionResult, BackendResult, Snapshot, VMStats,
} from '../../shared/types'

interface NovaVMBridge {
  capabilities: {
    get(): Promise<CapabilityManifest>
  }
  vms: {
    list():                                       Promise<VirtualMachine[]>
    get(id: string):                              Promise<VirtualMachine | null>
    create(config: GuestConfig & { name?: string }): Promise<VirtualMachine>
    update(id: string, patch: Partial<VirtualMachine>): Promise<VirtualMachine | null>
    delete(id: string):                           Promise<boolean>
    start(id: string):                            Promise<BackendResult>
    stop(id: string):                             Promise<BackendResult>
    forceStop(id: string):                        Promise<BackendResult>
    pause(id: string):                            Promise<BackendResult>
    resume(id: string):                           Promise<BackendResult>
    openConsole(id: string):                      Promise<BackendResult>
    stats(id: string):                            Promise<VMStats | null>
    export(id: string):                           Promise<BackendResult & { filePath?: string }>
    import():                                     Promise<BackendResult & { vm?: VirtualMachine }>
  }
  snapshots: {
    list(vmId: string):                                    Promise<Snapshot[]>
    create(vmId: string, name: string, desc: string):      Promise<Snapshot>
    restore(snapId: string, vmId: string):                 Promise<BackendResult & { snapId?: string }>
    delete(snapId: string):                                Promise<boolean>
  }
  iso: {
    detect(isoPath: string): Promise<IsoDetectionResult>
  }
  dialog: {
    openIso(): Promise<string | null>
  }
}

declare global {
  interface Window { novavm: NovaVMBridge }
}
