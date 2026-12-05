import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import matter from 'gray-matter'

const blogDirectory = join(process.cwd(), 'content', 'blog')

type BlogMetadata = {
  title: string
  description: string
  category: string
  date: string
  updated: string
  imageAlt: string
}

export const blogCoverSize = { width: 1200, height: 630 }

function readingTime(content: string) {
  const text = content.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '')
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).length / 200))
}

export function getBlogPosts() {
  return readdirSync(blogDirectory)
    .filter((filename) => filename.endsWith('.md'))
    .map((filename) => {
      const { data, content } = matter(readFileSync(join(blogDirectory, filename), 'utf8'))
      const slug = filename.slice(0, -3)
      return {
        ...(data as BlogMetadata),
        slug,
        content,
        image: `/blog/images/${slug}.jpg`,
        minutes: readingTime(content),
      }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function getBlogPost(slug: string) {
  return getBlogPosts().find((post) => post.slug === slug)
}

export function blogPath(slug?: string): `/blog${string}` {
  return slug ? `/blog/${slug}` : '/blog'
}

export const formatBlogDate = new Intl.DateTimeFormat('en', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

export function blogHeadingId(heading: string) {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
