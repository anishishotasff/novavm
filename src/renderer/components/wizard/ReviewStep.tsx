import React from 'react'
import type { GuestConfig } from '../../../shared/types'
import { OSIcon } from '../ui/OSIcon'
import { OS_DISPLAY_NAMES, OS_FAMILY_NAMES } from '../../../shared/osProfiles'
import styles from './ReviewStep.module.css'

interface Props {
  vmName:   string
  config:   GuestConfig
  onBack:   () => void
  onCreate: () => void
  saving:   boolean
}

export function ReviewStep({ vmName, config, onBack, onCreate, saving }: Props) {
  const sections = [
    {
      title: 'Identity',
      rows: [
        { label: 'VM Name',       value: vmName || config.guestOS },
        { label: 'OS Family',     value: OS_FAMILY_NAMES[config.osFamily] },
        { label: 'Version',       value: OS_DISPLAY_NAMES[config.osVersion] ?? config.osVersion },
        { label: 'Architecture',  value: config.architecture },
      ],
    },
    {
      title: 'Hardware',
      rows: [
        { label: 'CPU Cores',  value: `${config.cpuCores} vCPU${config.cpuCores !== 1 ? 's' : ''}` },
        { label: 'RAM',        value: config.ramMB >= 1024 ? `${config.ramMB / 1024} GB` : `${config.ramMB} MB` },
        { label: 'Disk',       value: `${config.storage.sizeGB} GB · ${config.storage.type.toUpperCase()}` },
        { label: 'Firmware',   value: config.firmware.toUpperCase() },
      ],
    },
    {
      title: 'Network & Security',
      rows: [
        { label: 'Network',      value: config.network.mode.toUpperCase() },
        { label: 'Adapter',      value: config.network.adapterType },
        { label: 'Secure Boot',  value: config.security.secureBoot ? 'Enabled' : 'Disabled' },
        { label: 'Virtual TPM',  value: config.security.vtpm ? 'Enabled' : 'Disabled' },
      ],
    },
  ]

  if (config.isoPath) {
    sections.push({
      title: 'Installation Media',
      rows: [{ label: 'ISO Path', value: config.isoPath }],
    })
  }

  return (
    <div className={styles.root}>
      {/* ── VM identity banner ── */}
      <div className={styles.identityCard}>
        <div className={styles.idIcon}>
          <OSIcon family={config.osFamily} size={36} />
        </div>
        <div className={styles.idInfo}>
          <div className={styles.idName}>{vmName || config.guestOS}</div>
          <div className={styles.idSub}>
            {OS_DISPLAY_NAMES[config.osVersion] ?? config.osVersion}
            {' · '}
            {config.cpuCores} CPU
            {' · '}
            {config.ramMB >= 1024 ? `${config.ramMB / 1024} GB` : `${config.ramMB} MB`} RAM
            {' · '}
            {config.storage.sizeGB} GB disk
          </div>
        </div>
        <div className={styles.idBadge}>Ready to create</div>
      </div>

      {/* ── Config sections ── */}
      <div className={styles.sections}>
        {sections.map((sec) => (
          <div key={sec.title} className={styles.configSection}>
            <div className={styles.secTitle}>{sec.title}</div>
            <dl className={styles.propList}>
              {sec.rows.map(({ label, value }) => (
                <div key={label} className={styles.propRow}>
                  <dt className={styles.propKey}>{label}</dt>
                  <dd className={styles.propVal}>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {/* ── Footer ── */}
      <div className={styles.footer}>
        <button type="button" className={styles.backBtn} disabled={saving} onClick={onBack}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M8.5 2.5L4 6.5l4.5 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Back
        </button>
        <button type="button" className={styles.createBtn} disabled={saving} onClick={onCreate}>
          {saving
            ? <><span className={styles.btnSpin} /> Creating…</>
            : <>
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Create Virtual Machine
              </>
          }
        </button>
      </div>
    </div>
  )
}
