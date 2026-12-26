export type LegalDocType = 'privacy' | 'terms' | 'cookies'

export interface LegalSection {
  id: string
  title: string
  paragraphs: string[]
  bullets?: string[]
}

export interface LegalDocument {
  type: LegalDocType
  path: string
  title: string
  shortLabel: string
  updatedAt: string
  summary: string
  sections: LegalSection[]
}

export const LEGAL_DOC_LIST: Array<{ type: LegalDocType; path: string; label: string }> = [
  { type: 'privacy', path: '/privacy', label: 'Privacy' },
  { type: 'terms', path: '/terms', label: 'Terms' },
  { type: 'cookies', path: '/cookies', label: 'Cookies' },
]

export const LEGAL_DOCUMENTS: Record<LegalDocType, LegalDocument> = {
  privacy: {
    type: 'privacy',
    path: '/privacy',
    title: 'Privacy Policy — Snaps',
    shortLabel: 'Privacy',
    updatedAt: 'December 26, 2026',
    summary:
      'Snaps (snaps.ihorpelykh.com) is designed to process screenshots directly in your browser. Your uploaded images stay on your device unless you explicitly send them to our optional rendering API/CLI/MCP endpoint.',
    sections: [
      {
        id: 'controller',
        title: '1. Operator & Contact',
        paragraphs: [
          'Snaps is operated by Ihor Pelykh, an independent developer based in Ukraine. For any privacy or data-deletion questions, contact hello@ihorpelykh.com.',
        ],
      },
      {
        id: 'local-processing',
        title: '2. Client-Side Studio Processing',
        paragraphs: ['When using the web studio at snaps.ihorpelykh.com:'],
        bullets: [
          'Screenshots you drop or upload are stored locally in your browser via IndexedDB (database snaps_images_v1) and never uploaded to our servers.',
          'Your slides, layout preferences, and saved presets remain in browser localStorage.',
          'Clicking "Share" encodes preset styles (colors, dimensions, layout, text) directly into the URL fragment (#preset=…) in your browser without uploading screenshots or creating a server record.',
        ],
      },
      {
        id: 'api-rendering',
        title: '3. Optional HTTP API, CLI, and MCP Rendering',
        paragraphs: [
          'If you explicitly invoke the server-side render endpoint (services.api.ihorcore.com/v1/snaps/render) via HTTP, CLI, or MCP, your submitted image and parameters are processed transiently in memory to return the rendered output. Images are not permanently archived or used to train models.',
          'Standard technical request logs (timestamp, route, status code, requestId) may be kept briefly for security and rate-limiting.',
        ],
      },
      {
        id: 'third-parties',
        title: '4. External Resources',
        paragraphs: [
          'When you select custom web fonts inside the studio, your browser may request those font files from Google Fonts, which receives your standard HTTP request metadata under Google’s privacy policy.',
        ],
      },
      {
        id: 'rights',
        title: '5. Clearing Local Data & Your Rights',
        paragraphs: [
          'You can delete all local screenshots and presets at any time by clearing site data in your browser settings. For inquiries relating to the API or your privacy rights under Ukrainian Law No. 2297-VI and GDPR principles, email hello@ihorpelykh.com (response within 30 days).',
        ],
      },
    ],
  },
  terms: {
    type: 'terms',
    path: '/terms',
    title: 'Terms of Use — Snaps',
    shortLabel: 'Terms',
    updatedAt: 'December 26, 2026',
    summary:
      'Guidelines for using the Snaps browser studio, mockup library, shareable preset links, HTTP API, CLI, and MCP server.',
    sections: [
      {
        id: 'ownership',
        title: '1. Your Content & Ownership',
        paragraphs: [
          'You retain full ownership and copyright over every screenshot, image, logo, and text you load into Snaps. We claim no rights over your exported renders.',
          'You are responsible for ensuring you have the right to use any images, fonts, or trademarks you include in your mockups.',
        ],
      },
      {
        id: 'frames',
        title: '2. Device Mockups & Brand Names',
        paragraphs: [
          'Device frames and product names referenced in the studio catalog are used strictly for visual presentation and mockup composition. Third-party trademarks remain the property of their respective owners.',
        ],
      },
      {
        id: 'api-limits',
        title: '3. Acceptable Use of API, CLI & MCP',
        paragraphs: ['When automating renders through our API, CLI, or MCP tools, you agree not to:'],
        bullets: [
          'Submit unlawful, infringing, or malicious payloads.',
          'Circumvent rate limits or overload the rendering service.',
          'Attempt unauthorized access to backend infrastructure.',
        ],
      },
      {
        id: 'warranty',
        title: '4. Availability & Governing Law',
        paragraphs: [
          'Snaps is provided "as is" without warranties of uninterrupted uptime or permanent browser storage compatibility. These Terms are governed by the laws of Ukraine. Contact: hello@ihorpelykh.com.',
        ],
      },
    ],
  },
  cookies: {
    type: 'cookies',
    path: '/cookies',
    title: 'Cookies & Browser Storage — Snaps',
    shortLabel: 'Cookies',
    updatedAt: 'December 26, 2026',
    summary:
      'Snaps does not set tracking or advertising cookies. All persistence happens locally via IndexedDB and localStorage in your browser.',
    sections: [
      {
        id: 'no-cookies',
        title: '1. Zero Tracking Cookies',
        paragraphs: [
          'The Snaps web studio does not set advertising cookies, analytics cookies, or cross-site tracking identifiers.',
        ],
      },
      {
        id: 'storage-keys',
        title: '2. Local Storage & IndexedDB Used',
        paragraphs: ['To keep your workspace between visits, Snaps stores the following locally:'],
        bullets: [
          'snaps_images_v1 (IndexedDB) — uploaded screenshot blobs per slide and device slot.',
          'snaps_workspace_v1 (localStorage) — current slides, device styles, text, and canvas size.',
          'snaps_presets_v1 (localStorage) — custom presets you save inside the studio.',
          'snaps-left-open, snaps-right-open (localStorage) — whether the left and right inspector panels are expanded.',
        ],
      },
      {
        id: 'manage',
        title: '3. Managing or Removing Data',
        paragraphs: [
          'Because all studio data lives on your device, clearing your browser’s site storage removes every image, preset, and layout setting immediately. Questions: hello@ihorpelykh.com.',
        ],
      },
    ],
  },
}
