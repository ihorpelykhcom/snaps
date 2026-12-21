export type GoogleFontCategory = 'sans' | 'serif' | 'display' | 'mono' | 'handwriting'

export interface GoogleFontEntry {
  family: string
  category: GoogleFontCategory
  weights?: number[]
  italic?: boolean
}

export const GOOGLE_FONTS_CATALOG: GoogleFontEntry[] = [
  // Sans-Serif (great Latin + Cyrillic coverage)
  { family: 'Inter', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Manrope', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Plus Jakarta Sans', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Onest', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Golos Text', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Montserrat', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Rubik', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'DM Sans', category: 'sans', weights: [400, 500, 700] },
  { family: 'Outfit', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Sora', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Space Grotesk', category: 'sans', weights: [400, 500, 600, 700] },
  { family: 'Bricolage Grotesque', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Poppins', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Raleway', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Nunito', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Roboto', category: 'sans', weights: [400, 500, 700, 900] },
  { family: 'Open Sans', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Lato', category: 'sans', weights: [400, 700, 900] },
  { family: 'Work Sans', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Urbanist', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Geist', category: 'sans', weights: [400, 500, 600, 700, 800] },
  { family: 'Wix Madefor Display', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Exo 2', category: 'sans', weights: [400, 600, 700, 800] },
  { family: 'Jost', category: 'sans', weights: [400, 500, 600, 700] },
  { family: 'Comfortaa', category: 'sans', weights: [400, 600, 700] },
  { family: 'IBM Plex Sans', category: 'sans', weights: [400, 500, 600, 700] },

  // Serif
  { family: 'Playfair Display', category: 'serif', weights: [400, 600, 700], italic: true },
  { family: 'Cormorant Garamond', category: 'serif', weights: [400, 600, 700], italic: true },
  { family: 'Instrument Serif', category: 'serif', weights: [400], italic: true },
  { family: 'Fraunces', category: 'serif', weights: [400, 600, 700], italic: true },
  { family: 'Lora', category: 'serif', weights: [400, 600, 700], italic: true },
  { family: 'Merriweather', category: 'serif', weights: [400, 700, 900], italic: true },
  { family: 'PT Serif', category: 'serif', weights: [400, 700], italic: true },
  { family: 'Libre Baskerville', category: 'serif', weights: [400, 700], italic: true },
  { family: 'DM Serif Display', category: 'serif', weights: [400], italic: true },
  { family: 'Prata', category: 'serif', weights: [400] },
  { family: 'Philosopher', category: 'serif', weights: [400, 700], italic: true },
  { family: 'Yeseva One', category: 'serif', weights: [400] },
  { family: 'Newsreader', category: 'serif', weights: [400, 600, 700], italic: true },
  { family: 'Bitter', category: 'serif', weights: [400, 600, 700] },

  // Display / Impact
  { family: 'Unbounded', category: 'display', weights: [400, 600, 700, 800] },
  { family: 'Syne', category: 'display', weights: [500, 700, 800] },
  { family: 'Bebas Neue', category: 'display', weights: [400] },
  { family: 'Oswald', category: 'display', weights: [400, 600, 700] },
  { family: 'Anton', category: 'display', weights: [400] },
  { family: 'Archivo Black', category: 'display', weights: [400] },
  { family: 'Alumni Sans', category: 'display', weights: [600, 700, 800] },
  { family: 'Dela Gothic One', category: 'display', weights: [400] },
  { family: 'Righteous', category: 'display', weights: [400] },
  { family: 'Russo One', category: 'display', weights: [400] },
  { family: 'Chakra Petch', category: 'display', weights: [500, 600, 700] },
  { family: 'Cinzel', category: 'display', weights: [400, 600, 700] },

  // Monospace
  { family: 'JetBrains Mono', category: 'mono', weights: [400, 500, 600, 700] },
  { family: 'Fira Code', category: 'mono', weights: [400, 500, 600, 700] },
  { family: 'IBM Plex Mono', category: 'mono', weights: [400, 500, 600, 700] },
  { family: 'Space Mono', category: 'mono', weights: [400, 700] },
  { family: 'Roboto Mono', category: 'mono', weights: [400, 500, 700] },
  { family: 'Source Code Pro', category: 'mono', weights: [400, 600, 700] },

  // Handwriting / Script
  { family: 'Caveat', category: 'handwriting', weights: [400, 600, 700] },
  { family: 'Pacifico', category: 'handwriting', weights: [400] },
  { family: 'Marck Script', category: 'handwriting', weights: [400] },
  { family: 'Bad Script', category: 'handwriting', weights: [400] },
  { family: 'Dancing Script', category: 'handwriting', weights: [400, 600, 700] },
  { family: 'Satisfy', category: 'handwriting', weights: [400] },
]

const loadedFamilies = new Set<string>()

/**
 * Dynamically injects a Google Fonts stylesheet for one or more font families.
 * Deduplicates already-loaded fonts so each family is only fetched once.
 */
export function loadGoogleFonts(families: string[]): void {
  if (typeof document === 'undefined') return
  const toLoad = families
    .map((f) => f.trim())
    .filter((f) => f.length > 0 && !loadedFamilies.has(f))

  if (toLoad.length === 0) return

  for (const f of toLoad) {
    loadedFamilies.add(f)
  }

  // Batch up to 10 families per stylesheet request to stay well within URL length limits
  for (let i = 0; i < toLoad.length; i += 10) {
    const chunk = toLoad.slice(i, i + 10)
    const params = chunk
      .map((family) => {
        const entry = GOOGLE_FONTS_CATALOG.find(
          (g) => g.family.toLowerCase() === family.toLowerCase(),
        )
        const encoded = encodeURIComponent(family).replace(/%20/g, '+')
        if (entry?.italic) {
          const w = (entry.weights ?? [400, 700]).sort((a, b) => a - b)
          const tuples = [
            ...w.map((wt) => `0,${wt}`),
            ...w.map((wt) => `1,${wt}`),
          ].join(';')
          return `family=${encoded}:ital,wght@${tuples}`
        }
        if (entry?.weights && entry.weights.length > 0) {
          return `family=${encoded}:wght@${entry.weights.join(';')}`
        }
        return `family=${encoded}:ital,wght@0,400;0,600;0,700;1,400`
      })
      .join('&')

    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.crossOrigin = 'anonymous'
    link.href = `https://fonts.googleapis.com/css2?${params}&display=swap`
    document.head.appendChild(link)
  }
}
