import {
  DEFAULT_LAPTOP_MODEL_ID,
  DEFAULT_LAPTOP_VARIANT_ID,
  DEFAULT_PHONE_MODEL_ID,
  DEFAULT_PHONE_VARIANT_ID,
  STANDARD_RATIOS,
} from '@/data/presets'
import type { EditorState } from '@/types/editor'

function toSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`
}

/** Crisp embedded SaaS dashboard screenshot for the MacBook demo slide */
export const DEMO_DESKTOP_SCREENSHOT = toSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1040" viewBox="0 0 1600 1040">
  <defs>
    <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7c3aed" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#56b4ba"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="1040" fill="#faf7fb"/>
  <!-- Sidebar -->
  <rect width="270" height="1040" fill="#ffffff"/>
  <rect x="270" width="1" height="1040" fill="#ece6f0"/>
  <rect x="28" y="34" width="36" height="36" rx="10" fill="#632860"/>
  <text x="46" y="58" text-anchor="middle" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="18">S</text>
  <text x="76" y="58" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="20">Snaps Cloud</text>
  <!-- Sidebar Nav Items -->
  <rect x="20" y="108" width="230" height="44" rx="12" fill="#632860"/>
  <text x="44" y="136" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="15">Overview</text>
  <text x="44" y="192" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="15">Analytics</text>
  <text x="44" y="242" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="15">Projects</text>
  <text x="44" y="292" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="15">API &amp; Webhooks</text>
  <text x="44" y="342" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="15">Team Members</text>
  <!-- Header -->
  <text x="320" y="72" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="28">Product Overview</text>
  <text x="320" y="100" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="14">Last 30 days · Live edge telemetry</text>
  <rect x="1370" y="42" width="180" height="44" rx="12" fill="#632860"/>
  <text x="1460" y="69" text-anchor="middle" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="14">+ New Release</text>
  <!-- KPI Cards -->
  <rect x="320" y="136" width="290" height="132" rx="18" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="348" y="172" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="14">Monthly Revenue</text>
  <text x="348" y="220" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="34">$48,920</text>
  <rect x="515" y="198" width="68" height="26" rx="13" fill="#e6f7f5"/>
  <text x="549" y="216" text-anchor="middle" fill="#0d9488" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="13">+24.8%</text>

  <rect x="634" y="136" width="290" height="132" rx="18" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="662" y="172" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="14">Active Users</text>
  <text x="662" y="220" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="34">14,280</text>
  <rect x="828" y="198" width="68" height="26" rx="13" fill="#f3e8ff"/>
  <text x="862" y="216" text-anchor="middle" fill="#7c3aed" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="13">+18.2%</text>

  <rect x="948" y="136" width="290" height="132" rx="18" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="976" y="172" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="14">Conversion Rate</text>
  <text x="976" y="220" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="34">4.92%</text>
  <rect x="1142" y="198" width="68" height="26" rx="13" fill="#e6f7f5"/>
  <text x="1176" y="216" text-anchor="middle" fill="#0d9488" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="13">+1.4%</text>

  <rect x="1262" y="136" width="288" height="132" rx="18" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="1290" y="172" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="14">API Latency</text>
  <text x="1290" y="220" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="34">28 ms</text>
  <rect x="1454" y="198" width="68" height="26" rx="13" fill="#f3e8ff"/>
  <text x="1488" y="216" text-anchor="middle" fill="#632860" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="13">Edge</text>

  <!-- Main Chart Card -->
  <rect x="320" y="296" width="1230" height="430" rx="22" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="356" y="344" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="20">Growth Velocity</text>
  <text x="356" y="368" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="13">Daily active sessions &amp; mockups rendered</text>
  <!-- Gridlines -->
  <line x1="356" y1="430" x2="1510" y2="430" stroke="#f1edf4" stroke-width="1.5"/>
  <line x1="356" y1="510" x2="1510" y2="510" stroke="#f1edf4" stroke-width="1.5"/>
  <line x1="356" y1="590" x2="1510" y2="590" stroke="#f1edf4" stroke-width="1.5"/>
  <line x1="356" y1="670" x2="1510" y2="670" stroke="#f1edf4" stroke-width="1.5"/>
  <!-- Area & Line -->
  <path d="M356 640 C480 610, 560 530, 680 540 C800 550, 880 460, 1020 445 C1160 430, 1280 470, 1380 400 C1440 365, 1480 355, 1510 345 L1510 670 L356 670 Z" fill="url(#area)"/>
  <path d="M356 640 C480 610, 560 530, 680 540 C800 550, 880 460, 1020 445 C1160 430, 1280 470, 1380 400 C1440 365, 1480 355, 1510 345" fill="none" stroke="url(#accent)" stroke-width="5" stroke-linecap="round"/>
  <circle cx="1380" cy="400" r="9" fill="#ffffff" stroke="#7c3aed" stroke-width="4"/>

  <!-- Bottom Cards -->
  <rect x="320" y="754" width="600" height="240" rx="22" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="356" y="798" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="18">Top Channels</text>
  <rect x="356" y="828" width="440" height="14" rx="7" fill="#56b4ba"/>
  <rect x="356" y="868" width="350" height="14" rx="7" fill="#7c3aed"/>
  <rect x="356" y="908" width="260" height="14" rx="7" fill="#c084fc"/>
  <rect x="356" y="948" width="180" height="14" rx="7" fill="#f472b6"/>

  <rect x="950" y="754" width="600" height="240" rx="22" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="986" y="798" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="18">Recent Activity</text>
  <rect x="986" y="822" width="528" height="44" rx="12" fill="#faf7fb"/>
  <circle cx="1012" cy="844" r="8" fill="#56b4ba"/>
  <text x="1034" y="849" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="14">New Pro subscription · $49.00</text>
  <rect x="986" y="878" width="528" height="44" rx="12" fill="#faf7fb"/>
  <circle cx="1012" cy="900" r="8" fill="#7c3aed"/>
  <text x="1034" y="905" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="14">Webhook delivered · 200 OK (24 ms)</text>
  <rect x="986" y="934" width="528" height="44" rx="12" fill="#faf7fb"/>
  <circle cx="1012" cy="956" r="8" fill="#f472b6"/>
  <text x="1034" y="961" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="14">Mockup exported · 1920×1280 WebP</text>
</svg>
`)

/** Crisp embedded Mobile App screenshot for the iPhone demo slide */
export const DEMO_MOBILE_SCREENSHOT = toSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1300" viewBox="0 0 600 1300">
  <defs>
    <linearGradient id="mgrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#632860"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
  </defs>
  <rect width="600" height="1300" fill="#faf7fb"/>
  <text x="44" y="136" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="22">Good afternoon</text>
  <text x="44" y="182" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="36">Snaps Studio</text>
  <!-- Hero Card -->
  <rect x="36" y="220" width="528" height="250" rx="34" fill="url(#mgrad)"/>
  <text x="72" y="282" fill="rgba(255,255,255,0.75)" font-family="Inter,system-ui,sans-serif" font-size="20">Monthly Revenue</text>
  <text x="72" y="346" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="54">$48,920</text>
  <rect x="72" y="388" width="136" height="40" rx="20" fill="rgba(255,255,255,0.18)"/>
  <text x="140" y="415" text-anchor="middle" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="20">+24.8%</text>
  <!-- Mini Stats -->
  <rect x="36" y="500" width="252" height="170" rx="28" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="64" y="550" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="20">Visitors</text>
  <text x="64" y="616" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="40">14.2k</text>
  <rect x="312" y="500" width="252" height="170" rx="28" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <text x="340" y="550" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="20">Latency</text>
  <text x="340" y="616" fill="#0d9488" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="40">28 ms</text>
  <!-- Activity List -->
  <text x="44" y="736" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="26">Live Events</text>
  <rect x="36" y="766" width="528" height="110" rx="24" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <circle cx="88" cy="821" r="22" fill="#e6f7f5"/>
  <text x="132" y="814" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="22">Invoice #0412 Paid</text>
  <text x="132" y="846" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="18">Just now · $149.00</text>
  <rect x="36" y="896" width="528" height="110" rx="24" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <circle cx="88" cy="951" r="22" fill="#f3e8ff"/>
  <text x="132" y="944" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="22">New Signup</text>
  <text x="132" y="976" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="18">2 min ago · Pro Plan</text>
  <rect x="36" y="1026" width="528" height="110" rx="24" fill="#ffffff" stroke="#ece6f0" stroke-width="2"/>
  <circle cx="88" cy="1081" r="22" fill="#fce7f3"/>
  <text x="132" y="1074" fill="#18181b" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="22">Mockup Exported</text>
  <text x="132" y="1106" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="18">5 min ago · 2x PNG</text>
</svg>
`)

export function createDemoSlides(): EditorState[] {
  const slide1: EditorState = {
    canvasSize: STANDARD_RATIOS[1], // 3:2 (1920x1280)
    background: {
      kind: 'magic',
      magicColors: ['#faf7fb', '#632860', '#56b4ba', '#c5a8cf', '#f472b6'],
      magicPresetId: 'magic-8',
      padding: 48,
    },
    devices: [
      {
        id: 'demo-dev-1',
        modelId: DEFAULT_LAPTOP_MODEL_ID,
        variantId: DEFAULT_LAPTOP_VARIANT_ID,
        imageUrl: DEMO_DESKTOP_SCREENSHOT,
        imageFit: 'cover-top',
        visible: true,
        shadow: 'spread',
        shadowOpacity: 42,
        borderRadius: 16,
      },
      {
        id: 'demo-dev-2',
        modelId: DEFAULT_PHONE_MODEL_ID,
        variantId: DEFAULT_PHONE_VARIANT_ID,
        imageUrl: DEMO_MOBILE_SCREENSHOT,
        imageFit: 'cover-top',
        visible: true,
        shadow: 'spread',
        shadowOpacity: 45,
        borderRadius: 16,
      },
    ],
    selectedDeviceId: 'demo-dev-1',
    layout: 'laptop-phone-overlap',
    transform: {
      zoom: 100,
      offsetX: 0,
      offsetY: 0,
      tiltX: 0,
      tiltY: 0,
      tiltZ: 0,
    },
    text: {
      enabled: true,
      visible: true,
      lines: [{ id: 'demo-line-1', content: 'Snaps Studio' }],
      size: 52,
      position: 'top',
      align: 'center',
      verticalAlign: 'center',
      color: '#ffffff',
      fontFamily: 'Inter',
      fontWeight: 700,
      fontStyle: 'normal',
    },
    callouts: [
      {
        id: 'demo-logo-1',
        kind: 'logo',
        x: 10,
        y: 10,
        text: '',
        imageUrl: '/favicon.svg',
        corner: 'top-left',
        opacity: 95,
        borderRadius: 10,
        color: '#ffffff',
        size: 40,
        rotation: 0,
      },
    ],
  }

  const slide2: EditorState = {
    ...slide1,
    background: {
      ...slide1.background,
      magicPresetId: 'magic-4',
    },
    devices: [
      {
        id: 'demo-dev-3',
        modelId: DEFAULT_PHONE_MODEL_ID,
        variantId: DEFAULT_PHONE_VARIANT_ID,
        imageUrl: DEMO_MOBILE_SCREENSHOT,
        imageFit: 'cover-top',
        visible: true,
        shadow: 'spread',
        shadowOpacity: 50,
        borderRadius: 16,
      },
    ],
    selectedDeviceId: 'demo-dev-3',
    layout: 'single',
    text: {
      ...slide1.text,
      lines: [{ id: 'demo-line-2', content: 'Mobile Ready' }],
    },
    callouts: [],
  }

  return [slide1, slide2]
}
