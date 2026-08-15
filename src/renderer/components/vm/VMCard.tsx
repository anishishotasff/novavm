import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { VirtualMachine } from '../../../shared/types'
import { OSIcon } from '../ui/OSIcon'
import { useNovaVM } from '../../hooks/useNovaVM'
import styles from './VMCard.module.css'

interface Props { vm: VirtualMachine }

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

function PlayIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
      <path d="M2.5 1.5l7 4-7 4V1.5z" fill="currentColor" />
    </svg>
  )
}
function StopIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
      <rect x="1.5" y="1.5" width="7" height="7" rx="1" fill="currentColor" />
    </svg>
  )
}
function PauseIcon() {
  return (
    <svg width="10" height="11" viewBox="0 0 10 11" fill="none">
      <rect x="1.5" y="1" width="2.5" height="9" rx="1" fill="currentColor" />
      <rect x="6" y="1" width="2.5" height="9" rx="1" fill="currentColor" />
    </svg>
  )
}

export function VMCard({ vm }: Props) {
  const navigate = useNavigate()
  const { startVM, stopVM, pauseVM, resumeVM, deleteVM } = useNovaVM()
  const [busy, setBusy] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  const { config, state } = vm
  const si = stateInfo(state)
  const isUnsupported = state === 'unsupported'
  const isRunning  = state === 'running'
  const isPaused   = state === 'paused'
  const isStopped  = state === 'stopped' || state === 'error'

  async function act(fn: () => Promise<unknown>) {
    setBusy(true)
    try { await fn() } finally { setBusy(false) }
  }

  return (
    <article
      className={`${styles.card} ${isRunning ? styles.cardRunning : ''} ${isUnsupported ? styles.cardUnsupported : ''}`}
      aria-label={`VM: ${vm.name}`}
    >
      {/* ── Header strip ── */}
      <div className={styles.cardHeader}>
        <div className={styles.osRow}>
          <OSIcon family={config.osFamily} size={28} />
          <div className={styles.nameBlock}>
            <h3 className={styles.vmName}>{vm.name}</h3>
            <div className={styles.osLabel}>
              {config.osFamily.charAt(0).toUpperCase() + config.osFamily.slice(1)}
              {config.architecture && <> · {config.architecture}</>}
            </div>
          </div>
        </div>

        {/* State badge */}
        <div className={`${styles.stateBadge} ${si.cls}`}>
          {isRunning && <span className={styles.pulseDot} aria-hidden="true" />}
          {si.label}
        </div>
      </div>

      {/* ── Spec grid ── */}
      {!isUnsupported ? (
        <div className={styles.specs}>
          <div className={styles.specItem}>
            <span className={styles.specIcon} aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <rect x="1" y="3" width="10" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M4 3V1.5M8 3V1.5M4 9v1.5M8 9v1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </span>
            <span className={styles.specVal}>{config.cpuCores} CPU</span>
          </div>
          <div className={styles.specItem}>
            <span className={styles.specIcon} aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <rect x="1.5" y="2" width="9" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M4 5.5h4M4 7.5h2.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
              </svg>
            </span>
            <span className={styles.specVal}>
              {config.ramMB >= 1024 ? `${config.ramMB / 1024} GB` : `${config.ramMB} MB`} RAM
            </span>
          </div>
          <div className={styles.specItem}>
            <span className={styles.specIcon} aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.2" />
                <circle cx="6" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.1" />
              </svg>
            </span>
            <span className={styles.specVal}>{config.storage.sizeGB} GB</span>
          </div>
          <div className={styles.specItem}>
            <span className={styles.specIcon} aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <rect x="1" y="3.5" width="10" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
                <path d="M1 6h10" stroke="currentColor" strokeWidth="1" strokeDasharray="1.5 1.5" />
              </svg>
            </span>
            <span className={styles.specVal}>{config.firmware.toUpperCase()}</span>
          </div>
        </div>
      ) : (
        <div className={styles.unsupportedBanner} role="note">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
            <path d="M7 4.5v3M7 9.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          Not supported on this host
        </div>
      )}

      {/* ── Action bar ── */}
      <div className={styles.actions}>
        {isUnsupported ? (
          <button
            className={styles.btnGhost}
            onClick={() => navigate('/settings')}
          >
            View Requirements
          </button>
        ) : (
          <div className={styles.controlBtns}>
            {isStopped && (
              <button
                className={`${styles.ctrlBtn} ${styles.btnStart}`}
                disabled={busy}
                onClick={() => act(() => startVM(vm.id))}
                title="Start"
                aria-label={`Start ${vm.name}`}
              >
                {busy ? <span className={styles.microSpin} /> : <PlayIcon />}
                Start
              </button>
            )}
            {isRunning && (
              <>
                <button
                  className={`${styles.ctrlBtn} ${styles.btnConsole}`}
                  disabled={busy}
                  onClick={() => window.novavm.vms.openConsole(vm.id)}
                  title="Open Console"
                  aria-label={`Open console for ${vm.name}`}
                >
                  <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                    <rect x="1" y="1" width="9" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M2.5 5l1.2-1.2L2.5 2.8M4.5 5h3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Console
                </button>
                <button
                  className={`${styles.ctrlBtn} ${styles.btnPause}`}
                  disabled={busy}
                  onClick={() => act(() => pauseVM(vm.id))}
                  title="Pause"
                  aria-label={`Pause ${vm.name}`}
                >
                  <PauseIcon />
                </button>
                <button
                  className={`${styles.ctrlBtn} ${styles.btnStop}`}
                  disabled={busy}
                  onClick={() => act(() => stopVM(vm.id))}
                  title="Stop"
                  aria-label={`Stop ${vm.name}`}
                >
                  {busy ? <span className={styles.microSpin} /> : <StopIcon />}
                  Stop
                </button>
              </>
            )}
            {isPaused && (
              <>
                <button
                  className={`${styles.ctrlBtn} ${styles.btnStart}`}
                  disabled={busy}
                  onClick={() => act(() => resumeVM(vm.id))}
                  title="Resume"
                  aria-label={`Resume ${vm.name}`}
                >
                  <PlayIcon />
                  Resume
                </button>
                <button
                  className={`${styles.ctrlBtn} ${styles.btnStop}`}
                  disabled={busy}
                  onClick={() => act(() => stopVM(vm.id))}
                  title="Stop"
                  aria-label={`Stop ${vm.name}`}
                >
                  <StopIcon />
                </button>
              </>
            )}
          </div>
        )}

        <div className={styles.rightActions}>
          <button
            className={styles.iconBtn}
            onClick={() => navigate(`/vm/${vm.id}`)}
            title="Settings"
            aria-label={`Settings for ${vm.name}`}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.3" />
              <path d="M7 1.5v1.2M7 11.3v1.2M1.5 7h1.2M11.3 7h1.2M3.1 3.1l.85.85M10.05 10.05l.85.85M10.9 3.1l-.85.85M4.15 10.05l-.85.85" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>

          {/* ── Context menu ── */}
          <div className={styles.menuWrapper}>
            <button
              className={styles.iconBtn}
              onClick={() => setShowMenu((v) => !v)}
              onBlur={() => setTimeout(() => setShowMenu(false), 150)}
              title="More actions"
              aria-label="More actions"
              aria-expanded={showMenu}
              aria-haspopup="menu"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="3" r="1" fill="currentColor" />
                <circle cx="7" cy="7" r="1" fill="currentColor" />
                <circle cx="7" cy="11" r="1" fill="currentColor" />
              </svg>
            </button>
            {showMenu && (
              <div className={styles.contextMenu} role="menu">
                <button
                  className={`${styles.contextItem} ${styles.contextDanger}`}
                  role="menuitem"
                  onClick={() => {
                    setShowMenu(false)
                    if (window.confirm(`Delete "${vm.name}"? This cannot be undone.`)) {
                      act(() => deleteVM(vm.id))
                    }
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M1.5 3h9M4.5 3V2h3v1M5 5.5v4M7 5.5v4M2.5 3l.7 7h5.6l.7-7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Delete VM
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
