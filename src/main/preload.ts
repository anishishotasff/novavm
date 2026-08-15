import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('novavm', {
  capabilities: {
    get: () => ipcRenderer.invoke('capabilities:get'),
  },
  vms: {
    list:      ()                         => ipcRenderer.invoke('vms:list'),
    get:       (id: string)               => ipcRenderer.invoke('vms:get', id),
    create:    (config: unknown)          => ipcRenderer.invoke('vms:create', config),
    update:    (id: string, p: unknown)   => ipcRenderer.invoke('vms:update', id, p),
    delete:    (id: string)               => ipcRenderer.invoke('vms:delete', id),
    start:     (id: string)               => ipcRenderer.invoke('vms:start', id),
    stop:      (id: string)               => ipcRenderer.invoke('vms:stop', id),
    forceStop: (id: string)               => ipcRenderer.invoke('vms:forceStop', id),
    pause:     (id: string)               => ipcRenderer.invoke('vms:pause', id),
    resume:    (id: string)               => ipcRenderer.invoke('vms:resume', id),
    openConsole: (id: string)             => ipcRenderer.invoke('vms:openConsole', id),
    stats:     (id: string)               => ipcRenderer.invoke('vms:stats', id),
    export:    (id: string)               => ipcRenderer.invoke('vms:export', id),
    import:    ()                         => ipcRenderer.invoke('vms:import'),
  },
  snapshots: {
    list:    (vmId: string)                                  => ipcRenderer.invoke('snapshots:list', vmId),
    create:  (vmId: string, name: string, desc: string)      => ipcRenderer.invoke('snapshots:create', vmId, name, desc),
    restore: (snapId: string, vmId: string)                  => ipcRenderer.invoke('snapshots:restore', snapId, vmId),
    delete:  (snapId: string)                                => ipcRenderer.invoke('snapshots:delete', snapId),
  },
  iso: {
    detect: (isoPath: string) => ipcRenderer.invoke('iso:detect', isoPath),
  },
  dialog: {
    openIso: () => ipcRenderer.invoke('dialog:openIso'),
  },
})
