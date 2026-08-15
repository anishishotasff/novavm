import React, { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppStore }  from '../store/appStore'
import { useNovaVM }    from '../hooks/useNovaVM'
import type { VMStats } from '../../shared/types'
import styles from './Monitor.module.css'

// Keep last N data-points for sparklines
const MAX_POINTS = 30

function Sparkline({ data, color, max = 100 }: { data: number[]; color: string; max?: number }) {
  if (data.length < 2) return <div className={styles.sparkEmpty} />
  const w = 200; const h = 48
  const pts = data.map((v, i) => {
    const x = (i / (MAX_POINTS - 1)) * w
    const y = h - (v / max) * h
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <polyline
        points={`0,${h} ${pts} ${w},${h}`}
        fill={color} opacity=".08" stroke="none"
      />
    </svg>
  )
}

function StatCard({ label, value, unit, data, color, max }: {
  label: string; value: string | number; unit: string
  data: number[]; color: string; max?: number
}) {
  return (
    <div className={styles.statCard}>
      <div className={styles.statTop}>
        <span className={styles.statLabel}>{label}</span>
        <span className={styles.statValue} style={{ color }}>{value}<span className={styles.statUnit}> {unit}</span></span>
      </div>
      <div className={styles.statChart}>
        <Sparkline data={data} color={color} max={max} />
      </div>
    </div>
  )
}

export function Monitor() {
  const { id }        = useParams<{ id: string }>()
  const navigate      = useNavigate()
  const vm            = useAppStore((s) => s.vms.find((v) => v.id === id))
  const storeStats    = useAppStore((s) => id ? s.stats[id] : undefined)
  const { refreshStats } = useNovaVM()

  // History arrays for sparklines
  const [cpuHist,  setCpuHist]  = useState<number[]>([])
  const [ramHist,  setRamHist]  = useState<number[]>([])
  const [diskHist, setDiskHist] = useState<number[]>([])
  const [netHist,  setNetHist]  = useState<number[]>([])
  const [live,     setLive]     = useState<VMStats | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const push = (arr: number[], val: number) =>
    [...arr.slice(-(MAX_POINTS - 1)), val]

  useEffect(() => {
    if (!id) return
    async function tick() {
      const s = await refreshStats(id!)
      if (!s) return
      setLive(s)
      setCpuHist((p)  => push(p, s.cpuPercent))
      setRamHist((p)  => push(p, vm ? (s.ramMB / vm.config.ramMB) * 100 : 0))
      setDiskHist((p) => push(p, s.diskReadMB + s.diskWriteMB))
      setNetHist((p)  => push(p, s.netRxMB + s.netTxMB))
    }
    tick()
    timerRef.current = setInterval(tick, 2000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [id, vm])

  if (!vm) return (
    <div className={styles.notFound}>
      <p>VM not found</p>
      <button className={styles.backBtn} onClick={() => navigate('/')}>← Back</button>
    </div>
  )

  const isRunning = vm.state === 'running'
  const ramPct    = live && vm ? ((live.ramMB / vm.config.ramMB) * 100).toFixed(1) : '0'

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate(`/vm/${vm.id}`)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 2.5L4.5 7 9 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          {vm.name}
        </button>
        <h1 className={styles.title}>Resource Monitor</h1>
        <div className={`${styles.liveChip} ${isRunning ? styles.liveChipOn : ''}`}>
          {isRunning ? <><span className={styles.liveDot} aria-hidden="true"/>Live</> : 'VM not running'}
        </div>
      </div>

      {!isRunning && (
        <div className={styles.offlineBanner} role="status">
          Start the VM to see live resource statistics.
        </div>
      )}

      <div className={styles.grid}>
        <StatCard
          label="CPU Usage" value={live?.cpuPercent.toFixed(1) ?? '0'} unit="%"
          data={cpuHist} color="var(--accent-light)" max={100}
        />
        <StatCard
          label="Memory" value={ramPct} unit="%"
          data={ramHist} color="var(--green)" max={100}
        />
        <StatCard
          label="Disk I/O" value={live ? (live.diskReadMB + live.diskWriteMB).toFixed(2) : '0'} unit="MB/s"
          data={diskHist} color="var(--yellow)" max={20}
        />
        <StatCard
          label="Network" value={live ? (live.netRxMB + live.netTxMB).toFixed(2) : '0'} unit="MB/s"
          data={netHist} color="var(--purple)" max={10}
        />
      </div>

      {/* Detail row */}
      {live && (
        <div className={styles.detailRow}>
          <div className={styles.detailCard}>
            <div className={styles.detailLabel}>CPU</div>
            <div className={styles.gauge}>
              <div className={styles.gaugeFill} style={{ width: `${live.cpuPercent}%`, background: 'var(--accent)' }} />
            </div>
            <div className={styles.detailValue}>{live.cpuPercent.toFixed(1)}%</div>
          </div>
          <div className={styles.detailCard}>
            <div className={styles.detailLabel}>RAM Used</div>
            <div className={styles.gauge}>
              <div className={styles.gaugeFill} style={{ width: `${ramPct}%`, background: 'var(--green)' }} />
            </div>
            <div className={styles.detailValue}>
              {live.ramMB >= 1024 ? `${(live.ramMB / 1024).toFixed(1)} GB` : `${live.ramMB} MB`}
              {' / '}
              {vm.config.ramMB >= 1024 ? `${vm.config.ramMB / 1024} GB` : `${vm.config.ramMB} MB`}
            </div>
          </div>
          <div className={styles.detailCard}>
            <div className={styles.detailLabel}>Disk Read</div>
            <div className={styles.detailValue}>{live.diskReadMB.toFixed(2)} MB/s</div>
          </div>
          <div className={styles.detailCard}>
            <div className={styles.detailLabel}>Disk Write</div>
            <div className={styles.detailValue}>{live.diskWriteMB.toFixed(2)} MB/s</div>
          </div>
          <div className={styles.detailCard}>
            <div className={styles.detailLabel}>Net RX</div>
            <div className={styles.detailValue}>{live.netRxMB.toFixed(2)} MB/s</div>
          </div>
          <div className={styles.detailCard}>
            <div className={styles.detailLabel}>Net TX</div>
            <div className={styles.detailValue}>{live.netTxMB.toFixed(2)} MB/s</div>
          </div>
        </div>
      )}
    </div>
  )
}
