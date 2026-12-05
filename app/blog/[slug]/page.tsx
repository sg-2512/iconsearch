import Image from 'next/image'
import Link from 'next/link'
import type { ComponentPropsWithoutRef } from 'react'
import { notFound } from 'next/navigation'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { blogCoverSize, blogHeadingId, blogPath, formatBlogDate, getBlogPost, getBlogPosts } from '../../../lib/blog'
import { createPageMetadata, generateBreadcrumbSchema, SITE_NAME, SITE_URL } from '../../../lib/seo'
import styles from '../blog.module.css'

type BlogPageProps = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return getBlogPosts().map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: BlogPageProps) {
  const post = getBlogPost((await params).slug)
  if (!post) notFound()
  const image = new URL(post.image, SITE_URL).href
  const metadata = createPageMetadata({
    title: post.title,
    description: post.description,
    path: blogPath(post.slug),
    type: 'article',
    image,
    imageAlt: post.imageAlt,
    imageWidth: blogCoverSize.width,
    imageHeight: blogCoverSize.height,
  })
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: 'article' as const,
      publishedTime: post.date,
      modifiedTime: post.updated,
      section: post.category,
    },
    twitter: { ...metadata.twitter, card: 'summary_large_image' as const, images: [{ url: image, alt: post.imageAlt }] },
  }
}

function ArticleHeading({ children, ...props }: ComponentPropsWithoutRef<'h2'>) {
  return <h2 {...props} id={typeof children === 'string' ? blogHeadingId(children) : undefined}>{children}</h2>
}

export default async function ArticlePage({ params }: BlogPageProps) {
  const post = getBlogPost((await params).slug)
  if (!post) notFound()
  const path = blogPath(post.slug)
  const url = new URL(path, SITE_URL).href
  const articleText = post.content.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '')
  const sections = [...articleText.matchAll(/^## (.+)$/gm)].map(([, heading]) => heading.trim())
  const related = getBlogPosts().filter((other) => other.slug !== post.slug)
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      mainEntityOfPage: url,
      image: {
        '@type': 'ImageObject',
        url: new URL(post.image, SITE_URL).href,
        ...blogCoverSize,
      },
      datePublished: post.date,
      dateModified: post.updated,
      articleSection: post.category,
      inLanguage: 'en',
      author: { '@type': 'Organization', name: `${SITE_NAME} Team`, url: `${SITE_URL}/about` },
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Blog', url: '/blog' },
      { name: post.title, url: path },
    ]),
  ]

  return (
    <main className={`${styles.container} ${styles.reading}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/blog">Blog</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{post.title}</span>
      </nav>
      <article>
        <header className={styles.header}>
          <p className={styles.category}>{post.category}</p>
          <h1>{post.title}</h1>
          <p>{post.description}</p>
          <p className={styles.byline}>
            <Link href="/about">IconSearch Team</Link>
            <span>Updated <time dateTime={post.updated}>{formatBlogDate.format(new Date(post.updated))}</time></span>
            <span>{post.minutes} min read</span>
          </p>
        </header>
        <Image
          className={styles.articleCover}
          src={post.image}
          alt={post.imageAlt}
          {...blogCoverSize}
          sizes="(max-width: 600px) 94vw, (max-width: 960px) 86vw, 720px"
          fetchPriority="high"
        />
        {sections.length > 0 && (
          <nav className={styles.contents} aria-labelledby="article-contents">
            <h2 id="article-contents">On this page</h2>
            <ul>
              {sections.map((heading) => (
                <li key={heading}><a href={`#${blogHeadingId(heading)}`}>{heading}</a></li>
              ))}
            </ul>
          </nav>
        )}
        <div className={styles.prose}>
          <MDXRemote source={post.content} components={{ h2: ArticleHeading }} options={{ mdxOptions: { format: 'md' }, blockJS: true }} />
          <p><Link href="/icon-search">Search the SVG icon catalog</Link></p>
        </div>
      </article>
      <section className={styles.related} aria-labelledby="related-guides">
        <h2 id="related-guides">Related guides</h2>
        <ul>
          {related.map((other) => (
            <li key={other.slug}><Link href={blogPath(other.slug)}>{other.title}</Link></li>
          ))}
        </ul>
      </section>
    </main>
  )
}
