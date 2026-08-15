import React from 'react'
import type { OSFamily } from '../../../shared/types'

interface Props {
  family: OSFamily
  size?: number
  className?: string
}

/** Platform-neutral OS icons — original SVG artwork, no proprietary assets. */
export function OSIcon({ family, size = 24, className }: Props) {
  const s = size
  switch (family) {
    case 'windows':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="2.5" width="8.5" height="8.5" rx="1.5" fill="#5b7fff" />
          <rect x="13"   y="2.5" width="8.5" height="8.5" rx="1.5" fill="#5b7fff" opacity=".75" />
          <rect x="2.5"  y="13"  width="8.5" height="8.5" rx="1.5" fill="#5b7fff" opacity=".75" />
          <rect x="13"   y="13"  width="8.5" height="8.5" rx="1.5" fill="#5b7fff" opacity=".5" />
        </svg>
      )
    case 'linux':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="13.5" rx="5.5" ry="6.5" stroke="#f0c040" strokeWidth="1.4" />
          <ellipse cx="12" cy="9.5"  rx="3.8" ry="4.5" fill="var(--bg-3,#1c1f28)" stroke="#f0c040" strokeWidth="1.2" />
          <circle  cx="10.4" cy="8.5" r=".9"  fill="#f0c040" />
          <circle  cx="13.6" cy="8.5" r=".9"  fill="#f0c040" />
          <path d="M9.5 11.5c.8.6 2.2 1 3 0" stroke="#f0c040" strokeWidth="1" strokeLinecap="round" />
          <path d="M8 20s-.5 1.5.5 2M16 20s.5 1.5-.5 2" stroke="#f0c040" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )
    case 'macos':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M15.5 4.5c-.5-1-1.5-1.8-2.5-2 0 1.2.5 2.2 1.5 2.8" stroke="#a0a8c0" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M7 9.5C5.5 11.5 5 14.5 6 17c.7 1.8 1.8 3.5 3.2 3.5.8 0 1.3-.5 2.8-.5s2 .5 2.8.5c1.4 0 2.5-1.7 3.2-3.5 1-2.5.5-5.5-1-7.5-1-1.3-2.5-2-4-2S8 8.2 7 9.5z" stroke="#a0a8c0" strokeWidth="1.3" fill="none" />
        </svg>
      )
    case 'other':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#5e6578" strokeWidth="1.4" />
          <ellipse cx="12" cy="12" rx="3.8" ry="9" stroke="#5e6578" strokeWidth="1.2" />
          <path d="M3 12h18M3.8 7.5h16.4M3.8 16.5h16.4" stroke="#5e6578" strokeWidth="1.1" />
        </svg>
      )
    default: return null
  }
}
