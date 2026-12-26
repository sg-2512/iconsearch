import { icons } from '../lib/icons'
import { blogPath, getBlogPosts } from '../lib/blog'
import { createPageMetadata } from '../lib/seo'
import HomeExperience from './components/HomeExperience'

const title = 'Free SVG Icons and Open-Source Icon Search | IconSearch'
const description = 'Find free SVG icons by keyword, library, style, or license. Customize size and color, download SVG files, or copy code for React, Vue, Svelte, and Tailwind.'

const homeMetadata = createPageMetadata({
  title,
  description,
  path: '/',
  keywords: [
    'free svg icons',
    'vector icons free download',
    'open source icon library',
    'commercial use svg icons',
    'royalty free vector icons',
    'svg icon search engine',
    'download svg icons free',
    'ui icons set',
    'web vector icons',
    'lucide icons',
    'heroicons',
    'tabler icons',
    'phosphor icons',
    'material symbols',
    'copy svg',
    'svg to jsx',
  ],
})

export const metadata = {
  ...homeMetadata,
  title: { absolute: title },
}

export default function Home() {
  const allRecentItems = getBlogPosts().slice(0, 3).map((post) => ({
    href: blogPath(post.slug),
    label: post.title,
    date: post.updated,
  }))

  return (
    <div suppressHydrationWarning>
      <HomeExperience initialLibraries={icons} recentItems={allRecentItems} />
    </div>
  )
}
