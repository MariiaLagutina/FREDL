// Temporary, adjustable design values for visual evaluation.
// Defaults are the owner-approved visual baseline (FE-VISUAL.3).

export interface DesignSettings {
  mascotSize: number
  wordmarkSize: number
  wordmarkWeight: number
  wordmarkLetterSpacing: number
  mascotWordmarkGap: number
  sidebarWidth: number
  pageHeadingSize: number
  sectionHeadingSize: number
  eyebrowSize: number
  eyebrowWeight: number
  eyebrowLetterSpacing: number
  thoughtSize: number
  cardPadding: number
  cardGap: number
  navFontSize: number
  navFontWeight: number
  navPaddingY: number
  navGap: number
}

export const DEFAULT_SETTINGS: DesignSettings = {
  mascotSize: 171,
  wordmarkSize: 40,
  wordmarkWeight: 700,
  wordmarkLetterSpacing: 1,
  mascotWordmarkGap: 5,
  sidebarWidth: 264,
  pageHeadingSize: 28,
  sectionHeadingSize: 22,
  eyebrowSize: 12,
  eyebrowWeight: 800,
  eyebrowLetterSpacing: 1.4,
  thoughtSize: 17,
  cardPadding: 20,
  cardGap: 16,
  navFontSize: 22,
  navFontWeight: 600,
  navPaddingY: 10,
  navGap: 6,
}

export interface ControlSpec {
  key: keyof DesignSettings
  label: string
  min: number
  max: number
  step: number
  unit: string
}

export interface ControlGroup {
  title: string
  controls: ControlSpec[]
}

// Weight ranges follow the variable axes of the selected fonts:
// Libre Baskerville 400–700, Inter 100–900.
export const CONTROL_GROUPS: ControlGroup[] = [
  {
    title: 'Brand lockup',
    controls: [
      { key: 'mascotSize', label: 'Mascot size', min: 80, max: 240, step: 1, unit: 'px' },
      { key: 'mascotWordmarkGap', label: 'Mascot–wordmark spacing', min: 0, max: 48, step: 1, unit: 'px' },
      { key: 'wordmarkSize', label: 'Wordmark size', min: 20, max: 56, step: 1, unit: 'px' },
      { key: 'wordmarkWeight', label: 'Wordmark weight', min: 400, max: 700, step: 10, unit: '' },
      { key: 'wordmarkLetterSpacing', label: 'Wordmark letter spacing', min: -2, max: 8, step: 0.1, unit: 'px' },
    ],
  },
  {
    title: 'Navigation',
    controls: [
      { key: 'navFontSize', label: 'Navigation font size', min: 14, max: 24, step: 1, unit: 'px' },
      { key: 'navFontWeight', label: 'Navigation font weight', min: 400, max: 700, step: 100, unit: '' },
      { key: 'navPaddingY', label: 'Navigation vertical padding', min: 4, max: 18, step: 1, unit: 'px' },
      { key: 'navGap', label: 'Navigation item gap', min: 0, max: 16, step: 1, unit: 'px' },
    ],
  },
  {
    title: 'Layout',
    controls: [
      { key: 'sidebarWidth', label: 'Sidebar width', min: 200, max: 360, step: 1, unit: 'px' },
      { key: 'cardPadding', label: 'Card padding', min: 8, max: 40, step: 1, unit: 'px' },
      { key: 'cardGap', label: 'Card spacing', min: 4, max: 40, step: 1, unit: 'px' },
    ],
  },
  {
    title: 'Typography',
    controls: [
      { key: 'pageHeadingSize', label: 'Page heading size', min: 20, max: 44, step: 1, unit: 'px' },
      { key: 'sectionHeadingSize', label: 'Section heading size', min: 16, max: 34, step: 1, unit: 'px' },
      { key: 'eyebrowSize', label: '“Your learning space” size', min: 9, max: 18, step: 0.5, unit: 'px' },
      { key: 'eyebrowWeight', label: '“Your learning space” weight', min: 100, max: 900, step: 100, unit: '' },
      { key: 'eyebrowLetterSpacing', label: '“Your learning space” letter spacing', min: 0, max: 4, step: 0.1, unit: 'px' },
      { key: 'thoughtSize', label: 'Thought text size', min: 13, max: 24, step: 0.5, unit: 'px' },
    ],
  },
]

export function settingsToCssVariables(s: DesignSettings): Record<string, string> {
  return {
    '--mascot-size': `${s.mascotSize}px`,
    '--wordmark-size': `${s.wordmarkSize}px`,
    '--wordmark-weight': `${s.wordmarkWeight}`,
    '--wordmark-letter-spacing': `${s.wordmarkLetterSpacing}px`,
    '--mascot-wordmark-gap': `${s.mascotWordmarkGap}px`,
    '--sidebar-width': `${s.sidebarWidth}px`,
    '--page-heading-size': `${s.pageHeadingSize}px`,
    '--section-heading-size': `${s.sectionHeadingSize}px`,
    '--eyebrow-size': `${s.eyebrowSize}px`,
    '--eyebrow-weight': `${s.eyebrowWeight}`,
    '--eyebrow-letter-spacing': `${s.eyebrowLetterSpacing}px`,
    '--thought-size': `${s.thoughtSize}px`,
    '--card-padding': `${s.cardPadding}px`,
    '--card-gap': `${s.cardGap}px`,
    '--nav-font-size': `${s.navFontSize}px`,
    '--nav-font-weight': `${s.navFontWeight}`,
    '--nav-padding-y': `${s.navPaddingY}px`,
    '--nav-gap': `${s.navGap}px`,
  }
}
