import overviewMd from './content/overview.md?raw'
import apiDevicesMd from './content/api-devices.md?raw'
import apiRenderMd from './content/api-render.md?raw'
import cliMd from './content/cli.md?raw'
import mcpMd from './content/mcp.md?raw'
import shortcutsMd from './content/shortcuts.md?raw'

export interface DocArticle {
  slug: string
  title: string
  category: string
  badge?: string
  content: string
}

export const DOCS_ARTICLES: DocArticle[] = [
  { ...({"slug":"overview","title":"Overview & Quick Start","category":"Getting Started"}), content: overviewMd },
  { ...({"slug":"api-devices","title":"List Devices","category":"HTTP API (curl)","badge":"GET"}), content: apiDevicesMd },
  { ...({"slug":"api-render","title":"Render Mockup","category":"HTTP API (curl)","badge":"POST"}), content: apiRenderMd },
  { ...({"slug":"cli","title":"Shell Helper (Any Folder)","category":"Automation","badge":"CLI"}), content: cliMd },
  { ...({"slug":"mcp","title":"MCP Server for AI Agents","category":"Automation","badge":"MCP"}), content: mcpMd },
  { ...({"slug":"shortcuts","title":"Keyboard Shortcuts & Studio","category":"Web Studio"}), content: shortcutsMd },
]
