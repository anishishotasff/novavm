import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/appStore'
import { useNovaVM } from '../hooks/useNovaVM'
import { OSSelector } from '../components/wizard/OSSelector'
import { HardwareForm } from '../components/wizard/HardwareForm'
import { ReviewStep } from '../components/wizard/ReviewStep'
import type { GuestConfig, OSFamily, GuestOSVersion } from '../../shared/types'
import { OS_PRESETS, GENERIC_PRESET, OS_DISPLAY_NAMES } from '../../shared/osProfiles'
import styles from './CreateVM.module.css'

type WizardStep = 'os' | 'hardware' | 'review'

const STEPS: { id: WizardStep; label: string; desc: string }[] = [
  { id: 'os',       label: 'Operating System', desc: 'Choose a guest OS' },
  { id: 'hardware', label: 'Hardware',          desc: 'CPU, RAM, disk' },
  { id: 'review',   label: 'Review',            desc: 'Confirm and create' },
]

function buildDefaultConfig(family: OSFamily, version: GuestOSVersion, isoPath?: string): GuestConfig {
  const preset = OS_PRESETS[version] ?? GENERIC_PRESET
  return {
    guestOS: OS_DISPLAY_NAMES[version] ?? version,
    osFamily: family,
    osVersion: version,
    architecture: 'x86_64',
    firmware: preset.firmware,
    cpuCores: preset.cpuCores,
    ramMB: preset.ramMB,
    storage: { sizeGB: preset.storageSizeGB, path: '', type: 'qcow2' },
    network: { mode: preset.networkMode, adapterType: 'virtio' },
    display: { type: 'virtio-gpu', vramMB: 128, resolutionWidth: 1920, resolutionHeight: 1080 },
    security: { secureBoot: family === 'windows', vtpm: family === 'windows' },
    isoPath,
  }
}

export function CreateVM() {
  const navigate = useNavigate()
  const { createVM } = useNovaVM()
  const capabilities = useAppStore((s) => s.capabilities)

  const [step, setStep]         = useState<WizardStep>('os')
  const [vmName, setVMName]     = useState('')
  const [config, setConfig]     = useState<GuestConfig | null>(null)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState<string | null>(null)

  const stepIndex = STEPS.findIndex((s) => s.id === step)

  function handleOSSelected(family: OSFamily, version: GuestOSVersion, iso?: string) {
    const cfg = buildDefaultConfig(family, version, iso)
    setConfig(cfg)
    setVMName(cfg.guestOS)
    setStep('hardware')
  }

  function handleHardwareDone(cfg: GuestConfig) {
    setConfig(cfg)
    setStep('review')
  }

  const handleCreate = useCallback(async () => {
    if (!config) return
    setSaving(true); setError(null)
    try {
      await createVM({ ...config, name: vmName || config.guestOS } as Parameters<typeof createVM>[0])
      navigate('/')
    } catch (err) {
      setError(String(err))
    } finally {
      setSaving(false)
    }
  }, [config, vmName, createVM, navigate])

  return (
    <div className={styles.page}>
      {/* ── Header ── */}
      <div className={styles.topBar}>
        <button className={styles.backBtn} onClick={() => navigate('/')} aria-label="Cancel and go back">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 2.5L4.5 7L9 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Cancel
        </button>
        <h1 className={styles.pageTitle}>New Virtual Machine</h1>
      </div>

      {/* ── Stepper ── */}
      <div className={styles.stepper} role="list" aria-label="Wizard steps">
        {STEPS.map((s, i) => {
          const done   = i < stepIndex
          const active = i === stepIndex
          return (
            <React.Fragment key={s.id}>
              <div
                className={`${styles.step} ${active ? styles.stepActive : ''} ${done ? styles.stepDone : ''}`}
                role="listitem"
                aria-current={active ? 'step' : undefined}
              >
                <div className={styles.stepBubble}>
                  {done
                    ? <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M1.5 5.5l2.5 2.5 5.5-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    : <span>{i + 1}</span>
                  }
                </div>
                <div>
                  <div className={styles.stepLabel}>{s.label}</div>
                  <div className={styles.stepDesc}>{s.desc}</div>
                </div>
              </div>
              {i < STEPS.length - 1 && <div className={`${styles.stepConnector} ${done ? styles.stepConnectorDone : ''}`} aria-hidden="true" />}
            </React.Fragment>
          )
        })}
      </div>

      {/* ── Error ── */}
      {error && (
        <div className={styles.errorBanner} role="alert">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M7 4v4M7 9.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          {error}
        </div>
      )}

      {/* ── Step content ── */}
      <div className={styles.content}>
        {step === 'os' && (
          <OSSelector capabilities={capabilities} onSelect={handleOSSelected} />
        )}
        {step === 'hardware' && config && (
          <HardwareForm
            config={config}
            vmName={vmName}
            onNameChange={setVMName}
            capabilities={capabilities}
            onBack={() => setStep('os')}
            onNext={handleHardwareDone}
          />
        )}
        {step === 'review' && config && (
          <ReviewStep
            vmName={vmName}
            config={config}
            onBack={() => setStep('hardware')}
            onCreate={handleCreate}
            saving={saving}
          />
        )}
      </div>
    </div>
  )
}
