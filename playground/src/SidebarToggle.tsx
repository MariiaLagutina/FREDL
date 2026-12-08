import { SidebarIcon } from './icons.tsx'

/**
 * The one control that hides and shows the global navigation sidebar. Every
 * workspace places it immediately before its heading (Reading in its top
 * bar), where it stays while the sidebar is hidden.
 */
export function SidebarToggle({
  collapsed,
  sidebarId,
  className,
  onToggle,
}: {
  collapsed: boolean
  sidebarId: string
  className: string
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      className={className}
      aria-expanded={!collapsed}
      aria-controls={sidebarId}
      aria-label={collapsed ? 'Show navigation sidebar' : 'Hide navigation sidebar'}
      title={collapsed ? 'Show navigation' : 'Hide navigation'}
      onClick={onToggle}
    >
      <SidebarIcon />
    </button>
  )
}
