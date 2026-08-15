import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/appStore'
import { useNovaVM }   from '../hooks/useNovaVM'
import { OSIcon }      from '../components/ui/OSIcon'
import { OS_DISPLAY_NAMES, OS_FAMILY_NAMES } from '../../shared/osProfiles'
import styles from './VMDetail.module.css'
import type { VirtualMachine } from '../../shared/types'

function stateInfo(state: VirtualMachine['state']) {
  switch (state) {
    case 'running':     return { label: 'Running',     cls: styles.stateRunning }
    case 'paused':      return { label: 'Paused',      cls: styles.statePaused }
    case 'suspended':   return { label: 'Suspended',   cls: styles.statePaused }
    case 'error':       return { label: 'Error',       cls: styles.stateError }
    case 'unsupported': return { label: 'Unsupported', cls: styles.stateError }
    default:            return { label: 'Powered Off', cls: styles.stateStopped }
  }
}

export function VMDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const vm = useAppStore((s) => s.vms.find((v) => v.id === id))
  const { startVM, stopVM, forceStopVM, pauseVM, resumeVM, deleteVM, exportVM } = useNovaVM()
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'hardware' | 'network' | 'security'>('overview')

  if (!vm) {
    return (
      <div className={styles.notFound}>
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" stroke="var(--border-2)" strokeWidth="2" />
          <path d="M24 14v12M24 32v2" stroke="var(--text-3)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <p className={styles.notFoundText}>Virtual machine not found</p>
        <button className={styles.backBtn} onClick={() => navigate('/')}>← Back to Library</button>
      </div>
    )
  }

  const { config, state } = vm
  const si = stateInfo(state)
  const isRunning  = state === 'running'
  const isPaused   = state === 'paused'
  const isStopped  = state === 'stopped' || state === 'error'
  const isUnsupported = state === 'unsupported'

  async function handleAction(fn: () => Promise<{ success: boolean; error?: string }>) {
    setBusy(true); setActionError(null)
    try {
      const r = await fn()
      if (!r.success) setActionError(r.error ?? 'Operation failed')
    } finally { setBusy(false) }
  }

  async function handleDelete() {
    if (!vm) return
    if (!window.confirm(`Delete "${vm.name}"? This cannot be undone.`)) return
    await deleteVM(vm.id)
    navigate('/')
  }

  const configSections = {
    overview: [
      { label: 'VM Name',       value: vm.name },
      { label: 'OS Family',     value: OS_FAMILY_NAMES[config.osFamily] },
      { label: 'Version',       value: OS_DISPLAY_NAMES[config.osVersion] ?? config.osVersion },
      { label: 'Architecture',  value: config.architecture },
      { label: 'Firmware',      value: config.firmware.toUpperCase() },
      { label: 'Created',       value: new Date(vm.createdAt).toLocaleDateString() },
    ],
    hardware: [
      { label: 'CPU Cores',  value: `${config.cpuCores} vCPU${config.cpuCores !== 1 ? 's' : ''}` },
      { label: 'RAM',        value: config.ramMB >= 1024 ? `${config.ramMB / 1024} GB` : `${config.ramMB} MB` },
      { label: 'Disk Size',  value: `${config.storage.sizeGB} GB` },
      { label: 'Disk Type',  value: config.storage.type.toUpperCase() },
      { label: 'Display',    value: config.display.type },
      { label: 'VRAM',       value: `${config.display.vramMB} MB` },
    ],
    network: [
      { label: 'Mode',     value: config.network.mode.toUpperCase() },
      { label: 'Adapter',  value: config.network.adapterType },
    ],
    security: [
      { label: 'Secure Boot',  value: config.security.secureBoot ? 'Enabled' : 'Disabled' },
      { label: 'Virtual TPM',  value: config.security.vtpm ? 'Enabled' : 'Disabled' },
    ],
  }

  return (
    <div className={styles.page}>
      {/* ── Hero bar ── */}
      <div className={styles.hero}>
        <div className={styles.heroLeft}>
          <div className={styles.heroIcon}>
            <OSIcon family={config.osFamily} size={40} />
          </div>
          <div className={styles.heroInfo}>
            <h1 className={styles.vmName}>{vm.name}</h1>
            <div className={styles.heroMeta}>
              <span className={`${styles.stateBadge} ${si.cls}`}>
                {isRunning && <span className={styles.pulseDot} aria-hidden="true" />}
                {si.label}
              </span>
              <span className={styles.heroDot} aria-hidden="true" />
              <span className={styles.heroSpec}>{OS_DISPLAY_NAMES[config.osVersion] ?? config.osVersion}</span>
              <span className={styles.heroDot} aria-hidden="true" />
              <span className={styles.heroSpec}>{config.cpuCores} CPU · {config.ramMB >= 1024 ? `${config.ramMB / 1024} GB` : `${config.ramMB} MB`} RAM · {config.storage.sizeGB} GB</span>
            </div>
          </div>
        </div>

        {/* ── Power controls ── */}
        <div className={styles.heroActions} role="group" aria-label="VM controls">
          {isUnsupported ? (
            <button className={styles.btnGhost} onClick={() => navigate('/settings')}>
              View Requirements
            </button>
          ) : (
            <>
              {isStopped && (
                <button className={`${styles.powerBtn} ${styles.powerBtnStart}`} disabled={busy}
                  onClick={() => handleAction(() => startVM(vm.id))} aria-label="Start VM">
                  {busy ? <span className={styles.btnSpinner} /> : (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M3 1.5l8 4.5-8 4.5V1.5z" fill="currentColor" />
                    </svg>
                  )}
                  Start
                </button>
              )}
              {isRunning && (
                <>
                  <button className={`${styles.powerBtn} ${styles.powerBtnAccent}`} disabled={busy}
                    onClick={() => window.novavm.vms.openConsole(vm.id)} aria-label="Open VM console">
                    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
                      <rect x="1" y="1.5" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.3"/>
                      <path d="M3.5 6.5l1.5-1.5-1.5-1.5M6.5 6.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M4 11h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                    </svg>
                    Open Console
                  </button>
                  <button className={`${styles.powerBtn} ${styles.powerBtnSecondary}`} disabled={busy}
                    onClick={() => handleAction(() => pauseVM(vm.id))} aria-label="Pause VM">
                    <svg width="11" height="12" viewBox="0 0 11 12" fill="none" aria-hidden="true">
                      <rect x="1.5" y="1" width="3" height="10" rx="1" fill="currentColor"/>
                      <rect x="6.5" y="1" width="3" height="10" rx="1" fill="currentColor"/>
                    </svg>
                    Pause
                  </button>
                  <button className={`${styles.powerBtn} ${styles.powerBtnStop}`} disabled={busy}
                    onClick={() => handleAction(() => stopVM(vm.id))} aria-label="Stop VM">
                    {busy ? <span className={styles.btnSpinner} /> : (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                        <rect x="1" y="1" width="8" height="8" rx="1.5" fill="currentColor"/>
                      </svg>
                    )}
                    Stop
                  </button>
                  <button className={`${styles.powerBtn} ${styles.powerBtnSecondary}`} disabled={busy}
                    onClick={() => handleAction(() => forceStopVM(vm.id))} aria-label="Force stop VM"
                    title="Force stop — immediately terminates the VM">
                    Force Stop
                  </button>
                </>
              )}
              {isPaused && (
                <>
                  <button className={`${styles.powerBtn} ${styles.powerBtnStart}`} disabled={busy}
                    onClick={() => handleAction(() => resumeVM(vm.id))} aria-label="Resume VM">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M3 1.5l8 4.5-8 4.5V1.5z" fill="currentColor" />
                    </svg>
                    Resume
                  </button>
                  <button className={`${styles.powerBtn} ${styles.powerBtnStop}`} disabled={busy}
                    onClick={() => handleAction(() => stopVM(vm.id))} aria-label="Stop VM">
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                      <rect x="1" y="1" width="8" height="8" rx="1.5" fill="currentColor"/>
                    </svg>
                    Stop
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Error banner ── */}
      {actionError && (
        <div className={styles.errorBanner} role="alert">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M7 4v4M7 9.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          {actionError}
        </div>
      )}

      {/* ── Main layout ── */}
      <div className={styles.body}>
        {/* ── Resource summary cards ── */}
        <div className={styles.resourceCards}>
          <div className={styles.resCard}>
            <span className={styles.resIcon} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1" y="4" width="14" height="8" rx="2" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M5 4V2.5M11 4V2.5M5 12v1.5M11 12v1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
            </span>
            <div>
              <div className={styles.resValue}>{config.cpuCores}</div>
              <div className={styles.resLabel}>vCPUs</div>
            </div>
          </div>
          <div className={styles.resCard}>
            <span className={styles.resIcon} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="3" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M5 7h6M5 9.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
            </span>
            <div>
              <div className={styles.resValue}>{config.ramMB >= 1024 ? `${config.ramMB / 1024}` : config.ramMB}</div>
              <div className={styles.resLabel}>{config.ramMB >= 1024 ? 'GB RAM' : 'MB RAM'}</div>
            </div>
          </div>
          <div className={styles.resCard}>
            <span className={styles.resIcon} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3"/>
                <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2"/>
              </svg>
            </span>
            <div>
              <div className={styles.resValue}>{config.storage.sizeGB}</div>
              <div className={styles.resLabel}>GB Disk</div>
            </div>
          </div>
          <div className={styles.resCard}>
            <span className={styles.resIcon} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="5" width="12" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M5 8h6M2 8.5h12" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1.5" opacity=".5"/>
              </svg>
            </span>
            <div>
              <div className={styles.resValue}>{config.firmware.toUpperCase()}</div>
              <div className={styles.resLabel}>Firmware</div>
            </div>
          </div>
        </div>

        {/* ── Quick-nav row ── */}
        <div className={styles.quickNav} role="navigation" aria-label="VM sections">
          <button className={styles.quickNavBtn} onClick={() => navigate(`/vm/${vm.id}/monitor`)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <rect x="1" y="1" width="12" height="9" rx="2" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M3.5 8L5 5.5l2 2 1.5-3L10.5 8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Monitor
          </button>
          <button className={styles.quickNavBtn} onClick={() => navigate(`/vm/${vm.id}/snapshots`)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M7 4v3l2 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Snapshots
          </button>
          <button className={styles.quickNavBtn} onClick={() => navigate(`/vm/${vm.id}/edit`)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M9.5 2.5l2 2L5 11H3v-2l6.5-6.5z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Edit Config
          </button>
          <button className={styles.quickNavBtn} onClick={() => exportVM(vm.id)}
            aria-label="Export VM configuration">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M7 1v8M4.5 5.5L7 8l2.5-2.5M2 11h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Export
          </button>
        </div>

        {/* ── Tab panel ── */}
        <div className={styles.tabPanel}>
          <nav className={styles.tabs} role="tablist" aria-label="VM configuration sections">
            {(['overview','hardware','network','security'] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>

          <div className={styles.tabContent} role="tabpanel">
            {configSections[activeTab].length === 0 ? (
              <p className={styles.tabEmpty}>No information available.</p>
            ) : (
              <dl className={styles.propList}>
                {configSections[activeTab].map(({ label, value }) => (
                  <div key={label} className={styles.propRow}>
                    <dt className={styles.propKey}>{label}</dt>
                    <dd className={styles.propVal}>{value}</dd>
                  </div>
                ))}
                {activeTab === 'overview' && config.isoPath && (
                  <div className={styles.propRow}>
                    <dt className={styles.propKey}>ISO</dt>
                    <dd className={`${styles.propVal} ${styles.propMono}`}>{config.isoPath}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </div>

        {/* ── Danger zone ── */}
        <div className={styles.dangerZone}>
          <div className={styles.dangerLeft}>
            <div className={styles.dangerTitle}>Delete Virtual Machine</div>
            <div className={styles.dangerDesc}>Remove this VM permanently. Disk images on the host filesystem are not deleted.</div>
          </div>
          <button
            className={styles.deleteBtn}
            onClick={handleDelete}
            aria-label={`Delete ${vm.name}`}
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
              <path d="M1.5 3.5h10M5 3.5V2.5h3v1M4.5 3.5l.6 7.5h3.8l.6-7.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Delete VM
          </button>
        </div>
      </div>
    </div>
  )
}
