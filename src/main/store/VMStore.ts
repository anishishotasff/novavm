import fs from 'fs'
import path from 'path'
import { app } from 'electron'
import { v4 as uuidv4 } from 'uuid'
import type { VirtualMachine, GuestConfig, VMState } from '../../shared/types'
import { OS_DISPLAY_NAMES } from '../../shared/osProfiles'
import { CapabilityDetector } from '../capabilities/CapabilityDetector'

function getStorePath(): string {
  return path.join(app.getPath('userData'), 'vms.json')
}

function loadAll(): VirtualMachine[] {
  try {
    return JSON.parse(fs.readFileSync(getStorePath(), 'utf-8')) as VirtualMachine[]
  } catch { return [] }
}

function saveAll(vms: VirtualMachine[]): void {
  const p = getStorePath()
  const dir = path.dirname(p)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(p, JSON.stringify(vms, null, 2), 'utf-8')
}

export class VMStore {
  static list(): VirtualMachine[]               { return loadAll() }
  static get(id: string): VirtualMachine | undefined { return loadAll().find((v) => v.id === id) }

  static create(config: GuestConfig & { name?: string }): VirtualMachine {
    const vms  = loadAll()
    const name = (config as { name?: string }).name
                 || OS_DISPLAY_NAMES[config.osVersion]
                 || config.guestOS
                 || 'New VM'

    // macOS VMs created on non-Apple hosts are marked unsupported
    const caps    = CapabilityDetector.getCapabilities()
    const initial = caps.guestOS[config.osFamily]?.supported ? 'stopped' : 'unsupported'

    const vm: VirtualMachine = {
      id:        uuidv4(),
      name,
      state:     initial as VMState,
      config,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    vms.push(vm)
    saveAll(vms)
    return vm
  }

  static update(id: string, patch: Partial<VirtualMachine>): VirtualMachine | null {
    const vms = loadAll()
    const idx = vms.findIndex((v) => v.id === id)
    if (idx === -1) return null
    vms[idx] = { ...vms[idx], ...patch, id, updatedAt: new Date().toISOString() }
    saveAll(vms)
    return vms[idx]
  }

  static updateState(id: string, state: VMState): VirtualMachine | null {
    return this.update(id, { state })
  }

  static remove(id: string): boolean {
    const vms      = loadAll()
    const filtered = vms.filter((v) => v.id !== id)
    if (filtered.length === vms.length) return false
    saveAll(filtered)
    return true
  }

  /** Export a VM config to JSON string */
  static exportVM(id: string): string | null {
    const vm = this.get(id)
    if (!vm) return null
    const exportData = { ...vm, state: 'stopped' as VMState, exportedAt: new Date().toISOString() }
    return JSON.stringify(exportData, null, 2)
  }

  /** Import a VM from a JSON string — assigns new ID to avoid conflicts */
  static importVM(json: string): VirtualMachine {
    const raw  = JSON.parse(json) as Partial<VirtualMachine>
    const config: GuestConfig & { name?: string } = {
      ...(raw.config as GuestConfig),
      name: raw.name,
    }
    return this.create(config)
  }
}
