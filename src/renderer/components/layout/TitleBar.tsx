import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { useNovaVM }   from '../../hooks/useNovaVM'
import styles from './TitleBar.module.css'

export function TitleBar() {
  const navigate     = useNavigate()
  const location     = useLocation()
  const capabilities = useAppStore((s) => s.capabilities)
  const { importVM } = useNovaVM()
  const [importing, setImporting] = useState(false)

  const isHome = location.pathname === '/'

  async function handleImport() {
    setImporting(true)
    try { await importVM() } finally { setImporting(false) }
  }

  return (
    <header className={styles.bar} role="banner">
      {/* macOS traffic light space / drag region */}
      <div className={styles.dragLeft} aria-hidden="true" />

      {/* Logo */}
      <div className={styles.brand}>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
          <rect x="1" y="1" width="20" height="20" rx="5" fill="url(#grad)" />
          <path d="M6 16L11 6.5L16 16" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 12.5h5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
          <defs>
            <linearGradient id="grad" x1="1" y1="1" x2="21" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6a8dff" />
              <stop offset="100%" stopColor="#4b5fcc" />
            </linearGradient>
          </defs>
        </svg>
        <span className={styles.brandName}>NovaVM</span>
        {capabilities && (
          <span className={styles.backendTag}>{capabilities.backendName.split('(')[0].trim()}</span>
        )}
      </div>

      {/* Toolbar actions */}
      <div className={styles.toolbar} role="toolbar" aria-label="Main toolbar">
        {!isHome && (
          <button
            className={styles.toolBtn}
            onClick={() => navigate(-1)}
            title="Go back"
            aria-label="Go back"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 2.5L4.5 7L9 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back
          </button>
        )}

        <button
          className={`${styles.toolBtn} ${styles.newVm}`}
          onClick={() => navigate('/create')}
          title="Create new virtual machine"
          aria-label="New virtual machine"
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          New VM
        </button>

        <button
          className={styles.toolBtn}
          onClick={handleImport}
          disabled={importing}
          title="Import virtual machine"
          aria-label="Import VM"
        >
          {importing ? <span className={styles.miniSpin} aria-hidden="true" /> : (
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M6.5 9V1M4 6.5l2.5 2.5 2.5-2.5M1.5 11h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
          Import
        </button>
      </div>

      {/* Drag region fills the rest */}
      <div className={styles.dragFill} aria-hidden="true" />

      {/* Host status pill */}
      {capabilities && (
        <div className={styles.hostPill} aria-label="Host platform info">
          <span className={styles.hostDot} aria-hidden="true" />
          <span>{capabilities.hostPlatform} · {capabilities.hostArchitecture}</span>
        </div>
      )}
    </header>
  )
}
