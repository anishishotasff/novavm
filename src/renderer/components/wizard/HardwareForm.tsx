import React, { useState } from 'react'
import type { GuestConfig, CapabilityManifest, Firmware, NetworkMode, Architecture } from '../../../shared/types'
import styles from './HardwareForm.module.css'

interface Props {
  config:        GuestConfig
  vmName:        string
  onNameChange:  (name: string) => void
  capabilities:  CapabilityManifest | null
  onBack:        () => void
  onNext:        (config: GuestConfig) => void
}

export function HardwareForm({ config, vmName, onNameChange, capabilities, onBack, onNext }: Props) {
  const [cfg, setCfg] = useState<GuestConfig>({ ...config })

  function set<K extends keyof GuestConfig>(key: K, value: GuestConfig[K]) {
    setCfg((prev: GuestConfig) => ({ ...prev, [key]: value }))
  }

  const supportsSecureBoot = capabilities?.features.secureBoot ?? false
  const supportsVTPM       = capabilities?.features.vtpm       ?? false

  const ramGB = cfg.ramMB / 1024

  return (
    <form
      className={styles.form}
      onSubmit={(e) => { e.preventDefault(); onNext(cfg) }}
      aria-label="Hardware configuration"
      noValidate
    >
      {/* ── VM Name ── */}
      <div className={styles.nameSection}>
        <div className={styles.fieldGroup}>
          <label htmlFor="vm-name">Virtual Machine Name</label>
          <input
            id="vm-name"
            type="text"
            value={vmName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. Ubuntu Dev, Windows 11 Test"
            required
          />
        </div>
      </div>

      {/* ── Hardware grid ── */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Processor &amp; Memory</div>
        <div className={styles.grid}>
          <div className={styles.fieldGroup}>
            <label htmlFor="cpu-cores">CPU Cores</label>
            <div className={styles.numericField}>
              <button type="button" className={styles.numBtn}
                onClick={() => set('cpuCores', Math.max(1, cfg.cpuCores - 1))}>−</button>
              <input
                id="cpu-cores" type="number" min={1} max={64}
                value={cfg.cpuCores}
                onChange={(e) => set('cpuCores', Math.max(1, parseInt(e.target.value) || 1))}
                className={styles.numInput}
              />
              <button type="button" className={styles.numBtn}
                onClick={() => set('cpuCores', Math.min(64, cfg.cpuCores + 1))}>+</button>
            </div>
            <span className={styles.hint}>{cfg.cpuCores === 1 ? '1 virtual core' : `${cfg.cpuCores} virtual cores`}</span>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="ram-mb">Memory (RAM)</label>
            <div className={styles.numericField}>
              <button type="button" className={styles.numBtn}
                onClick={() => set('ramMB', Math.max(512, cfg.ramMB - 512))}>−</button>
              <input
                id="ram-mb" type="number" min={512} max={131072} step={512}
                value={cfg.ramMB}
                onChange={(e) => set('ramMB', Math.max(512, parseInt(e.target.value) || 512))}
                className={styles.numInput}
              />
              <button type="button" className={styles.numBtn}
                onClick={() => set('ramMB', Math.min(131072, cfg.ramMB + 512))}>+</button>
            </div>
            <span className={styles.hint}>{ramGB >= 1 ? `${ramGB.toFixed(ramGB % 1 === 0 ? 0 : 1)} GB` : `${cfg.ramMB} MB`}</span>
          </div>
        </div>
      </div>

      {/* ── Storage ── */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Storage</div>
        <div className={styles.grid}>
          <div className={styles.fieldGroup}>
            <label htmlFor="disk-gb">Disk Size (GB)</label>
            <div className={styles.numericField}>
              <button type="button" className={styles.numBtn}
                onClick={() => set('storage', { ...cfg.storage, sizeGB: Math.max(8, cfg.storage.sizeGB - 10) })}>−</button>
              <input
                id="disk-gb" type="number" min={8} max={65536}
                value={cfg.storage.sizeGB}
                onChange={(e) => set('storage', { ...cfg.storage, sizeGB: Math.max(8, parseInt(e.target.value) || 8) })}
                className={styles.numInput}
              />
              <button type="button" className={styles.numBtn}
                onClick={() => set('storage', { ...cfg.storage, sizeGB: Math.min(65536, cfg.storage.sizeGB + 10) })}>+</button>
            </div>
            <span className={styles.hint}>{cfg.storage.sizeGB} GB virtual disk</span>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="disk-type">Disk Format</label>
            <select id="disk-type" value={cfg.storage.type}
              onChange={(e) => set('storage', { ...cfg.storage, type: e.target.value as GuestConfig['storage']['type'] })}>
              <option value="qcow2">QCOW2 (recommended)</option>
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
          <div className={styles.fieldGroup}>
            <label htmlFor="arch">CPU Architecture</label>
            <select id="arch" value={cfg.architecture}
              onChange={(e) => set('architecture', e.target.value as Architecture)}>
              <option value="x86_64">x86_64 — 64-bit (Intel/AMD)</option>
              <option value="arm64">ARM64 — AArch64</option>
              <option value="i386">i386 — 32-bit (Legacy)</option>
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="firmware">Firmware</label>
            <select id="firmware" value={cfg.firmware}
              onChange={(e) => set('firmware', e.target.value as Firmware)}>
              <option value="uefi">UEFI (recommended)</option>
              <option value="bios">BIOS / Legacy</option>
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="network-mode">Network Mode</label>
            <select id="network-mode" value={cfg.network.mode}
              onChange={(e) => set('network', { ...cfg.network, mode: e.target.value as NetworkMode })}>
              <option value="nat">NAT — Shared host connection</option>
              <option value="bridged">Bridged — Direct network access</option>
              <option value="host-only">Host-Only — Isolated network</option>
              <option value="none">None — No network adapter</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Security ── */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Security</div>
        <div className={styles.securityRow}>
          <label className={`${styles.toggle} ${!supportsSecureBoot ? styles.toggleDisabled : ''}`}>
            <div className={styles.toggleInfo}>
              <span className={styles.toggleName}>Secure Boot</span>
              <span className={styles.toggleDesc}>Verify bootloader signatures at startup</span>
            </div>
            <div className={`${styles.toggleSwitch} ${cfg.security.secureBoot && supportsSecureBoot ? styles.toggleOn : ''}`}>
              <input type="checkbox" checked={cfg.security.secureBoot} disabled={!supportsSecureBoot}
                onChange={(e) => set('security', { ...cfg.security, secureBoot: e.target.checked })}
                className="sr-only" aria-label="Enable Secure Boot" />
              <span className={styles.toggleKnob} />
            </div>
            {!supportsSecureBoot && <span className={styles.unavailBadge}>Not available</span>}
          </label>

          <label className={`${styles.toggle} ${!supportsVTPM ? styles.toggleDisabled : ''}`}>
            <div className={styles.toggleInfo}>
              <span className={styles.toggleName}>Virtual TPM</span>
              <span className={styles.toggleDesc}>Provide a virtual Trusted Platform Module</span>
            </div>
            <div className={`${styles.toggleSwitch} ${cfg.security.vtpm && supportsVTPM ? styles.toggleOn : ''}`}>
              <input type="checkbox" checked={cfg.security.vtpm} disabled={!supportsVTPM}
                onChange={(e) => set('security', { ...cfg.security, vtpm: e.target.checked })}
                className="sr-only" aria-label="Enable Virtual TPM" />
              <span className={styles.toggleKnob} />
            </div>
            {!supportsVTPM && <span className={styles.unavailBadge}>Not available</span>}
          </label>
        </div>
      </div>

      {/* ── Footer ── */}
      <div className={styles.footer}>
        <button type="button" className={styles.backBtn} onClick={onBack}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M8.5 2.5L4 6.5l4.5 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Back
        </button>
        <button type="submit" className={styles.nextBtn}>
          Review Configuration
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M4.5 2.5L9 6.5L4.5 10.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </form>
  )
}
