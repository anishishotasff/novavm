import React from 'react'
import styles from './Badge.module.css'
import clsx from 'clsx'

type Variant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'

interface Props {
  label: string
  variant?: Variant
  dot?: boolean
}

export function Badge({ label, variant = 'neutral', dot = false }: Props) {
  return (
    <span className={clsx(styles.badge, styles[variant])} role="status" aria-label={label}>
      {dot && <span className={styles.dot} aria-hidden="true" />}
      {label}
    </span>
  )
}
