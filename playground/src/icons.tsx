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

export function ChevronLeftIcon() {
  return (
    <LineIcon size={18}>
      <path d="M15 6l-6 6 6 6" />
    </LineIcon>
  )
}

export function ChevronRightIcon() {
  return (
    <LineIcon size={18}>
      <path d="M9 6l6 6-6 6" />
    </LineIcon>
  )
}

export function ZoomOutIcon() {
  return (
    <LineIcon size={18}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L20.5 20.5M8 10.5h5" />
    </LineIcon>
  )
}

export function ZoomInIcon() {
  return (
    <LineIcon size={18}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L20.5 20.5M8 10.5h5M10.5 8v5" />
    </LineIcon>
  )
}

export function SidebarIcon() {
  return (
    <LineIcon size={18}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </LineIcon>
  )
}

export function PanelRightIcon() {
  return (
    <LineIcon size={18}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M15 4v16" />
    </LineIcon>
  )
}

export function ChevronDownIcon() {
  return (
    <LineIcon size={16}>
      <path d="M6 9l6 6 6-6" />
    </LineIcon>
  )
}

export function PositionIcon() {
  return (
    <LineIcon size={17}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2.5" />
    </LineIcon>
  )
}

export function BookmarkIcon() {
  return (
    <LineIcon size={17}>
      <path d="M7 4.5h10v15l-5-3.5-5 3.5z" />
    </LineIcon>
  )
}

export function HighlightIcon() {
  return (
    <LineIcon size={17}>
      <path d="M14 4l6 6-9.5 9.5H4.5v-6z" />
      <path d="M11.5 6.5l6 6" />
    </LineIcon>
  )
}

export function NoteIcon() {
  return (
    <LineIcon size={17}>
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M8.5 9h7M8.5 13h7M8.5 17h4" />
    </LineIcon>
  )
}

export function QuestionMarkIcon() {
  return (
    <LineIcon size={17}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.75 9.5a2.25 2.25 0 0 1 4.25 1c0 1.5-2 1.75-2 3.25" />
      <circle cx="12" cy="16.75" r="0.5" fill="currentColor" />
    </LineIcon>
  )
}

export function ThoughtIcon() {
  return (
    <LineIcon size={17}>
      <path d="M9 17.5h6M10 20h4" />
      <path d="M8.5 14.5c-1.5-1-2.5-2.7-2.5-4.7a6 6 0 1 1 12 0c0 2-1 3.7-2.5 4.7-.5.4-.8 1-.8 1.5H9.3c0-.5-.3-1.1-.8-1.5z" />
    </LineIcon>
  )
}

export function ReturnLaterIcon() {
  return (
    <LineIcon size={17}>
      <path d="M9 10L4.5 14.5 9 19" />
      <path d="M5 14.5h9a5 5 0 0 0 0-10H11" />
    </LineIcon>
  )
}
