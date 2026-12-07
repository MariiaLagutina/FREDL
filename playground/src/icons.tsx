import type { ReactNode } from 'react'

// Functional outline icons, 24 × 24, drawn in the current text colour.

export function LineIcon({ size = 24, children }: { size?: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  )
}

export function MicrophoneIcon() {
  return (
    <LineIcon>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </LineIcon>
  )
}

export function SaveIcon() {
  return (
    <LineIcon>
      <path d="M5.75 3.75H16.2l4.05 4.05v10.45a2 2 0 0 1-2 2H5.75a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2z" />
      <path d="M8 3.75v4.5h7v-4.5" />
      <rect x="7.25" y="13" width="9.5" height="7.25" rx="1" />
    </LineIcon>
  )
}

export function ExpandIcon() {
  return (
    <LineIcon size={18}>
      <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
    </LineIcon>
  )
}

/** Three vertical dots for an actions menu. */
export function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <circle cx="12" cy="5.5" r="1.7" />
        <circle cx="12" cy="12" r="1.7" />
        <circle cx="12" cy="18.5" r="1.7" />
      </g>
    </svg>
  )
}

export function TrashIcon() {
  return (
    <LineIcon size={18}>
      <path d="M4 6.5h16M9.5 6.5V4.75a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V6.5" />
      <path d="M6.25 6.5l.9 12.6a1.75 1.75 0 0 0 1.75 1.65h6.2a1.75 1.75 0 0 0 1.75-1.65l.9-12.6" />
      <path d="M10 10.5v6.25M14 10.5v6.25" />
    </LineIcon>
  )
}

export function EditIcon() {
  return (
    <LineIcon size={18}>
      <path d="M14.5 5.5l4 4M4 20l1-4.5L15.75 4.75a1.77 1.77 0 0 1 2.5 0l1 1a1.77 1.77 0 0 1 0 2.5L8.5 19z" />
    </LineIcon>
  )
}
