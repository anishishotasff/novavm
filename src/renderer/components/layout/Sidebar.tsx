import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { OSIcon } from '../ui/OSIcon'
import styles from './Sidebar.module.css'

function VMStateIndicator({ state }: { state: string }) {
  if (state === 'running') return <span className={`${styles.dot} ${styles.dotGreen}`} title="Running" />
  if (state === 'paused')  return <span className={`${styles.dot} ${styles.dotYellow}`} title="Paused" />
  if (state === 'error')   return <span className={`${styles.dot} ${styles.dotRed}`} title="Error" />
  return <span className={`${styles.dot} ${styles.dotGray}`} title="Powered off" />
}

export function Sidebar() {
  const vms = useAppStore((s) => s.vms)
  const navigate = useNavigate()

  return (
    <aside className={styles.sidebar} aria-label="Navigation">
      {/* ── Top nav ── */}
      <nav className={styles.topNav} aria-label="Primary">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}
        >
          <span className={styles.navIcon}>
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <rect x="1" y="1" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
              <rect x="8.5" y="1" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
              <rect x="1" y="8.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
              <rect x="8.5" y="8.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </span>
          <span>Library</span>
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}
        >
          <span className={styles.navIcon}>
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <circle cx="7.5" cy="7.5" r="2" stroke="currentColor" strokeWidth="1.3" />
              <path d="M7.5 1v1.5M7.5 12.5V14M1 7.5h1.5M12.5 7.5H14M2.9 2.9l1.1 1.1M11 11l1.1 1.1M12.1 2.9L11 4M4 11l-1.1 1.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </span>
          <span>Settings</span>
        </NavLink>
      </nav>

      {/* ── VM list ── */}
      <div className={styles.vmSection}>
        <div className={styles.vmHeader}>
          <span className={styles.vmHeaderLabel}>Virtual Machines</span>
          <button
            className={styles.addBtn}
            onClick={() => navigate('/create')}
            title="New Virtual Machine"
            aria-label="Create new virtual machine"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {vms.length === 0 && (
          <div className={styles.vmEmpty}>
            <span>No VMs yet</span>
          </div>
        )}

        <ul className={styles.vmList} role="list">
          {vms.map((vm) => (
            <li key={vm.id} role="listitem">
              <NavLink
                to={`/vm/${vm.id}`}
                className={({ isActive }) => `${styles.vmItem} ${isActive ? styles.vmActive : ''}`}
                aria-label={`${vm.name} — ${vm.state}`}
              >
                <span className={styles.vmOsIcon}>
                  <OSIcon family={vm.config.osFamily} size={20} />
                </span>
                <span className={styles.vmInfo}>
                  <span className={styles.vmName}>{vm.name}</span>
                  <span className={styles.vmMeta}>
                    {vm.config.cpuCores} CPU · {vm.config.ramMB >= 1024 ? `${vm.config.ramMB / 1024}GB` : `${vm.config.ramMB}MB`}
                  </span>
                </span>
                <VMStateIndicator state={vm.state} />
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
