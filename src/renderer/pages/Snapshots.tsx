import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppStore }  from '../store/appStore'
import { useNovaVM }    from '../hooks/useNovaVM'
import type { Snapshot } from '../../shared/types'
import styles from './Snapshots.module.css'

export function Snapshots() {
  const { id }    = useParams<{ id: string }>()
  const navigate  = useNavigate()
  const vm        = useAppStore((s) => s.vms.find((v) => v.id === id))
  const snaps     = useAppStore((s) => id ? (s.snapshots[id] ?? []) : [])
  const { loadSnapshots, createSnapshot, restoreSnapshot, deleteSnapshot } = useNovaVM()

  const [name,    setName]    = useState('')
  const [desc,    setDesc]    = useState('')
  const [busy,    setBusy]    = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [confirm, setConfirm] = useState<{ action: 'restore' | 'delete'; snap: Snapshot } | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (id) loadSnapshots(id)
  }, [id])

  if (!vm) return (
    <div className={styles.notFound}>
      <p>VM not found</p>
      <button className={styles.backBtn} onClick={() => navigate('/')}>← Back</button>
    </div>
  )

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!id || !name.trim()) return
    setBusy(true); setError(null)
    try {
      await createSnapshot(id, name.trim(), desc.trim())
      setName(''); setDesc(''); setCreating(false)
    } catch (err) { setError(String(err)) }
    finally { setBusy(false) }
  }

  async function handleRestore(snap: Snapshot) {
    if (!id) return
    setBusy(true); setError(null)
    try {
      const r = await restoreSnapshot(snap.id, id)
      if (!r.success) setError(r.error ?? 'Restore failed')
    } catch (err) { setError(String(err)) }
    finally { setBusy(false); setConfirm(null) }
  }

  async function handleDelete(snap: Snapshot) {
    if (!id) return
    setBusy(true); setError(null)
    try {
      await deleteSnapshot(snap.id, id)
    } catch (err) { setError(String(err)) }
    finally { setBusy(false); setConfirm(null) }
  }

  return (
    <div className={styles.page}>
      {/* ── Header ── */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate(`/vm/${vm.id}`)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 2.5L4.5 7 9 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {vm.name}
        </button>
        <h1 className={styles.title}>Snapshots</h1>
        <button className={styles.newSnapBtn} onClick={() => setCreating((v) => !v)}
          aria-expanded={creating}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
          Take Snapshot
        </button>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className={styles.errorBanner} role="alert">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M7 4v4M7 9.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          {error}
          <button className={styles.dismissBtn} onClick={() => setError(null)} aria-label="Dismiss error">×</button>
        </div>
      )}

      {/* ── Create form ── */}
      {creating && (
        <form className={styles.createForm} onSubmit={handleCreate} noValidate>
          <div className={styles.createFormTitle}>New Snapshot</div>
          <div className={styles.createRow}>
            <div className={styles.createField}>
              <label htmlFor="snap-name">Name</label>
              <input
                id="snap-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Before update, Clean install"
                required
                autoFocus
              />
            </div>
            <div className={styles.createField}>
              <label htmlFor="snap-desc">Description (optional)</label>
              <input
                id="snap-desc"
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="What changed at this point?"
              />
            </div>
          </div>
          <div className={styles.createActions}>
            <button type="button" className={styles.cancelBtn}
              onClick={() => { setCreating(false); setName(''); setDesc('') }}>
              Cancel
            </button>
            <button type="submit" className={styles.saveBtn} disabled={busy || !name.trim()}>
              {busy ? <><span className={styles.btnSpin} /> Saving…</> : 'Create Snapshot'}
            </button>
          </div>
        </form>
      )}

      {/* ── VM state note ── */}
      {vm.state === 'running' && (
        <div className={styles.runningNote} role="note">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
            <path d="M6.5 4.5v3M6.5 9v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          Snapshots are taken while the VM is running. For a consistent state, consider pausing before snapping.
        </div>
      )}

      {/* ── Snapshot list ── */}
      <div className={styles.body}>
        {snaps.length === 0 ? (
          <div className={styles.empty}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <circle cx="24" cy="24" r="20" stroke="var(--border-2)" strokeWidth="1.5" strokeDasharray="4 3"/>
              <path d="M24 16v8l5 3" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <p className={styles.emptyTitle}>No snapshots yet</p>
            <p className={styles.emptyText}>Take a snapshot to save the current VM state for later restore.</p>
            <button className={styles.newSnapBtn} onClick={() => setCreating(true)}>
              Take First Snapshot
            </button>
          </div>
        ) : (
          <ul className={styles.snapList} role="list">
            {[...snaps].reverse().map((snap) => (
              <li key={snap.id} className={styles.snapItem} role="listitem">
                <div className={styles.snapIcon} aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="6.5" stroke="var(--accent)" strokeWidth="1.3"/>
                    <path d="M8 5v3l2.5 1.5" stroke="var(--accent)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className={styles.snapInfo}>
                  <div className={styles.snapName}>{snap.name}</div>
                  {snap.description && (
                    <div className={styles.snapDesc}>{snap.description}</div>
                  )}
                  <div className={styles.snapMeta}>
                    <span>{new Date(snap.createdAt).toLocaleString()}</span>
                    <span className={styles.snapStateBadge}>{snap.stateAtSnap}</span>
                  </div>
                </div>
                <div className={styles.snapActions}>
                  <button
                    className={styles.restoreBtn}
                    onClick={() => setConfirm({ action: 'restore', snap })}
                    aria-label={`Restore to snapshot "${snap.name}"`}
                    disabled={busy}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6a4 4 0 104-4H4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                      <path d="M2 3v3h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Restore
                  </button>
                  <button
                    className={styles.deleteSnapBtn}
                    onClick={() => setConfirm({ action: 'delete', snap })}
                    aria-label={`Delete snapshot "${snap.name}"`}
                    disabled={busy}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M1.5 3h9M4.5 3V2h3v1M4.5 3l.5 7h2.5l.5-7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Confirm dialog ── */}
      {confirm && (
        <div className={styles.overlay} role="dialog" aria-modal="true"
          aria-labelledby="confirm-title">
          <div className={styles.dialog}>
            <h2 id="confirm-title" className={styles.dialogTitle}>
              {confirm.action === 'restore' ? 'Restore Snapshot?' : 'Delete Snapshot?'}
            </h2>
            <p className={styles.dialogBody}>
              {confirm.action === 'restore'
                ? `Restore "${confirm.snap.name}"? The VM will revert to this state and be stopped.`
                : `Delete "${confirm.snap.name}"? This cannot be undone.`}
            </p>
            <div className={styles.dialogActions}>
              <button className={styles.cancelBtn} onClick={() => setConfirm(null)} disabled={busy}>
                Cancel
              </button>
              <button
                className={confirm.action === 'restore' ? styles.saveBtn : styles.dangerBtn}
                disabled={busy}
                onClick={() => confirm.action === 'restore'
                  ? handleRestore(confirm.snap)
                  : handleDelete(confirm.snap)
                }
              >
                {busy
                  ? <span className={styles.btnSpin} />
                  : confirm.action === 'restore' ? 'Restore' : 'Delete'
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
