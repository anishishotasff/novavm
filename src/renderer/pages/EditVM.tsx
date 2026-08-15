import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppStore }   from '../store/appStore'
import { useNovaVM }     from '../hooks/useNovaVM'
import type { GuestConfig, Firmware, NetworkMode, Architecture } from '../../shared/types'
import styles from './EditVM.module.css'

export function EditVM() {
  const { id }   = useParams<{ id: string }>()
  const navigate = useNavigate()
  const vm       = useAppStore((s) => s.vms.find((v) => v.id === id))
  const { updateVMConfig } = useNovaVM()

  const [name,    setName]    = useState(vm?.name ?? '')
  const [notes,   setNotes]   = useState(vm?.notes ?? '')
  const [cfg,     setCfg]     = useState<GuestConfig>(vm?.config ? { ...vm.config } : {} as GuestConfig)
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [saved,   setSaved]   = useState(false)

  if (!vm) return (
    <div className={styles.notFound}>
      <p>VM not found.</p>
      <button className={styles.backBtn} onClick={() => navigate('/')}>← Back</button>
    </div>
  )

  const isRunning = vm.state === 'running'

  function set<K extends keyof GuestConfig>(key: K, value: GuestConfig[K]) {
    setCfg((prev: GuestConfig) => ({ ...prev, [key]: value }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!id) return
    setSaving(true); setError(null); setSaved(false)
    try {
      await updateVMConfig(id, { name: name.trim() || vm!.name, notes, config: cfg })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) { setError(String(err)) }
    finally { setSaving(false) }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate(`/vm/${vm.id}`)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 2.5L4.5 7 9 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {vm.name}
        </button>
        <h1 className={styles.title}>Edit Configuration</h1>
        {isRunning && (
          <div className={styles.runningWarning} role="alert">
            VM is running — some settings require a restart to take effect.
          </div>
        )}
      </div>

      {error  && <div className={styles.errorBanner}  role="alert">{error}</div>}
      {saved  && <div className={styles.successBanner} role="status">Configuration saved.</div>}

      <form className={styles.form} onSubmit={handleSave} noValidate>
        {/* ── Identity ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Identity</div>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="edit-name">VM Name</label>
              <input id="edit-name" type="text" value={name}
                onChange={(e) => setName(e.target.value)} placeholder="Virtual machine name" />
            </div>
            <div className={styles.field}>
              <label htmlFor="edit-iso">ISO / Installation Media</label>
              <div className={styles.isoRow}>
                <input id="edit-iso" type="text" value={cfg.isoPath ?? ''}
                  onChange={(e) => set('isoPath', e.target.value || undefined)}
                  placeholder="Path to .iso file (optional)" />
                <button type="button" className={styles.browseBtn}
                  onClick={async () => {
                    const p = await window.novavm.dialog.openIso()
                    if (p) set('isoPath', p)
                  }}>
                  Browse
                </button>
              </div>
            </div>
          </div>
          <div className={`${styles.field} ${styles.fieldFull}`}>
            <label htmlFor="edit-notes">Notes</label>
            <textarea id="edit-notes" value={notes} rows={3}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes about this VM…" />
          </div>
        </div>

        {/* ── CPU & Memory ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>CPU &amp; Memory</div>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="edit-cpu">CPU Cores</label>
              <div className={styles.numRow}>
                <button type="button" className={styles.numBtn}
                  onClick={() => set('cpuCores', Math.max(1, cfg.cpuCores - 1))}>−</button>
                <input id="edit-cpu" type="number" min={1} max={64} value={cfg.cpuCores}
                  onChange={(e) => set('cpuCores', Math.max(1, parseInt(e.target.value) || 1))}
                  className={styles.numInput} />
                <button type="button" className={styles.numBtn}
                  onClick={() => set('cpuCores', Math.min(64, cfg.cpuCores + 1))}>+</button>
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="edit-ram">RAM (MB)</label>
              <div className={styles.numRow}>
                <button type="button" className={styles.numBtn}
                  onClick={() => set('ramMB', Math.max(512, cfg.ramMB - 512))}>−</button>
                <input id="edit-ram" type="number" min={512} max={131072} step={512} value={cfg.ramMB}
                  onChange={(e) => set('ramMB', Math.max(512, parseInt(e.target.value) || 512))}
                  className={styles.numInput} />
                <button type="button" className={styles.numBtn}
                  onClick={() => set('ramMB', Math.min(131072, cfg.ramMB + 512))}>+</button>
              </div>
              <span className={styles.hint}>{cfg.ramMB >= 1024 ? `${(cfg.ramMB/1024).toFixed(cfg.ramMB%1024===0?0:1)} GB` : `${cfg.ramMB} MB`}</span>
            </div>
          </div>
        </div>

        {/* ── Storage ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Storage</div>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="edit-disk">Disk Size (GB)</label>
              <div className={styles.numRow}>
                <button type="button" className={styles.numBtn}
                  onClick={() => set('storage', { ...cfg.storage, sizeGB: Math.max(8, cfg.storage.sizeGB - 10) })}>−</button>
                <input id="edit-disk" type="number" min={8} max={65536} value={cfg.storage.sizeGB}
                  onChange={(e) => set('storage', { ...cfg.storage, sizeGB: Math.max(8, parseInt(e.target.value) || 8) })}
                  className={styles.numInput} />
                <button type="button" className={styles.numBtn}
                  onClick={() => set('storage', { ...cfg.storage, sizeGB: Math.min(65536, cfg.storage.sizeGB + 10) })}>+</button>
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="edit-disk-type">Disk Format</label>
              <select id="edit-disk-type" value={cfg.storage.type}
                onChange={(e) => set('storage', { ...cfg.storage, type: e.target.value as GuestConfig['storage']['type'] })}>
                <option value="qcow2">QCOW2</option>
                <option value="vhd">VHD</option>
                <option value="vmdk">VMDK</option>
                <option value="raw">Raw</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── System ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>System</div>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="edit-arch">Architecture</label>
              <select id="edit-arch" value={cfg.architecture}
                onChange={(e) => set('architecture', e.target.value as Architecture)}>
                <option value="x86_64">x86_64 (64-bit)</option>
                <option value="arm64">ARM64</option>
                <option value="i386">i386 (32-bit)</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="edit-firmware">Firmware</label>
              <select id="edit-firmware" value={cfg.firmware}
                onChange={(e) => set('firmware', e.target.value as Firmware)}>
                <option value="uefi">UEFI</option>
                <option value="bios">BIOS / Legacy</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="edit-net">Network Mode</label>
              <select id="edit-net" value={cfg.network.mode}
                onChange={(e) => set('network', { ...cfg.network, mode: e.target.value as NetworkMode })}>
                <option value="nat">NAT</option>
                <option value="bridged">Bridged</option>
                <option value="host-only">Host-Only</option>
                <option value="none">None</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="edit-adapter">Network Adapter</label>
              <select id="edit-adapter" value={cfg.network.adapterType}
                onChange={(e) => set('network', { ...cfg.network, adapterType: e.target.value as GuestConfig['network']['adapterType'] })}>
                <option value="virtio">VirtIO (recommended)</option>
                <option value="e1000">Intel e1000</option>
                <option value="rtl8139">Realtek RTL8139</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── Security ── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Security</div>
          <div className={styles.toggleList}>
            <label className={styles.toggle}>
              <div className={styles.toggleInfo}>
                <span className={styles.toggleName}>Secure Boot</span>
                <span className={styles.toggleDesc}>Verify bootloader signatures at startup</span>
              </div>
              <div className={`${styles.toggleSwitch} ${cfg.security.secureBoot ? styles.on : ''}`}>
                <input type="checkbox" checked={cfg.security.secureBoot} className="sr-only"
                  onChange={(e) => set('security', { ...cfg.security, secureBoot: e.target.checked })} />
                <span className={styles.knob} />
              </div>
            </label>
            <label className={styles.toggle}>
              <div className={styles.toggleInfo}>
                <span className={styles.toggleName}>Virtual TPM (vTPM)</span>
                <span className={styles.toggleDesc}>Provide a virtual Trusted Platform Module</span>
              </div>
              <div className={`${styles.toggleSwitch} ${cfg.security.vtpm ? styles.on : ''}`}>
                <input type="checkbox" checked={cfg.security.vtpm} className="sr-only"
                  onChange={(e) => set('security', { ...cfg.security, vtpm: e.target.checked })} />
                <span className={styles.knob} />
              </div>
            </label>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className={styles.footer}>
          <button type="button" className={styles.cancelBtn}
            onClick={() => navigate(`/vm/${vm.id}`)}>
            Cancel
          </button>
          <button type="submit" className={styles.saveBtn} disabled={saving}>
            {saving
              ? <><span className={styles.btnSpin} /> Saving…</>
              : <>
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M1.5 7.5l3 3 7-8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Save Changes
                </>
            }
          </button>
        </div>
      </form>
    </div>
  )
}
