import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import { CapabilityDetector } from './capabilities/CapabilityDetector'
import { IsoDetector }        from './iso/IsoDetector'
import { VMStore }            from './store/VMStore'
import { SnapshotStore }      from './store/SnapshotStore'
import { BackendManager }     from './backends/BackendManager'
import { openConsole, closeConsole, focusConsole } from './console/VMConsole'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  const isMac = process.platform === 'darwin'
  mainWindow = new BrowserWindow({
    width:           1280,
    height:          820,
    minWidth:        1024,
    minHeight:       640,
    backgroundColor: '#111318',
    ...(isMac ? { titleBarStyle: 'hiddenInset' } : { frame: true }),
    webPreferences: {
      preload:          path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration:  false,
    },
    show:  false,
    title: 'NovaVM',
  })

  const isDev = process.env.NODE_ENV === 'development'
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => { mainWindow = null })
}

app.whenReady().then(async () => {
  await BackendManager.initialize()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ─── Capabilities ─────────────────────────────────────────────────────────────
ipcMain.handle('capabilities:get', () => CapabilityDetector.getCapabilities())

// ─── VM CRUD ──────────────────────────────────────────────────────────────────
ipcMain.handle('vms:list',   () => VMStore.list())
ipcMain.handle('vms:get',    (_e, id: string) => VMStore.get(id) ?? null)
ipcMain.handle('vms:create', (_e, config: unknown) =>
  VMStore.create(config as Parameters<typeof VMStore.create>[0]))
ipcMain.handle('vms:update', (_e, id: string, patch: unknown) =>
  VMStore.update(id, patch as Parameters<typeof VMStore.update>[1]))
ipcMain.handle('vms:delete', (_e, id: string) => {
  SnapshotStore.removeAllForVM(id)
  return VMStore.remove(id)
})

// ─── VM Lifecycle ─────────────────────────────────────────────────────────────
ipcMain.handle('vms:start', async (_e, id: string) => {
  const vm = VMStore.get(id)
  if (!vm) return { success: false, error: 'VM not found' }
  const result = await BackendManager.startVM(vm)
  if (result.success) {
    // Open the VM console window immediately
    openConsole({
      vmId:     vm.id,
      vmName:   vm.name,
      osFamily: vm.config.osFamily,
      osVersion: vm.config.osVersion,
      cpuCores: vm.config.cpuCores,
      ramMB:    vm.config.ramMB,
      isoPath:  vm.config.isoPath,
    })
  }
  return result
})
ipcMain.handle('vms:stop', async (_e, id: string) => {
  const vm = VMStore.get(id)
  if (!vm) return { success: false, error: 'VM not found' }
  const result = await BackendManager.stopVM(vm)
  if (result.success) closeConsole(id)
  return result
})
ipcMain.handle('vms:forceStop', async (_e, id: string) => {
  const vm = VMStore.get(id)
  if (!vm) return { success: false, error: 'VM not found' }
  const result = await BackendManager.forceStopVM(vm)
  if (result.success) closeConsole(id)
  return result
})
ipcMain.handle('vms:pause', async (_e, id: string) => {
  const vm = VMStore.get(id)
  return vm ? BackendManager.pauseVM(vm) : { success: false, error: 'VM not found' }
})
ipcMain.handle('vms:resume', async (_e, id: string) => {
  const vm = VMStore.get(id)
  if (!vm) return { success: false, error: 'VM not found' }
  const result = await BackendManager.resumeVM(vm)
  if (result.success) {
    // Re-open console if it was closed
    if (!focusConsole(id)) {
      openConsole({
        vmId:     vm.id,
        vmName:   vm.name,
        osFamily: vm.config.osFamily,
        osVersion: vm.config.osVersion,
        cpuCores: vm.config.cpuCores,
        ramMB:    vm.config.ramMB,
        isoPath:  vm.config.isoPath,
      })
    }
  }
  return result
})
ipcMain.handle('vms:openConsole', (_e, id: string) => {
  const vm = VMStore.get(id)
  if (!vm || vm.state !== 'running') return { success: false, error: 'VM is not running' }
  openConsole({
    vmId:     vm.id,
    vmName:   vm.name,
    osFamily: vm.config.osFamily,
    osVersion: vm.config.osVersion,
    cpuCores: vm.config.cpuCores,
    ramMB:    vm.config.ramMB,
    isoPath:  vm.config.isoPath,
  })
  return { success: true }
})
ipcMain.handle('vms:stats', (_e, id: string) => {
  const vm = VMStore.get(id)
  return vm ? BackendManager.getStats(vm) : null
})

// ─── Snapshots ────────────────────────────────────────────────────────────────
ipcMain.handle('snapshots:list',    (_e, vmId: string) => SnapshotStore.listForVM(vmId))
ipcMain.handle('snapshots:create',  (_e, vmId: string, name: string, desc: string) => {
  const vm = VMStore.get(vmId)
  return SnapshotStore.create(vmId, name, desc, vm?.state ?? 'stopped')
})
ipcMain.handle('snapshots:restore', (_e, snapId: string, vmId: string) => {
  // In production: restore hypervisor state. Here we reflect as stopped.
  VMStore.updateState(vmId, 'stopped')
  return { success: true, snapId }
})
ipcMain.handle('snapshots:delete',  (_e, snapId: string) => SnapshotStore.remove(snapId))

// ─── Import / Export ──────────────────────────────────────────────────────────
ipcMain.handle('vms:export', async (_e, id: string) => {
  const json = VMStore.exportVM(id)
  if (!json) return { success: false, error: 'VM not found' }

  const vm = VMStore.get(id)!
  const result = await dialog.showSaveDialog({
    title:           'Export Virtual Machine',
    defaultPath:     `${vm.name.replace(/\s+/g, '_')}.novavm`,
    filters:         [{ name: 'NovaVM Config', extensions: ['novavm', 'json'] }],
    buttonLabel:     'Export',
  })
  if (result.canceled || !result.filePath) return { success: false, error: 'Cancelled' }

  const fs = await import('fs')
  fs.writeFileSync(result.filePath, json, 'utf-8')
  return { success: true, filePath: result.filePath }
})

ipcMain.handle('vms:import', async () => {
  const result = await dialog.showOpenDialog({
    title:       'Import Virtual Machine',
    filters:     [{ name: 'NovaVM Config', extensions: ['novavm', 'json'] }],
    properties:  ['openFile'],
  })
  if (result.canceled || result.filePaths.length === 0) return { success: false, error: 'Cancelled' }

  try {
    const fs   = await import('fs')
    const json = fs.readFileSync(result.filePaths[0], 'utf-8')
    const vm   = VMStore.importVM(json)
    return { success: true, vm }
  } catch (err) {
    return { success: false, error: String(err) }
  }
})

// ─── ISO ──────────────────────────────────────────────────────────────────────
ipcMain.handle('iso:detect', (_e, isoPath: string) => IsoDetector.detect(isoPath))

ipcMain.handle('dialog:openIso', async () => {
  const result = await dialog.showOpenDialog({
    title:      'Select Installation ISO',
    filters:    [{ name: 'Disk Images', extensions: ['iso'] }],
    properties: ['openFile'],
  })
  return result.canceled || !result.filePaths[0] ? null : result.filePaths[0]
})
