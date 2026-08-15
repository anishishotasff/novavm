import React, { useState } from 'react'
import { useAppStore } from '../store/appStore'
import styles from './Settings.module.css'

type Tab = 'platform' | 'guest-os' | 'features' | 'about'

function SupportRow({ label, ok, note, conditions }: {
  label: string; ok: boolean; note?: string; conditions?: string[]
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className={`${styles.supportRow} ${!ok ? styles.supportRowOff : ''}`}>
      <div className={styles.supportMain}>
        <span className={ok ? styles.checkOk : styles.checkFail} aria-label={ok ? 'Supported' : 'Not supported'}>
          {ok
            ? <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1.5 5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            : <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 2l6 6M8 2L2 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
          }
        </span>
        <span className={styles.supportLabel}>{label}</span>
        {note && (
          <button
            className={styles.infoBtn}
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label="Show details"
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M6.5 5.5v4M6.5 4v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </button>
        )}
        <span className={ok ? styles.badgeOk : styles.badgeOff}>{ok ? 'Supported' : 'Unavailable'}</span>
      </div>
      {expanded && note && (
        <div className={styles.supportDetail}>
          <p>{note}</p>
          {conditions && conditions.map((c) => (
            <p key={c} className={styles.condItem}>· {c}</p>
          ))}
        </div>
      )}
    </div>
  )
}

function FeatureRow({ label, ok, desc }: { label: string; ok: boolean; desc: string }) {
  return (
    <div className={`${styles.featureRow} ${!ok ? styles.featureOff : ''}`}>
      <span className={ok ? styles.featureOk : styles.featureFail} aria-hidden="true">
        {ok
          ? <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1.5 5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          : <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 2l6 6M8 2L2 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
        }
      </span>
      <div>
        <div className={styles.featureLabel}>{label}</div>
        <div className={styles.featureDesc}>{desc}</div>
      </div>
    </div>
  )
}

export function Settings() {
  const capabilities = useAppStore((s) => s.capabilities)
  const [tab, setTab] = useState<Tab>('platform')

  if (!capabilities) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.spinner} />
          <span>Loading capabilities…</span>
        </div>
      </div>
    )
  }

  const { guestOS, features, hostPlatform, hostArchitecture, backendName, disclaimer } = capabilities

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>Host capabilities and virtualization configuration</p>
      </div>

      {/* ── Tab bar ── */}
      <nav className={styles.tabs} role="tablist">
        {(['platform', 'guest-os', 'features', 'about'] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'platform' ? 'Host Platform'
              : t === 'guest-os' ? 'Guest OS Support'
              : t === 'features' ? 'Features'
              : 'About'}
          </button>
        ))}
      </nav>

      <div className={styles.body}>
        {/* ── Platform ── */}
        {tab === 'platform' && (
          <div className={styles.section}>
            <div className={styles.platformCards}>
              <div className={styles.platformCard}>
                <div className={styles.platformCardIcon}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="2" y="3" width="16" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
                    <rect x="6" y="14" width="8" height="3" rx="1" stroke="currentColor" strokeWidth="1.3"/>
                    <path d="M5 17h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                </div>
                <div className={styles.platformCardLabel}>Host Platform</div>
                <div className={styles.platformCardValue}>{hostPlatform}</div>
              </div>
              <div className={styles.platformCard}>
                <div className={styles.platformCardIcon}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="3" y="5" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M7 10h6M7 13h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                    <path d="M3 8h14" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 1.5"/>
                  </svg>
                </div>
                <div className={styles.platformCardLabel}>Architecture</div>
                <div className={styles.platformCardValue}>{hostArchitecture}</div>
              </div>
              <div className={`${styles.platformCard} ${styles.platformCardWide}`}>
                <div className={styles.platformCardIcon}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M3 10c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7-7-3.13-7-7z" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M10 6v4l3 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className={styles.platformCardLabel}>Backend</div>
                <div className={styles.platformCardValue}>{backendName}</div>
              </div>
            </div>

            <div className={styles.disclaimerBox}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M7 5v4M7 10v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              <p>{disclaimer}</p>
            </div>
          </div>
        )}

        {/* ── Guest OS ── */}
        {tab === 'guest-os' && (
          <div className={styles.section}>
            <p className={styles.sectionNote}>
              Guest OS availability is determined by your host hardware, virtualization backend, and applicable licensing requirements.
            </p>
            <div className={styles.supportList}>
              <SupportRow label="Windows" ok={guestOS.windows.supported} note={guestOS.windows.reason} />
              <SupportRow label="Linux" ok={guestOS.linux.supported} note={guestOS.linux.reason} />
              <SupportRow
                label="macOS"
                ok={guestOS.macos.supported}
                note={guestOS.macos.reason}
                conditions={guestOS.macos.conditions}
              />
              <SupportRow label="Other (FreeBSD / BSD / Other)" ok={guestOS.other.supported} note={guestOS.other.reason} />
            </div>

            {!guestOS.macos.supported && (
              <div className={styles.macosBlock}>
                <div className={styles.macosBlockHeader}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.3"/>
                    <path d="M8 5v4M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  macOS Virtualization — Unavailable
                </div>
                <p>NovaVM cannot legally or technically virtualize macOS on this host.</p>
                <p>NovaVM does not bypass Apple hardware requirements, licensing restrictions, or security mechanisms.</p>
              </div>
            )}
          </div>
        )}

        {/* ── Features ── */}
        {tab === 'features' && (
          <div className={styles.section}>
            <div className={styles.featureGrid}>
              <FeatureRow label="UEFI Firmware"    ok={features.uefi}       desc="Boot VMs using UEFI rather than legacy BIOS" />
              <FeatureRow label="Secure Boot"       ok={features.secureBoot} desc="Enforce signed bootloader verification" />
              <FeatureRow label="Virtual TPM"       ok={features.vtpm}       desc="Provide a virtual Trusted Platform Module to guests" />
              <FeatureRow label="Snapshots"         ok={features.snapshots}  desc="Save and restore VM state at any point" />
              <FeatureRow label="VM Import"         ok={features.import}     desc="Import VMs from external configurations" />
              <FeatureRow label="VM Export"         ok={features.export}     desc="Export VMs for backup or migration" />
            </div>
          </div>
        )}

        {/* ── About ── */}
        {tab === 'about' && (
          <div className={styles.section}>
            <div className={styles.aboutCard}>
              <div className={styles.aboutLogo}>
                <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
                  <rect x="2" y="2" width="40" height="40" rx="10" fill="url(#agrad)"/>
                  <path d="M11 32L22 12L33 32" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M16 25h12" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                  <defs>
                    <linearGradient id="agrad" x1="2" y1="2" x2="42" y2="42" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#6a8dff"/>
                      <stop offset="1" stopColor="#4b5fcc"/>
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div className={styles.aboutInfo}>
                <div className={styles.aboutName}>NovaVM</div>
                <div className={styles.aboutVersion}>Version 1.0.0</div>
                <div className={styles.aboutDesc}>
                  Multi-OS virtualization platform supporting Windows, Linux, macOS (where permitted), and other compatible operating systems.
                </div>
              </div>
            </div>

            <dl className={styles.aboutTable}>
              <div className={styles.aboutRow}>
                <dt>Host Platform</dt>
                <dd>{hostPlatform} / {hostArchitecture}</dd>
              </div>
              <div className={styles.aboutRow}>
                <dt>Backend</dt>
                <dd>{backendName}</dd>
              </div>
              <div className={styles.aboutRow}>
                <dt>Renderer</dt>
                <dd>Electron + React + TypeScript</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  )
}
