import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/appStore'
import { VMCard } from '../components/vm/VMCard'
import styles from './Dashboard.module.css'

export function Dashboard() {
  const { vms, loading, capabilities } = useAppStore()
  const navigate = useNavigate()

  const running  = vms.filter((v) => v.state === 'running').length
  const stopped  = vms.filter((v) => v.state === 'stopped').length
  const paused   = vms.filter((v) => v.state === 'paused').length

  return (
    <div className={styles.page}>
      {/* ── Page header ── */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>Virtual Machines</h1>
          {capabilities && (
            <p className={styles.disclaimer}>{capabilities.disclaimer}</p>
          )}
        </div>
        <button
          className={styles.createBtn}
          onClick={() => navigate('/create')}
          aria-label="Create new virtual machine"
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          New Virtual Machine
        </button>
      </div>

      {/* ── Stats bar ── */}
      {vms.length > 0 && (
        <div className={styles.statsBar} role="region" aria-label="VM summary">
          <div className={styles.stat}>
            <span className={styles.statNum}>{vms.length}</span>
            <span className={styles.statLabel}>Total</span>
          </div>
          <div className={styles.statDivider} aria-hidden="true" />
          <div className={styles.stat}>
            <span className={`${styles.statNum} ${styles.statGreen}`}>{running}</span>
            <span className={styles.statLabel}>Running</span>
          </div>
          <div className={styles.statDivider} aria-hidden="true" />
          <div className={styles.stat}>
            <span className={styles.statNum}>{stopped}</span>
            <span className={styles.statLabel}>Stopped</span>
          </div>
          {paused > 0 && (
            <>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.stat}>
                <span className={`${styles.statNum} ${styles.statYellow}`}>{paused}</span>
                <span className={styles.statLabel}>Paused</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Loading ── */}
      {loading && (
        <div className={styles.loading} role="status" aria-live="polite">
          <div className={styles.spinner} aria-hidden="true" />
          <span>Loading virtual machines…</span>
        </div>
      )}

      {/* ── Empty state ── */}
      {!loading && vms.length === 0 && (
        <div className={styles.empty} role="main">
          <div className={styles.emptyIllustration} aria-hidden="true">
            <svg width="80" height="60" viewBox="0 0 80 60" fill="none">
              <rect x="8" y="10" width="64" height="40" rx="6" fill="var(--surface-2)" stroke="var(--border-2)" strokeWidth="1.5" />
              <rect x="16" y="18" width="48" height="26" rx="3" fill="var(--surface-3)" />
              <circle cx="40" cy="31" r="8" fill="var(--surface)" stroke="var(--border-2)" strokeWidth="1.5" />
              <path d="M37 31l2 2 4-4" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M25 52h30" stroke="var(--border-2)" strokeWidth="2" strokeLinecap="round" />
              <path d="M34 52v4h12v-4" stroke="var(--border-2)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 className={styles.emptyTitle}>No virtual machines</h2>
          <p className={styles.emptyText}>
            Create your first VM to run Windows, Linux, or other supported operating systems.
          </p>
          <button
            className={styles.createBtn}
            onClick={() => navigate('/create')}
            style={{ fontSize: '14px', padding: '10px 22px' }}
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
              <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Create Virtual Machine
          </button>
        </div>
      )}

      {/* ── VM grid ── */}
      {!loading && vms.length > 0 && (
        <ul className={styles.grid} role="list" aria-label="Virtual machine library">
          {vms.map((vm) => (
            <li key={vm.id} role="listitem">
              <VMCard vm={vm} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
