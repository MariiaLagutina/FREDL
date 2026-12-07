// Which top-level surface the page shows. The application is the My questions
// page; "?pdf-viewer" opens the temporary technical PDF viewer instead
// (FE-READING.1). The viewer is not linked from the navigation.

export type Surface = 'app' | 'pdf-viewer'

export const PDF_VIEWER_PARAMETER = 'pdf-viewer'

export function selectSurface(search: string): Surface {
  return new URLSearchParams(search).has(PDF_VIEWER_PARAMETER) ? 'pdf-viewer' : 'app'
}
