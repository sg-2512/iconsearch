import type { MetadataRoute } from 'next'
import { allLibraries } from '../data/library-catalog'
import snapshot from '../data/icon-search.snapshot.json'
import { staticPages } from '../data/static-pages'
import { CATEGORIES } from '../lib/categories'
import { COMPARISONS } from '../data/comparisons'
import { KEYWORD_HUBS } from '../data/keyword-hubs'
import { getIconSitemapChunk, TOTAL_ICON_SITEMAP_CHUNKS } from '../lib/icon-sitemaps'
import { SITE_URL } from '../lib/seo'
import { blogPath, getBlogPosts } from '../lib/blog'

const knownPageDates = new Map(staticPages.map((page) => [page.href, page.date]))
knownPageDates.set('/', '2026-12-04')
knownPageDates.set('/free-svg-icons', snapshot.generatedAt)
knownPageDates.set('/icon-search', snapshot.generatedAt)
knownPageDates.set('/logo-maker', '2026-12-04')
knownPageDates.set('/framer-template', '2026-07-31')
knownPageDates.set('/agents', '2026-08-15')
knownPageDates.set('/docs/agents', '2026-08-15')
knownPageDates.set('/directory', '2026-12-04')
knownPageDates.set('/stats', '2026-05-18')
knownPageDates.set('/licenses', '2026-05-20')
knownPageDates.set('/about', '2026-07-24')
knownPageDates.set('/contact', '2026-07-24')
knownPageDates.set('/privacy-policy', '2026-07-24')
knownPageDates.set('/terms', '2026-07-24')

// Framework dates
knownPageDates.set('/react-icons', '2026-08-20')
knownPageDates.set('/nextjs-icons', '2026-08-20')
knownPageDates.set('/tailwind-icons', '2026-08-20')
knownPageDates.set('/vue-icons', '2026-08-20')
knownPageDates.set('/svelte-icons', '2026-08-20')
knownPageDates.set('/typescript-icons', '2026-08-20')

// Plugin dates
knownPageDates.set('/figma-plugin', '2026-07-20')
knownPageDates.set('/vscode-extension', '2026-06-28')
knownPageDates.set('/chrome-extension', '2026-06-28')
knownPageDates.set('/framer-plugin', '2026-06-28')
knownPageDates.set('/webflow-extension', '2026-07-20')
knownPageDates.set('/canva-app', '2026-07-20')
knownPageDates.set('/adobe-plugin', '2026-07-20')
knownPageDates.set('/obsidian-plugin', '2026-07-20')
knownPageDates.set('/penpot-plugin', '2026-07-20')
knownPageDates.set('/raycast-extension', '2026-07-20')
knownPageDates.set('/jetbrains-plugin', '2026-07-20')
knownPageDates.set('/tailwind-plugin', '2026-07-20')
knownPageDates.set('/storybook-addon', '2026-07-20')
knownPageDates.set('/shopify-extension', '2026-07-20')
knownPageDates.set('/sketch-plugin', '2026-07-20')
knownPageDates.set('/wordpress-plugin', '2026-07-20')
knownPageDates.set('/powerpoint-addin', '2026-07-20')
knownPageDates.set('/google-slides-addon', '2026-07-20')

function entry(
  path: string,
  lastModified?: string,
  changeFrequency: 'daily' | 'weekly' | 'monthly' = 'weekly',
  priority = 0.7
): MetadataRoute.Sitemap[number] {
  return {
    url: new URL(path, SITE_URL).toString(),
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
  }
}

export async function generateSitemaps() {
  const iconChunks = Array.from({ length: TOTAL_ICON_SITEMAP_CHUNKS }, (_, i) => ({
    id: `icons-${i + 1}`,
  }))

  return [
    { id: 'core' },
    { id: 'categories' },
    { id: 'libraries' },
    { id: 'frameworks' },
    { id: 'plugins' },
    { id: 'comparisons' },
    { id: 'keywords' },
    ...iconChunks,
  ]
}

export default async function sitemap(
  props?: { id: Promise<string> } | { id: string }
): Promise<MetadataRoute.Sitemap> {
  const catalogModified = snapshot.generatedAt
  const sitemapId = await props?.id

  function blogEntries() {
    const posts = getBlogPosts()
    const latestUpdate = posts.map((post) => post.updated).sort().at(-1)
    return [
      entry(blogPath(), latestUpdate),
      ...posts.map((post) => ({
        ...entry(blogPath(post.slug), post.updated),
        images: [new URL(post.image, SITE_URL).href],
      })),
    ]
  }

  if (sitemapId === 'core') {
    return [
      ...blogEntries(),
      entry('/', knownPageDates.get('/'), 'daily', 1.0),
      entry('/free-svg-icons', catalogModified, 'daily', 0.9),
      entry('/icon-search', catalogModified, 'daily', 0.9),
      entry('/logo-maker', knownPageDates.get('/logo-maker'), 'weekly', 0.9),
      entry('/framer-template', knownPageDates.get('/framer-template')),
      entry('/agents', knownPageDates.get('/agents'), 'weekly', 0.8),
      entry('/docs/agents', knownPageDates.get('/docs/agents'), 'weekly', 0.8),
      entry('/directory', knownPageDates.get('/directory'), 'weekly', 0.8),
      entry('/stats', knownPageDates.get('/stats'), 'weekly', 0.75),
      entry('/licenses', knownPageDates.get('/licenses'), 'monthly', 0.7),
      entry('/about', knownPageDates.get('/about'), 'monthly', 0.5),
      entry('/contact', knownPageDates.get('/contact'), 'monthly', 0.5),
      entry('/privacy-policy', knownPageDates.get('/privacy-policy'), 'monthly', 0.3),
      entry('/terms', knownPageDates.get('/terms'), 'monthly', 0.3),
    ]
  }

  if (sitemapId === 'categories') {
    return [
      entry('/categories', catalogModified, 'weekly', 0.9),
      ...CATEGORIES.map((cat) =>
        entry(`/categories/${encodeURIComponent(cat.slug)}`, catalogModified, 'weekly', 0.85)
      ),
    ]
  }

  if (sitemapId === 'frameworks') {
    return [
      entry('/react-icons', knownPageDates.get('/react-icons'), 'weekly', 0.85),
      entry('/nextjs-icons', knownPageDates.get('/nextjs-icons'), 'weekly', 0.85),
      entry('/tailwind-icons', knownPageDates.get('/tailwind-icons'), 'weekly', 0.85),
      entry('/vue-icons', knownPageDates.get('/vue-icons'), 'weekly', 0.8),
      entry('/svelte-icons', knownPageDates.get('/svelte-icons'), 'weekly', 0.8),
      entry('/typescript-icons', knownPageDates.get('/typescript-icons'), 'weekly', 0.8),
    ]
  }

  if (sitemapId === 'plugins') {
    return [
      entry('/figma-plugin', knownPageDates.get('/figma-plugin'), 'weekly', 0.8),
      entry('/vscode-extension', knownPageDates.get('/vscode-extension'), 'weekly', 0.8),
      entry('/chrome-extension', knownPageDates.get('/chrome-extension'), 'weekly', 0.8),
      entry('/framer-plugin', knownPageDates.get('/framer-plugin'), 'weekly', 0.75),
      entry('/webflow-extension', knownPageDates.get('/webflow-extension'), 'weekly', 0.75),
      entry('/canva-app', knownPageDates.get('/canva-app'), 'weekly', 0.75),
      entry('/adobe-plugin', knownPageDates.get('/adobe-plugin'), 'weekly', 0.75),
      entry('/obsidian-plugin', knownPageDates.get('/obsidian-plugin'), 'weekly', 0.75),
      entry('/penpot-plugin', knownPageDates.get('/penpot-plugin'), 'weekly', 0.75),
      entry('/raycast-extension', knownPageDates.get('/raycast-extension'), 'weekly', 0.75),
      entry('/jetbrains-plugin', knownPageDates.get('/jetbrains-plugin'), 'weekly', 0.75),
      entry('/tailwind-plugin', knownPageDates.get('/tailwind-plugin'), 'weekly', 0.75),
      entry('/storybook-addon', knownPageDates.get('/storybook-addon'), 'weekly', 0.75),
      entry('/shopify-extension', knownPageDates.get('/shopify-extension'), 'weekly', 0.75),
      entry('/sketch-plugin', knownPageDates.get('/sketch-plugin'), 'weekly', 0.75),
      entry('/wordpress-plugin', knownPageDates.get('/wordpress-plugin'), 'weekly', 0.8),
      entry('/powerpoint-addin', knownPageDates.get('/powerpoint-addin'), 'weekly', 0.8),
      entry('/google-slides-addon', knownPageDates.get('/google-slides-addon'), 'weekly', 0.8),
    ]
  }

  if (sitemapId === 'libraries') {
    return allLibraries.map((library) =>
      entry(`/icons/${encodeURIComponent(library.slug)}`, catalogModified, 'weekly', 0.85)
    )
  }

  if (sitemapId === 'comparisons') {
    return [
      entry('/compare', '2026-09-27', 'weekly', 0.85),
      ...COMPARISONS.map((comp) =>
        entry(`/compare/${encodeURIComponent(comp.slug)}`, '2026-09-27', 'weekly', 0.8)
      ),
    ]
  }

  if (sitemapId === 'keywords') {
    return KEYWORD_HUBS.map((hub) =>
      entry(`/icons/search/${encodeURIComponent(hub.keyword)}`, catalogModified, 'weekly', 0.8)
    )
  }

  if (sitemapId && sitemapId.startsWith('icons-')) {
    const chunkNum = parseInt(sitemapId.replace('icons-', ''), 10)
    const icons = getIconSitemapChunk(chunkNum)
    return icons.map((item) => entry(item.path, item.lastModified, 'monthly', 0.6))
  }

  // Fallback if sitemap() is called without ID (e.g. legacy flat sitemap)
  return [
    ...blogEntries(),
    entry('/', knownPageDates.get('/'), 'daily', 1.0),
    entry('/free-svg-icons', catalogModified, 'daily', 0.9),
    entry('/icon-search', catalogModified, 'daily', 0.9),
    entry('/logo-maker', knownPageDates.get('/logo-maker'), 'weekly', 0.9),
    entry('/framer-template', knownPageDates.get('/framer-template')),
    entry('/react-icons', knownPageDates.get('/react-icons'), 'weekly', 0.85),
    entry('/nextjs-icons', knownPageDates.get('/nextjs-icons'), 'weekly', 0.85),
    entry('/tailwind-icons', knownPageDates.get('/tailwind-icons'), 'weekly', 0.85),
    entry('/vue-icons', knownPageDates.get('/vue-icons'), 'weekly', 0.8),
    entry('/svelte-icons', knownPageDates.get('/svelte-icons'), 'weekly', 0.8),
    entry('/typescript-icons', knownPageDates.get('/typescript-icons'), 'weekly', 0.8),
    entry('/agents', knownPageDates.get('/agents'), 'weekly', 0.8),
    entry('/docs/agents', knownPageDates.get('/docs/agents'), 'weekly', 0.8),
    entry('/directory', knownPageDates.get('/directory'), 'weekly', 0.8),
    entry('/stats', knownPageDates.get('/stats'), 'weekly', 0.75),
    entry('/licenses', knownPageDates.get('/licenses'), 'monthly', 0.7),
    entry('/figma-plugin', knownPageDates.get('/figma-plugin'), 'weekly', 0.8),
    entry('/vscode-extension', knownPageDates.get('/vscode-extension'), 'weekly', 0.8),
    entry('/chrome-extension', knownPageDates.get('/chrome-extension'), 'weekly', 0.8),
    entry('/framer-plugin', knownPageDates.get('/framer-plugin'), 'weekly', 0.75),
    entry('/webflow-extension', knownPageDates.get('/webflow-extension'), 'weekly', 0.75),
    entry('/canva-app', knownPageDates.get('/canva-app'), 'weekly', 0.75),
    entry('/adobe-plugin', knownPageDates.get('/adobe-plugin'), 'weekly', 0.75),
    entry('/obsidian-plugin', knownPageDates.get('/obsidian-plugin'), 'weekly', 0.75),
    entry('/penpot-plugin', knownPageDates.get('/penpot-plugin'), 'weekly', 0.75),
    entry('/raycast-extension', knownPageDates.get('/raycast-extension'), 'weekly', 0.75),
    entry('/jetbrains-plugin', knownPageDates.get('/jetbrains-plugin'), 'weekly', 0.75),
    entry('/tailwind-plugin', knownPageDates.get('/tailwind-plugin'), 'weekly', 0.75),
    entry('/storybook-addon', knownPageDates.get('/storybook-addon'), 'weekly', 0.75),
    entry('/shopify-extension', knownPageDates.get('/shopify-extension'), 'weekly', 0.75),
    entry('/sketch-plugin', knownPageDates.get('/sketch-plugin'), 'weekly', 0.75),
    entry('/wordpress-plugin', knownPageDates.get('/wordpress-plugin'), 'weekly', 0.8),
    entry('/powerpoint-addin', knownPageDates.get('/powerpoint-addin'), 'weekly', 0.8),
    entry('/google-slides-addon', knownPageDates.get('/google-slides-addon'), 'weekly', 0.8),
    entry('/about', knownPageDates.get('/about'), 'monthly', 0.5),
    entry('/contact', knownPageDates.get('/contact'), 'monthly', 0.5),
    entry('/privacy-policy', knownPageDates.get('/privacy-policy'), 'monthly', 0.3),
    entry('/terms', knownPageDates.get('/terms'), 'monthly', 0.3),
    entry('/compare', '2026-09-27', 'weekly', 0.85),
    ...COMPARISONS.map((comp) =>
      entry(`/compare/${encodeURIComponent(comp.slug)}`, '2026-09-27', 'weekly', 0.8)
    ),
    ...KEYWORD_HUBS.map((hub) =>
      entry(`/icons/search/${encodeURIComponent(hub.keyword)}`, catalogModified, 'weekly', 0.8)
    ),
    entry('/categories', catalogModified, 'weekly', 0.9),
    ...CATEGORIES.map((cat) =>
      entry(`/categories/${encodeURIComponent(cat.slug)}`, catalogModified, 'weekly', 0.85)
    ),
    ...allLibraries.map((library) =>
      entry(`/icons/${encodeURIComponent(library.slug)}`, catalogModified, 'weekly', 0.85)
    ),
  ]
}
