import Image from 'next/image'
import Link from 'next/link'
import { blogCoverSize, blogPath, getBlogPosts } from '../../lib/blog'
import { createPageMetadata, generateBreadcrumbSchema, SITE_URL } from '../../lib/seo'
import styles from './blog.module.css'

export const metadata = createPageMetadata({
  title: 'SVG Icon Guides for Designers and React Developers',
  description: 'Learn how to choose UI icons, build a consistent icon system, use SVGs in React, and test icon accessibility with practical examples.',
  path: '/blog',
})

export default function BlogPage() {
  const posts = getBlogPosts()
  const schema = [
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Blog', url: '/blog' },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'IconSearch Blog',
      url: new URL(blogPath(), SITE_URL).href,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: posts.map((post, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: post.title,
          url: new URL(blogPath(post.slug), SITE_URL).href,
        })),
      },
    },
  ]

  return (
    <main className={styles.container}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <header className={`${styles.header} ${styles.indexHeader}`}>
        <p className={styles.category}>IconSearch Blog</p>
        <h1>SVG icon guides</h1>
        <p>Choose icons people recognize, build a consistent library, and ship accessible SVGs in React.</p>
      </header>
      <ul className={styles.posts}>
        {posts.map((post, index) => (
          <li key={post.slug}>
            <Link className={styles.postLink} href={blogPath(post.slug)}>
              <Image
                src={post.image}
                alt=""
                {...blogCoverSize}
                sizes={index === 0 ? '(max-width: 700px) 94vw, 560px' : '(max-width: 700px) 94vw, (max-width: 1000px) 44vw, 310px'}
                fetchPriority={index === 0 ? 'high' : undefined}
                loading={index === 0 ? 'eager' : undefined}
              />
              <div className={styles.postBody}>
                <p className={styles.category}>{post.category} <span>· {post.minutes} min read</span></p>
                <h2>{post.title}</h2>
                <p>{post.description}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
