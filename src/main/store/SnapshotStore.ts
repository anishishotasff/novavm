import fs from 'fs'
import path from 'path'
import { app } from 'electron'
import { v4 as uuidv4 } from 'uuid'
import type { Snapshot, VMState } from '../../shared/types'

function getPath(): string {
  return path.join(app.getPath('userData'), 'snapshots.json')
}

function loadAll(): Snapshot[] {
  try { return JSON.parse(fs.readFileSync(getPath(), 'utf-8')) as Snapshot[] }
  catch { return [] }
}

function saveAll(snaps: Snapshot[]): void {
  const p = getPath()
  if (!fs.existsSync(path.dirname(p))) fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, JSON.stringify(snaps, null, 2), 'utf-8')
}

export class SnapshotStore {
  static listForVM(vmId: string): Snapshot[] {
    return loadAll().filter((s) => s.vmId === vmId)
  }

  static create(vmId: string, name: string, description: string, state: VMState): Snapshot {
    const all = loadAll()
    const snap: Snapshot = {
      id: uuidv4(),
      vmId,
      name,
      description,
      createdAt: new Date().toISOString(),
      stateAtSnap: state,
    }
    all.push(snap)
    saveAll(all)
    return snap
  }

  static remove(id: string): boolean {
    const all = loadAll()
    const next = all.filter((s) => s.id !== id)
    if (next.length === all.length) return false
    saveAll(next)
    return true
  }

  static removeAllForVM(vmId: string): void {
    saveAll(loadAll().filter((s) => s.vmId !== vmId))
  }
}
