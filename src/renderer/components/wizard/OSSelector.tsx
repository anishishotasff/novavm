import React, { useState } from 'react'
import type { CapabilityManifest, OSFamily, GuestOSVersion } from '../../../shared/types'
import { OSIcon } from '../ui/OSIcon'
import { LINUX_DISTROS, WINDOWS_VERSIONS } from '../../../shared/osProfiles'
import styles from './OSSelector.module.css'

interface Props {
  capabilities: CapabilityManifest | null
  onSelect: (family: OSFamily, version: GuestOSVersion, isoPath?: string) => void
}

const OS_TILES: { family: OSFamily; label: string; sublabel: string }[] = [
  { family: 'windows', label: 'Windows',  sublabel: 'Windows 10 / 11 / Server' },
  { family: 'linux',   label: 'Linux',    sublabel: 'Ubuntu, Debian, Fedora, Arch, and more' },
  { family: 'macos',   label: 'macOS',    sublabel: 'Apple Silicon hosts only' },
  { family: 'other',   label: 'Other',    sublabel: 'FreeBSD, BSD, other compatible OS' },
]

export function OSSelector({ capabilities, onSelect }: Props) {
  const [selected,       setSelected]       = useState<OSFamily | null>(null)
  const [linuxDistro,    setLinuxDistro]    = useState<GuestOSVersion>('ubuntu')
  const [windowsVersion, setWindowsVersion] = useState<GuestOSVersion>('windows-11')
  const [isoPath,        setIsoPath]        = useState('')
  const [detecting,      setDetecting]      = useState(false)
  const [detection,      setDetection]      = useState<{ ok: boolean; msg: string } | null>(null)

  function isSupported(f: OSFamily) { return capabilities?.guestOS[f]?.supported ?? true }
  function unsupportedReason(f: OSFamily) { return capabilities?.guestOS[f]?.reason ?? '' }

  async function handleBrowse() {
    const path = await window.novavm.dialog.openIso()
    if (!path) return
    setIsoPath(path)
    setDetecting(true); setDetection(null)
    try {
      const r = await window.novavm.iso.detect(path)
      if (r.detected && r.osFamily && r.osVersion) {
        setSelected(r.osFamily)
        if (r.osFamily === 'linux')   setLinuxDistro(r.osVersion)
        if (r.osFamily === 'windows') setWindowsVersion(r.osVersion)
        setDetection({ ok: true, msg: `Detected: ${r.displayName ?? r.distribution ?? 'Unknown'} · ${r.architecture ?? 'x86_64'}` })
      } else {
        setDetection({ ok: false, msg: 'Could not identify this ISO. Select the OS manually below.' })
      }
    } catch {
      setDetection({ ok: false, msg: 'ISO detection failed. Select the OS manually.' })
    } finally { setDetecting(false) }
  }

  function handleContinue() {
    if (!selected) return
    const version: GuestOSVersion =
      selected === 'linux'   ? linuxDistro :
      selected === 'windows' ? windowsVersion :
      selected === 'macos'   ? 'macos-sonoma' : 'other'
    onSelect(selected, version, isoPath || undefined)
  }

  return (
    <div className={styles.root}>
      {/* ── ISO drop zone ── */}
      <div className={styles.isoSection}>
        <div className={styles.isoLabel}>Installation Media (ISO)</div>
        <div className={styles.isoRow}>
          <div className={styles.isoInputWrap}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={styles.isoInputIcon}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3"/>
              <circle cx="7" cy="7" r="1.8" stroke="currentColor" strokeWidth="1.2"/>
            </svg>
            <input
              type="text"
              value={isoPath}
              onChange={(e) => setIsoPath(e.target.value)}
              placeholder="Path to .iso file — or click Browse to pick one"
              className={styles.isoInput}
              aria-label="ISO file path"
            />
          </div>
          <button
            className={styles.browseBtn}
            onClick={handleBrowse}
            disabled={detecting}
            aria-label="Browse for ISO file"
          >
            {detecting
              ? <><span className={styles.miniSpin} /> Detecting…</>
              : <>
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M1.5 9.5V11h10V9.5M6.5 2v7M4 5l2.5-3 2.5 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Browse
                </>
            }
          </button>
        </div>
        {detection && (
          <div className={`${styles.detectionResult} ${detection.ok ? styles.detectionOk : styles.detectionWarn}`}>
            {detection.ok
              ? <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M1.5 6l3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
              : <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2"/><path d="M6 3.5v3M6 8v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
            }
            {detection.msg}
          </div>
        )}
      </div>

      {/* ── OS tiles ── */}
      <div className={styles.tilesSection}>
        <div className={styles.tilesLabel}>Guest Operating System</div>
        <div className={styles.tiles} role="radiogroup" aria-label="Guest OS selection">
          {OS_TILES.map(({ family, label, sublabel }) => {
            const supported = isSupported(family)
            const active    = selected === family
            return (
              <button
                key={family}
                role="radio"
                aria-checked={active}
                aria-disabled={!supported}
                className={`${styles.tile} ${active ? styles.tileActive : ''} ${!supported ? styles.tileDisabled : ''}`}
                onClick={() => supported && setSelected(family)}
                title={!supported ? unsupportedReason(family) : undefined}
              >
                <div className={styles.tileIconWrap}>
                  <OSIcon family={family} size={32} />
                </div>
                <div className={styles.tileBody}>
                  <span className={styles.tileLabel}>{label}</span>
                  <span className={styles.tileSub}>
                    {!supported ? 'Not available on this host' : sublabel}
                  </span>
                </div>
                {active && (
                  <span className={styles.tileCheck} aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="7" fill="var(--accent)"/>
                      <path d="M3.5 7l2.5 2.5 4-4.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                )}
                {!supported && (
                  <span className={styles.tileLock} aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <rect x="2" y="5.5" width="8" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                      <path d="M3.5 5.5V4a2.5 2.5 0 015 0v1.5" stroke="currentColor" strokeWidth="1.2"/>
                    </svg>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── macOS notice ── */}
      {selected === 'macos' && !isSupported('macos') && (
        <div className={styles.macosNotice} role="alert">
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
            <circle cx="7.5" cy="7.5" r="6.5" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M7.5 5v4M7.5 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <div>
            <strong>macOS Virtualization Unavailable</strong>
            <p>NovaVM cannot legally or technically virtualize macOS on this host. NovaVM does not bypass Apple hardware requirements or licensing restrictions.</p>
            <p>{unsupportedReason('macos')}</p>
          </div>
        </div>
      )}

      {/* ── Linux distro picker ── */}
      {selected === 'linux' && isSupported('linux') && (
        <div className={styles.subPicker}>
          <div className={styles.subPickerLabel}>Linux Distribution</div>
          <div className={styles.distroGrid} role="radiogroup" aria-label="Linux distribution">
            {LINUX_DISTROS.map((d: typeof LINUX_DISTROS[number]) => (
              <label
                key={d.id}
                className={`${styles.distroItem} ${linuxDistro === d.id ? styles.distroActive : ''}`}
              >
                <input type="radio" name="linux-distro" value={d.id}
                  checked={linuxDistro === d.id} onChange={() => setLinuxDistro(d.id)} className="sr-only" />
                <span className={styles.distroName}>{d.label}</span>
                <span className={styles.distroDesc}>{d.description}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ── Windows version picker ── */}
      {selected === 'windows' && isSupported('windows') && (
        <div className={styles.subPicker}>
          <div className={styles.subPickerLabel}>Windows Version</div>
          <div className={styles.distroGrid} role="radiogroup" aria-label="Windows version">
            {WINDOWS_VERSIONS.map((v: typeof WINDOWS_VERSIONS[number]) => (
              <label
                key={v.id}
                className={`${styles.distroItem} ${windowsVersion === v.id ? styles.distroActive : ''}`}
              >
                <input type="radio" name="windows-version" value={v.id}
                  checked={windowsVersion === v.id} onChange={() => setWindowsVersion(v.id)} className="sr-only" />
                <span className={styles.distroName}>{v.label}</span>
                <span className={styles.distroDesc}>{v.description}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ── Continue ── */}
      <div className={styles.footer}>
        <button
          className={styles.continueBtn}
          disabled={!selected || !isSupported(selected ?? 'other')}
          onClick={handleContinue}
        >
          Continue — Configure Hardware
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M4.5 2.5L9 6.5L4.5 10.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
