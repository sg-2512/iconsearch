export type ComparisonItem = {
  slug: string
  title: string
  subtitle: string
  description: string
  libA: {
    slug: string
    name: string
    iconCount: number
    license: string
    gridSize: string
    strokeWidth: string
    weights: string[]
    packageNpm: string
    bundleImpact: string
    primaryStrengths: string[]
    bestFor: string
  }
  libB: {
    slug: string
    name: string
    iconCount: number
    license: string
    gridSize: string
    strokeWidth: string
    weights: string[]
    packageNpm: string
    bundleImpact: string
    primaryStrengths: string[]
    bestFor: string
  }
  winnerCategory: {
    catalogBreadth: string
    tailwindIntegration: string
    styleVersatility: string
    bundleEfficiency: string
    maintenanceActivity: string
  }
  commonIcons: string[] // icon names to render side-by-side
  verdict: string
  faqs: { q: string; a: string }[]
}

export const COMPARISONS: ComparisonItem[] = [
  {
    slug: 'lucide-vs-heroicons',
    title: 'Lucide vs Heroicons: In-Depth SVG & React Icon Comparison',
    subtitle: 'Which icon system is right for your React, Next.js, and Tailwind CSS stack?',
    description: 'Detailed technical and visual comparison between Lucide Icons and Heroicons. Compare icon counts (1,959 vs 288), stroke flexibility, package sizes, tree-shaking, and Tailwind CSS ergonomics.',
    libA: {
      slug: 'lucide-icons',
      name: 'Lucide Icons',
      iconCount: 1959,
      license: 'ISC',
      gridSize: '24x24',
      strokeWidth: 'Customizable (default 2px)',
      weights: ['Outline / Stroke', 'Filled (subset)'],
      packageNpm: 'lucide-react',
      bundleImpact: '~1.5KB per imported icon with ESM tree-shaking',
      primaryStrengths: [
        'Massive 1,959+ icon catalog covering SaaS, dev tools, and enterprise UI',
        'Customizable strokeWidth, absoluteStrokeWidth, and size props out of the box',
        'Active community with weekly releases and new glyph contributions',
        'Direct multi-framework support: React, Vue 3, Svelte, Preact, Angular'
      ],
      bestFor: 'Complex web applications, SaaS dashboards, and teams needing consistent, high-variety vector iconography.'
    },
    libB: {
      slug: 'heroicons',
      name: 'Heroicons',
      iconCount: 288,
      license: 'MIT',
      gridSize: '24x24 (Outline/Solid), 20x20 (Mini), 16x16 (Micro)',
      strokeWidth: '1.5px (24px outline), fixed fills on solid/mini/micro',
      weights: ['Outline (24px)', 'Solid (24px)', 'Mini (20px)', 'Micro (16px)'],
      packageNpm: '@heroicons/react',
      bundleImpact: '~1.2KB per imported icon with ESM tree-shaking',
      primaryStrengths: [
        'Designed specifically for Tailwind CSS and Tailwind UI by Steve Schoger',
        'Four dedicated optical sizes with tailored geometry for small viewports',
        'Ultra-curated design system aesthetic with zero visual clutter',
        'Zero setup needed with standard Tailwind typography and sizing utilities'
      ],
      bestFor: 'Marketing sites, clean landing pages, and Tailwind-first apps requiring tight optical sizes for small button labels.'
    },
    winnerCategory: {
      catalogBreadth: 'Lucide (1,959 icons vs 288 icons)',
      tailwindIntegration: 'Tie (both work seamlessly with standard Tailwind utility classes)',
      styleVersatility: 'Heroicons for optical sizing (16px/20px/24px); Lucide for stroke-width scaling',
      bundleEfficiency: 'Tie (both support fine-grained ESM tree-shaking)',
      maintenanceActivity: 'Lucide (very high commit frequency and community growth)'
    },
    commonIcons: ['arrow-right', 'user', 'settings', 'search', 'heart', 'shopping-cart', 'bell', 'check'],
    verdict: 'If you are building an extensive dashboard, SaaS product, or multi-faceted application, Lucide is the clear winner due to its 1,959+ icons and stroke versatility. If you are building a tailored marketing page or a minimalist Tailwind application with fewer than 50 distinct actions, Heroicons offers unmatched optical tuning for 16px and 20px button micro-copy.',
    faqs: [
      {
        q: 'Can I use both Lucide and Heroicons in the same Next.js project?',
        a: 'Yes. Because both libraries use ESM named exports, bundling both packages will only include the exact icons you import. However, keeping stroke widths and border-radii visually harmonized across your UI is easier when sticking to one primary system.'
      },
      {
        q: 'How do I migrate from Heroicons to Lucide React?',
        a: 'Replace `@heroicons/react/24/outline` with `lucide-react`. Most icon names map directly (e.g., `ChevronRightIcon` becomes `ChevronRight`, `UserIcon` becomes `User`). Lucide components accept `size`, `strokeWidth`, and standard `className` attributes.'
      },
      {
        q: 'Are both Lucide and Heroicons free for commercial use?',
        a: 'Yes. Heroicons is licensed under MIT and Lucide is licensed under the ISC license (which is functionally equivalent to MIT/BSD). Both are 100% free for commercial SaaS and client projects.'
      }
    ]
  },
  {
    slug: 'lucide-vs-tabler-icons',
    title: 'Lucide vs Tabler Icons: 1,959 vs 6,146 Open-Source Icons Compared',
    subtitle: 'Which high-capacity icon set offers better consistency, bundle performance, and developer experience?',
    description: 'Compare Lucide and Tabler Icons side by side. Explore icon density, stroke geometry, React components, filled vs stroke styles, and npm package sizes.',
    libA: {
      slug: 'lucide-icons',
      name: 'Lucide Icons',
      iconCount: 1959,
      license: 'ISC',
      gridSize: '24x24',
      strokeWidth: '2px (adjustable)',
      weights: ['Outline', 'Filled subsets'],
      packageNpm: 'lucide-react',
      bundleImpact: 'Optimal (~1.5KB / icon)',
      primaryStrengths: [
        'Strict geometric design guidelines ensuring consistent visual weight across all icons',
        'Official fork of Feather Icons with strong community governance',
        'Official native wrappers for React, Vue, Svelte, React Native, and Flutter'
      ],
      bestFor: 'Teams prioritizing hyper-consistent visual harmony across SaaS interfaces.'
    },
    libB: {
      slug: 'tabler-icons',
      name: 'Tabler Icons',
      iconCount: 6146,
      license: 'MIT',
      gridSize: '24x24',
      strokeWidth: '2px (adjustable)',
      weights: ['Outline', 'Filled (extensive dedicated filled library)'],
      packageNpm: '@tabler/icons-react',
      bundleImpact: 'Optimal (~1.6KB / icon)',
      primaryStrengths: [
        'Enormous catalog of 6,146+ vector icons covering niche domains, math, astronomy, and brand logos',
        'Dedicated filled versions for thousands of icons',
        'Generous MIT license with zero restrictions'
      ],
      bestFor: 'Large applications requiring obscure or specialized iconography without needing to create custom SVG paths.'
    },
    winnerCategory: {
      catalogBreadth: 'Tabler Icons (6,146 icons)',
      tailwindIntegration: 'Tie (both accept className and strokeWidth props)',
      styleVersatility: 'Tabler Icons (separate outline and filled variants)',
      bundleEfficiency: 'Lucide (slightly lighter types and faster build indexing)',
      maintenanceActivity: 'Tie (both are actively maintained)'
    },
    commonIcons: ['home', 'calendar', 'mail', 'phone', 'trash', 'edit', 'folder', 'star'],
    verdict: 'Lucide provides tighter visual standardization, making it the favorite for clean, premium web applications. Tabler Icons is unmatched if you need an exhaustive library of 6,146+ icons with dedicated filled variants and domain-specific symbols.',
    faqs: [
      {
        q: 'Why does Tabler have more icons than Lucide?',
        a: 'Tabler covers many specialized domains including physics, hardware, vehicle controls, and niche UI states, alongside separate filled variants for many outlines.'
      },
      {
        q: 'Which library is faster to compile in Vite and Next.js Turbopack?',
        a: 'Lucide compiles slightly faster because its TypeScript declaration index is smaller (~2k components vs ~6k components). In production builds with tree-shaking enabled, runtime performance is identical.'
      }
    ]
  },
  {
    slug: 'feather-icons-alternatives',
    title: 'Best Feather Icons Alternatives in 2026: Why You Should Migrate',
    subtitle: 'Feather Icons has been inactive since 2020. Discover the best drop-in open-source replacements.',
    description: 'Looking for modern Feather Icons alternatives? Learn why Lucide is the official community successor, compare Feather against Tabler, Heroicons, and Phosphor, and follow our drop-in migration guide.',
    libA: {
      slug: 'feather-icons',
      name: 'Feather Icons (Legacy)',
      iconCount: 287,
      license: 'MIT',
      gridSize: '24x24',
      strokeWidth: '2px',
      weights: ['Outline'],
      packageNpm: 'feather-icons',
      bundleImpact: 'Legacy DOM replacement / unmaintained wrappers',
      primaryStrengths: [
        'Iconic aesthetic created by Cole Bemis that defined modern minimalist UI design',
        'Clean 24x24 grid with 2px stroke and round caps'
      ],
      bestFor: 'Legacy projects (not recommended for new web development).'
    },
    libB: {
      slug: 'lucide-icons',
      name: 'Lucide Icons (Official Successor)',
      iconCount: 1959,
      license: 'ISC',
      gridSize: '24x24',
      strokeWidth: '2px (fully adjustable)',
      weights: ['Outline', 'Filled subsets'],
      packageNpm: 'lucide-react',
      bundleImpact: 'Full ESM tree-shaking & Server Component support',
      primaryStrengths: [
        '100% backward-compatible aesthetic with all original 287 Feather icons preserved and cleaned',
        'Over 1,670 new icons added following the exact same Feather design grid',
        'Modern React, Vue 3, and Svelte packages built for Vite, Next.js, and Remix'
      ],
      bestFor: 'Anyone using or considering Feather Icons in 2026.'
    },
    winnerCategory: {
      catalogBreadth: 'Lucide (1,959 vs 287)',
      tailwindIntegration: 'Lucide (modern React props vs imperative feather.replace())',
      styleVersatility: 'Lucide',
      bundleEfficiency: 'Lucide (ESM tree-shaking out of the box)',
      maintenanceActivity: 'Lucide (Active weekly updates vs dormant Feather)'
    },
    commonIcons: ['activity', 'airplay', 'alert-circle', 'camera', 'cloud', 'database', 'eye', 'globe'],
    verdict: 'Lucide is the definitive successor to Feather Icons. It was founded by the Feather community specifically to continue maintaining and expanding the set. Migrating is virtually effortless because names and dimensions are directly preserved.',
    faqs: [
      {
        q: 'Why did Feather Icons stop updating?',
        a: 'The original author Cole Bemis moved on to other projects, and pull requests on the original repository were not merged. The community rallied together and created Lucide as an active, governance-backed fork.'
      },
      {
        q: 'Is Lucide a 1:1 drop-in replacement for Feather?',
        a: 'Yes. All 287 original Feather icons exist in Lucide with identical path coordinates and dimensions, plus nearly 1,700 additional icons designed on the exact same 24x24 grid.'
      }
    ]
  },
  {
    slug: 'phosphor-icons-vs-lucide',
    title: 'Phosphor Icons vs Lucide: Multi-Weight Flexibility Compared',
    subtitle: 'Should you choose Phosphor for its 6 visual weights or Lucide for its universal ecosystem adoption?',
    description: 'Detailed comparison of Phosphor Icons and Lucide. Explore Phosphor’s Thin, Light, Regular, Bold, Fill, and Duotone weights against Lucide’s stroke customization and ecosystem footprint.',
    libA: {
      slug: 'phosphor-icons',
      name: 'Phosphor Icons',
      iconCount: 1533,
      license: 'MIT',
      gridSize: '256x256 (renders crisply at any size)',
      strokeWidth: 'Native multi-weight variants',
      weights: ['Thin', 'Light', 'Regular', 'Bold', 'Fill', 'Duotone'],
      packageNpm: '@phosphor-icons/react',
      bundleImpact: '~1.5KB per icon with ESM imports',
      primaryStrengths: [
        '6 dedicated weights for every single icon, including stunning Duotone rendering',
        'Customizable React IconContext to set global weight across your entire component tree',
        'Consistent rounded corners and optical balance across all weights'
      ],
      bestFor: 'Design-forward apps, mobile apps, and designs that require dynamic state changes (e.g. Regular outline when inactive, Fill when selected).'
    },
    libB: {
      slug: 'lucide-icons',
      name: 'Lucide Icons',
      iconCount: 1959,
      license: 'ISC',
      gridSize: '24x24',
      strokeWidth: 'Programmatic strokeWidth (0.5px to 3px)',
      weights: ['Outline', 'Filled subsets'],
      packageNpm: 'lucide-react',
      bundleImpact: '~1.5KB per icon with ESM imports',
      primaryStrengths: [
        'The de-facto standard in modern React and Next.js (used by shadcn/ui and hundreds of UI kits)',
        'Superior library breadth with 1,959 unique glyph concepts',
        'Extremely lightweight runtime footprint'
      ],
      bestFor: 'Projects built on shadcn/ui, standard web apps, and developer-centric interfaces.'
    },
    winnerCategory: {
      catalogBreadth: 'Lucide (1,959 distinct concepts vs 1,533 concepts)',
      tailwindIntegration: 'Tie (both integrate smoothly)',
      styleVersatility: 'Phosphor Icons (6 dedicated hand-crafted weights including Duotone)',
      bundleEfficiency: 'Tie',
      maintenanceActivity: 'Tie'
    },
    commonIcons: ['bookmark', 'clock', 'compass', 'cpu', 'file-text', 'map-pin', 'shield', 'sun'],
    verdict: 'If you use shadcn/ui or want the standard React icon library, Lucide is unmatched. If you want seamless weight switching (e.g. bold or duotone on hover/active state) or prefer Phosphor’s friendly rounded curves, Phosphor is one of the most flexible icon systems ever created.',
    faqs: [
      {
        q: 'Can I change Lucide stroke width dynamically like Phosphor weights?',
        a: 'Yes, you can pass `strokeWidth={1.5}` or `strokeWidth={2.5}` to Lucide. However, Phosphor’s weights are hand-tuned optical redraws rather than pure stroke width variations.'
      },
      {
        q: 'Does Phosphor support Duotone in React?',
        a: 'Yes! Simply pass `weight="duotone"` to any Phosphor icon component. You can customize secondary opacity using standard CSS or the `IconContext` provider.'
      }
    ]
  },
  {
    slug: 'remix-icon-vs-font-awesome',
    title: 'Remix Icon vs Font Awesome Free: Modern Open-Source Iconography',
    subtitle: 'Why modern web developers are replacing Font Awesome with clean open-source SVG libraries like Remix Icon.',
    description: 'Compare Remix Icon (3,229 icons, Apache 2.0) with Font Awesome Free. Discover differences in licensing, SVG markup cleanliness, CSS webfont vs inline SVG performance, and React integration.',
    libA: {
      slug: 'remix-icon',
      name: 'Remix Icon',
      iconCount: 3229,
      license: 'Apache-2.0',
      gridSize: '24x24',
      strokeWidth: 'Line & Fill paired styles',
      weights: ['Line', 'Fill'],
      packageNpm: 'remixicon-react',
      bundleImpact: 'Clean, minimal inline SVGs',
      primaryStrengths: [
        'Every icon comes in balanced Line and Fill pairs for intuitive active/inactive UI states',
        'Over 3,220+ icons covering editor tools, business, system, weather, and maps',
        'Fully open source under permissive Apache 2.0 with no paid paywalls or pro upsells'
      ],
      bestFor: 'Neutral, modern UI designs, mobile dashboards, and projects wanting 100% free commercial icons without upsells.'
    },
    libB: {
      slug: 'font-awesome',
      name: 'Font Awesome (Free)',
      iconCount: 2000,
      license: 'CC BY 4.0 / SIL OFL / MIT',
      gridSize: '512x512',
      strokeWidth: 'Solid & Regular subset',
      weights: ['Solid', 'Regular (limited subset in Free)', 'Brands'],
      packageNpm: '@fortawesome/react-fontawesome',
      bundleImpact: 'Heavier wrapper runtime with font loader overhead',
      primaryStrengths: [
        'Decade-long brand recognition and legacy documentation',
        'Massive third-party brand icon collection',
        'Large ecosystem of webfont stylesheets'
      ],
      bestFor: 'Legacy applications with established Font Awesome class workflows.'
    },
    winnerCategory: {
      catalogBreadth: 'Remix Icon (3,229 100% free icons vs limited Font Awesome Free tier)',
      tailwindIntegration: 'Remix Icon (designed for modern utility CSS)',
      styleVersatility: 'Remix Icon (complete Line and Fill parity)',
      bundleEfficiency: 'Remix Icon (zero font files, pure inline SVG)',
      maintenanceActivity: 'Remix Icon (active open-source releases without commercial restrictions)'
    },
    commonIcons: ['mail', 'lock', 'download', 'upload', 'share', 'play', 'pause', 'volume-up'],
    verdict: 'For any new web project in 2026, Remix Icon is vastly superior to Font Awesome Free. It gives you 3,229 beautifully drawn vector icons with complete Line and Fill pairs, zero paywalled icons, and pure inline SVG performance without bulky font assets.',
    faqs: [
      {
        q: 'Why avoid webfont icon packs like Font Awesome in modern apps?',
        a: 'Webfonts cause Flash of Unstyled Text (FOUT), slow down First Contentful Paint (FCP), and prevent precise tree-shaking because browsers must download entire 100KB-300KB font files even if you only use 5 icons.'
      },
      {
        q: 'Are all Remix Icons free for commercial use?',
        a: 'Yes. Remix Icon is released under the Apache License 2.0, meaning you can use, modify, and distribute it in commercial software with zero royalties.'
      }
    ]
  }
]

export function getComparisonBySlug(slug: string): ComparisonItem | undefined {
  return COMPARISONS.find((c) => c.slug === slug)
}
