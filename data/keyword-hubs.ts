export type KeywordHub = {
  keyword: string
  title: string
  heading: string
  description: string
  category: string
  synonyms: string[]
  relatedKeywords: string[]
  accessibilityTip: string
}

export const KEYWORD_HUBS: KeywordHub[] = [
  {
    keyword: 'arrow',
    title: 'Free Arrow SVG Icons — 1,500+ Vector Variations & React Components',
    heading: 'Free Arrow SVG Icons',
    description: 'Explore over 1,500 free vector arrow icons across Lucide, Heroicons, Tabler, Phosphor, and 200+ open-source icon sets. Copy clean SVG, React JSX, or Vue code with one click.',
    category: 'Navigation & Direction',
    synonyms: ['direction', 'pointer', 'move', 'forward', 'back', 'up', 'down', 'left', 'right'],
    relatedKeywords: ['chevron', 'caret', 'download', 'upload', 'refresh'],
    accessibilityTip: 'For decorative arrows inside buttons with text, set aria-hidden="true". For standalone arrow navigation buttons, provide an aria-label="Next slide" or aria-label="Go back".'
  },
  {
    keyword: 'chevron',
    title: 'Free Chevron SVG Icons — Crisp Directional Indicators & Chevrons',
    heading: 'Free Chevron SVG Icons',
    description: 'Crisp chevron down, up, left, and right vector SVG icons. Ideal for accordions, dropdown select menus, breadcrumbs, and pagination in React and Tailwind CSS.',
    category: 'Navigation & Direction',
    synonyms: ['caret', 'angle', 'dropdown', 'accordion', 'expand', 'collapse'],
    relatedKeywords: ['arrow', 'menu', 'filter', 'check'],
    accessibilityTip: 'Pair chevrons in accordions with aria-expanded="true/false" on the triggering button to communicate collapsed state to screen readers.'
  },
  {
    keyword: 'check',
    title: 'Free Check SVG Icons — Checkmark, Tick, Check-Circle & Verified Icons',
    heading: 'Free Check & Checkmark SVG Icons',
    description: 'Download free checkmark and tick SVG vector icons. Perfect for forms, completion states, task lists, verified badges, and success alerts.',
    category: 'Feedback & Actions',
    synonyms: ['checkmark', 'tick', 'done', 'success', 'verified', 'complete', 'approve'],
    relatedKeywords: ['close', 'alert', 'shield', 'star'],
    accessibilityTip: 'Ensure check icons in form validation are paired with descriptive status text or aria-live announcements for screen readers.'
  },
  {
    keyword: 'close',
    title: 'Free Close SVG Icons — X, Cancel, Cross & Dismiss Vector Icons',
    heading: 'Free Close & Dismiss SVG Icons',
    description: 'Download free close and dismiss X vector SVG icons for modals, toast notifications, dialogs, drawers, and search clear buttons.',
    category: 'Feedback & Actions',
    synonyms: ['cancel', 'cross', 'x', 'dismiss', 'clear', 'remove', 'delete'],
    relatedKeywords: ['trash', 'check', 'minus', 'plus'],
    accessibilityTip: 'Always include aria-label="Close dialog" or aria-label="Dismiss notification" on modal close buttons.'
  },
  {
    keyword: 'user',
    title: 'Free User SVG Icons — Profile, Account, Avatar & Person Vector Icons',
    heading: 'Free User & Profile SVG Icons',
    description: 'Download free user, avatar, profile, and account vector SVG icons for user management, authentication flows, and social navigation.',
    category: 'Identity & Access',
    synonyms: ['profile', 'account', 'avatar', 'person', 'member', 'admin'],
    relatedKeywords: ['users', 'lock', 'mail', 'settings'],
    accessibilityTip: 'Use aria-label="User account menu" on profile avatars to distinguish interactive dropdowns from static user avatars.'
  },
  {
    keyword: 'cart',
    title: 'Free Shopping Cart SVG Icons — E-Commerce, Checkout & Basket Icons',
    heading: 'Free Shopping Cart SVG Icons',
    description: 'High-quality shopping cart, shopping bag, and checkout vector SVG icons. Optimized for e-commerce headers, buy buttons, and order summaries.',
    category: 'E-Commerce',
    synonyms: ['shopping-cart', 'bag', 'basket', 'checkout', 'store', 'shop'],
    relatedKeywords: ['bag', 'credit-card', 'tag', 'heart'],
    accessibilityTip: 'When displaying badge counters over cart icons, include dynamic aria-label="Shopping cart, 3 items".'
  },
  {
    keyword: 'settings',
    title: 'Free Settings SVG Icons — Gear, Cog, Configuration & Preferences Icons',
    heading: 'Free Settings & Gear SVG Icons',
    description: 'Download free settings, gear, cog, slider, and configuration vector SVG icons for admin dashboards, app preferences, and control panels.',
    category: 'System & Controls',
    synonyms: ['gear', 'cog', 'preferences', 'configure', 'options', 'controls'],
    relatedKeywords: ['filter', 'user', 'shield', 'lock'],
    accessibilityTip: 'Label settings trigger buttons with aria-label="Open workspace settings" or aria-haspopup="dialog".'
  },
  {
    keyword: 'heart',
    title: 'Free Heart SVG Icons — Favorite, Like, Love & Wishlist Vector Icons',
    heading: 'Free Heart & Favorite SVG Icons',
    description: 'Download free outline and solid heart SVG icons for wishlist toggles, favorite buttons, social likes, and healthcare applications.',
    category: 'Social & Engagement',
    synonyms: ['like', 'love', 'favorite', 'wishlist', 'bookmark', 'health'],
    relatedKeywords: ['star', 'share', 'bookmark', 'cart'],
    accessibilityTip: 'For interactive favorite toggles, use aria-pressed="true/false" and dynamic aria-label="Add to favorites" / "Remove from favorites".'
  },
  {
    keyword: 'star',
    title: 'Free Star SVG Icons — Rating, Review, Favorite & Bookmark Vector Icons',
    heading: 'Free Star & Rating SVG Icons',
    description: 'Download crisp star vector SVG icons for 5-star rating systems, customer reviews, bookmarks, achievements, and premium badges.',
    category: 'Social & Engagement',
    synonyms: ['rating', 'review', 'favorite', 'bookmark', 'badge', 'award'],
    relatedKeywords: ['heart', 'shield', 'check', 'bookmark'],
    accessibilityTip: 'For review star ratings, provide an accessible parent container with aria-label="Rated 4.8 out of 5 stars".'
  },
  {
    keyword: 'search',
    title: 'Free Search SVG Icons — Magnifying Glass, Query & Lookup Vector Icons',
    heading: 'Free Search & Magnifier SVG Icons',
    description: 'Download free magnifying glass and search SVG icons for search bars, global command palettes, filter drawers, and data tables.',
    category: 'Navigation & Direction',
    synonyms: ['magnifier', 'find', 'lookup', 'inspect', 'explore', 'query'],
    relatedKeywords: ['filter', 'arrow', 'eye', 'file'],
    accessibilityTip: 'If the search icon is purely decorative inside an input adorned with a placeholder, hide it with aria-hidden="true".'
  },
  {
    keyword: 'home',
    title: 'Free Home SVG Icons — House, Homepage & Dashboard Vector Icons',
    heading: 'Free Home & House SVG Icons',
    description: 'Download free house and home SVG vector icons for main navigation bars, breadcrumbs, app bars, and real estate applications.',
    category: 'Navigation & Direction',
    synonyms: ['house', 'homepage', 'main', 'start', 'dashboard'],
    relatedKeywords: ['building', 'map-pin', 'user', 'folder'],
    accessibilityTip: 'On icon-only home links in header navigation, always supply aria-label="IconSearch Homepage".'
  },
  {
    keyword: 'bell',
    title: 'Free Bell SVG Icons — Notification, Alert, Alarm & Reminder Icons',
    heading: 'Free Bell & Notification SVG Icons',
    description: 'Download free notification bell SVG icons for notification dropdowns, activity feeds, reminder toggles, and push alerts.',
    category: 'Communication & Alerts',
    synonyms: ['notification', 'alert', 'alarm', 'ring', 'reminder'],
    relatedKeywords: ['mail', 'alert', 'clock', 'settings'],
    accessibilityTip: 'Announce unread notification counts with aria-label="Notifications, 4 unread alerts".'
  },
  {
    keyword: 'mail',
    title: 'Free Mail SVG Icons — Email, Envelope, Inbox & Message Vector Icons',
    heading: 'Free Mail & Envelope SVG Icons',
    description: 'Download free mail and envelope vector SVG icons for contact forms, email notifications, newsletter subscribe widgets, and inboxes.',
    category: 'Communication & Alerts',
    synonyms: ['email', 'envelope', 'inbox', 'message', 'letter', 'send'],
    relatedKeywords: ['chat', 'phone', 'send', 'bell'],
    accessibilityTip: 'Wrap mail icons in contact headers with an accessible href="mailto:..." link or aria-label="Send us an email".'
  },
  {
    keyword: 'trash',
    title: 'Free Trash SVG Icons — Delete, Bin, Remove & Garbage Vector Icons',
    heading: 'Free Trash & Delete SVG Icons',
    description: 'Download free trash can and recycling bin SVG icons for destructive delete actions, archive purges, and item removal.',
    category: 'Feedback & Actions',
    synonyms: ['delete', 'remove', 'bin', 'garbage', 'rubbish', 'purge'],
    relatedKeywords: ['close', 'edit', 'folder', 'file'],
    accessibilityTip: 'Destructive delete buttons must have unambiguous accessible names such as aria-label="Delete project permanently".'
  },
  {
    keyword: 'edit',
    title: 'Free Edit SVG Icons — Pencil, Pen, Modify & Rename Vector Icons',
    heading: 'Free Edit & Pencil SVG Icons',
    description: 'Download free pencil and edit vector SVG icons for inline editing, modifying profile details, renaming files, and publishing content.',
    category: 'Editor & Authoring',
    synonyms: ['pencil', 'pen', 'modify', 'rename', 'update', 'write'],
    relatedKeywords: ['file', 'copy', 'trash', 'settings'],
    accessibilityTip: 'Provide clear context for edit icons in tables: aria-label="Edit user John Doe".'
  },
  {
    keyword: 'download',
    title: 'Free Download SVG Icons — Save, Export, Install & File Download Icons',
    heading: 'Free Download & Save SVG Icons',
    description: 'Download free download arrow vector SVG icons for file exports, PDF downloads, software installations, and offline asset saving.',
    category: 'Files & Storage',
    synonyms: ['save', 'export', 'install', 'get', 'fetch'],
    relatedKeywords: ['upload', 'file', 'folder', 'arrow'],
    accessibilityTip: 'Include file format and size in download links when possible, e.g. aria-label="Download quarterly report PDF, 2.4 megabytes".'
  },
  {
    keyword: 'upload',
    title: 'Free Upload SVG Icons — Cloud Upload, Publish, Import & File Upload Icons',
    heading: 'Free Upload & Import SVG Icons',
    description: 'Download free upload vector SVG icons for drag-and-drop file uploaders, cloud backups, image attachments, and media imports.',
    category: 'Files & Storage',
    synonyms: ['import', 'publish', 'cloud-upload', 'attachment', 'submit'],
    relatedKeywords: ['download', 'cloud', 'file', 'arrow'],
    accessibilityTip: 'On file drop zones, label the triggering action button with aria-label="Upload vector files".'
  },
  {
    keyword: 'filter',
    title: 'Free Filter SVG Icons — Funnel, Sort, Refine & Query Vector Icons',
    heading: 'Free Filter & Funnel SVG Icons',
    description: 'Download free filter and funnel SVG vector icons for e-commerce search refinement, faceted navigation, and data table filtering.',
    category: 'System & Controls',
    synonyms: ['funnel', 'sort', 'refine', 'adjust', 'query'],
    relatedKeywords: ['search', 'settings', 'check', 'arrow'],
    accessibilityTip: 'Ensure filter toggles indicate open/closed state with aria-expanded="true/false".'
  },
  {
    keyword: 'calendar',
    title: 'Free Calendar SVG Icons — Date, Schedule, Event & Time Vector Icons',
    heading: 'Free Calendar & Date SVG Icons',
    description: 'Download free calendar SVG vector icons for date pickers, booking systems, event scheduling, and deadline reminders.',
    category: 'System & Controls',
    synonyms: ['date', 'schedule', 'event', 'appointment', 'day', 'month'],
    relatedKeywords: ['clock', 'bell', 'check', 'user'],
    accessibilityTip: 'For date picker triggers, use aria-label="Select departure date, current value October 15".'
  },
  {
    keyword: 'clock',
    title: 'Free Clock SVG Icons — Time, Watch, History & Stopwatch Vector Icons',
    heading: 'Free Clock & Time SVG Icons',
    description: 'Download free clock and time vector SVG icons for history logs, reading time estimates, timers, and scheduled tasks.',
    category: 'System & Controls',
    synonyms: ['time', 'watch', 'timer', 'history', 'stopwatch', 'hour'],
    relatedKeywords: ['calendar', 'bell', 'refresh', 'settings'],
    accessibilityTip: 'Pair clock icons with descriptive duration text such as "5 min read".'
  },
  {
    keyword: 'lock',
    title: 'Free Lock SVG Icons — Security, Padlock, Password & Privacy Vector Icons',
    heading: 'Free Lock & Security SVG Icons',
    description: 'Download free padlock, locked, and unlocked vector SVG icons for SSL security badges, password inputs, and access permissions.',
    category: 'Security & Privacy',
    synonyms: ['padlock', 'security', 'password', 'privacy', 'auth', 'protect'],
    relatedKeywords: ['shield', 'eye', 'user', 'settings'],
    accessibilityTip: 'On password reveal toggles, use dynamic aria-label="Show password in plain text" / "Hide password".'
  },
  {
    keyword: 'shield',
    title: 'Free Shield SVG Icons — Security, Protection, Trust & Verified Icons',
    heading: 'Free Shield & Protection SVG Icons',
    description: 'Download free shield SVG icons for cybersecurity dashboards, anti-virus monitors, compliance badges, and trust guarantees.',
    category: 'Security & Privacy',
    synonyms: ['security', 'protection', 'guard', 'defense', 'compliance', 'safe'],
    relatedKeywords: ['lock', 'check', 'star', 'alert'],
    accessibilityTip: 'Use shield icons alongside clear text indicating security certifications or verification status.'
  },
  {
    keyword: 'folder',
    title: 'Free Folder SVG Icons — Directory, Archive & File Manager Vector Icons',
    heading: 'Free Folder & Directory SVG Icons',
    description: 'Download free folder vector SVG icons for cloud storage, file explorers, project organizers, and workspace navigation.',
    category: 'Files & Storage',
    synonyms: ['directory', 'archive', 'storage', 'project', 'group'],
    relatedKeywords: ['file', 'upload', 'download', 'trash'],
    accessibilityTip: 'Indicate tree view state in file navigators with aria-expanded="true/false" on folder nodes.'
  },
  {
    keyword: 'file',
    title: 'Free File SVG Icons — Document, Paper, Text & Code Vector Icons',
    heading: 'Free File & Document SVG Icons',
    description: 'Download free document, file-text, code file, and paper vector SVG icons for content management systems and document libraries.',
    category: 'Files & Storage',
    synonyms: ['document', 'doc', 'paper', 'page', 'sheet', 'text'],
    relatedKeywords: ['folder', 'edit', 'download', 'copy'],
    accessibilityTip: 'Pair file icons with the file format name or extension (e.g., SVG, PDF, CSV) in accessible text.'
  },
  {
    keyword: 'copy',
    title: 'Free Copy SVG Icons — Clipboard, Duplicate & Clone Vector Icons',
    heading: 'Free Copy & Clipboard SVG Icons',
    description: 'Download free copy and clipboard vector SVG icons for 1-click code copying, URL sharing, and duplicating design assets.',
    category: 'Editor & Authoring',
    synonyms: ['clipboard', 'duplicate', 'clone', 'replicate'],
    relatedKeywords: ['share', 'edit', 'check', 'link'],
    accessibilityTip: 'When a user clicks a copy button, update the accessible label temporarily to aria-label="Copied to clipboard!"'
  },
  {
    keyword: 'share',
    title: 'Free Share SVG Icons — Social Share, Forward & Export Vector Icons',
    heading: 'Free Share & Social Icons',
    description: 'Download free share vector SVG icons for social media sharing, link forwarding, invite modals, and content distribution.',
    category: 'Social & Engagement',
    synonyms: ['forward', 'distribute', 'social', 'invite', 'send'],
    relatedKeywords: ['link', 'copy', 'external-link', 'heart'],
    accessibilityTip: 'Provide distinct aria-label values for each share destination, e.g. aria-label="Share on LinkedIn".'
  },
  {
    keyword: 'link',
    title: 'Free Link SVG Icons — Hyperlink, URL, Chain & Anchor Vector Icons',
    heading: 'Free Link & Chain SVG Icons',
    description: 'Download free hyperlink, chain, and URL vector SVG icons for linking docs, anchoring headings, and connecting web resources.',
    category: 'Navigation & Direction',
    synonyms: ['hyperlink', 'url', 'chain', 'anchor', 'connect'],
    relatedKeywords: ['external-link', 'copy', 'share', 'globe'],
    accessibilityTip: 'When linking headings for deep-linking, label the anchor with aria-label="Direct link to this section".'
  },
  {
    keyword: 'external-link',
    title: 'Free External Link SVG Icons — Open in New Tab & Outbound Icons',
    heading: 'Free External Link SVG Icons',
    description: 'Download free external link and open-in-new-tab vector SVG icons to clearly indicate outbound links and external resources.',
    category: 'Navigation & Direction',
    synonyms: ['open', 'new-tab', 'outbound', 'redirect', 'launch'],
    relatedKeywords: ['link', 'arrow', 'share', 'globe'],
    accessibilityTip: 'For links opening in a new tab (target="_blank"), always add an accessible announcement: "(opens in new tab)".'
  },
  {
    keyword: 'eye',
    title: 'Free Eye SVG Icons — View, Visibility, Preview & Reveal Vector Icons',
    heading: 'Free Eye & Visibility SVG Icons',
    description: 'Download free eye and eye-off vector SVG icons for password visibility toggles, view counters, layer visibility, and preview buttons.',
    category: 'Interface & Visibility',
    synonyms: ['view', 'visibility', 'preview', 'watch', 'reveal', 'look'],
    relatedKeywords: ['lock', 'camera', 'check', 'search'],
    accessibilityTip: 'On visibility toggle buttons, state the active action: aria-label="Hide password" or aria-label="Show password".'
  },
  {
    keyword: 'camera',
    title: 'Free Camera SVG Icons — Photo, Snapshot, Capture & Image Vector Icons',
    heading: 'Free Camera & Photo SVG Icons',
    description: 'Download free camera and snapshot vector SVG icons for photo uploaders, camera permissions, video calling, and photography apps.',
    category: 'Media & Devices',
    synonyms: ['photo', 'snapshot', 'capture', 'picture', 'lens'],
    relatedKeywords: ['video', 'image', 'eye', 'play'],
    accessibilityTip: 'On avatar photo upload buttons, use aria-label="Change profile photo".'
  },
  {
    keyword: 'phone',
    title: 'Free Phone SVG Icons — Call, Mobile, Contact & Telephone Vector Icons',
    heading: 'Free Phone & Call SVG Icons',
    description: 'Download free phone, mobile handset, and telephone vector SVG icons for call buttons, customer support, and contact bars.',
    category: 'Communication & Alerts',
    synonyms: ['call', 'mobile', 'telephone', 'contact', 'support', 'handset'],
    relatedKeywords: ['mail', 'chat', 'bell', 'user'],
    accessibilityTip: 'Link phone icons with tel:+1... URLs and explicit aria-label="Call customer support".'
  },
  {
    keyword: 'chat',
    title: 'Free Chat SVG Icons — Message, Speech Bubble, Discussion & Forum Icons',
    heading: 'Free Chat & Conversation SVG Icons',
    description: 'Download free speech bubble and chat vector SVG icons for customer support widgets, messaging apps, and community comments.',
    category: 'Communication & Alerts',
    synonyms: ['message', 'speech', 'comment', 'bubble', 'conversation', 'discuss'],
    relatedKeywords: ['mail', 'phone', 'bell', 'user'],
    accessibilityTip: 'For floating live chat widgets, use aria-label="Open live chat with support".'
  },
  {
    keyword: 'refresh',
    title: 'Free Refresh SVG Icons — Sync, Reload, Loop & Repeat Vector Icons',
    heading: 'Free Refresh & Sync SVG Icons',
    description: 'Download free refresh clockwise, sync, and reload vector SVG icons for data refreshes, pull-to-refresh feeds, and sync status.',
    category: 'Navigation & Direction',
    synonyms: ['sync', 'reload', 'loop', 'repeat', 'update', 'rotate'],
    relatedKeywords: ['arrow', 'clock', 'settings', 'check'],
    accessibilityTip: 'During active background syncing, set aria-busy="true" and dynamic aria-label="Refreshing data...".'
  },
  {
    keyword: 'globe',
    title: 'Free Globe SVG Icons — World, Language, Internet & Earth Vector Icons',
    heading: 'Free Globe & World SVG Icons',
    description: 'Download free globe, Earth, and international vector SVG icons for language selectors, region switchers, and website links.',
    category: 'Identity & Access',
    synonyms: ['world', 'earth', 'international', 'language', 'web', 'internet'],
    relatedKeywords: ['link', 'external-link', 'map-pin', 'user'],
    accessibilityTip: 'On language selector dropdowns, use aria-label="Select display language, currently English".'
  },
  {
    keyword: 'code',
    title: 'Free Code SVG Icons — Terminal, Syntax, Developer & Bracket Vector Icons',
    heading: 'Free Code & Developer SVG Icons',
    description: 'Download free code bracket, terminal, and syntax vector SVG icons for developer documentation, code viewers, and API portals.',
    category: 'Editor & Authoring',
    synonyms: ['brackets', 'terminal', 'developer', 'syntax', 'programming', 'cli'],
    relatedKeywords: ['file', 'copy', 'settings', 'folder'],
    accessibilityTip: 'On code snippet view toggles, use aria-label="View source code JSX".'
  },
  {
    keyword: 'cloud',
    title: 'Free Cloud SVG Icons — Storage, Weather, Sync & Cloud Server Icons',
    heading: 'Free Cloud SVG Icons',
    description: 'Download free cloud storage, cloud sync, and weather vector SVG icons for SaaS platforms, file backups, and weather widgets.',
    category: 'Files & Storage',
    synonyms: ['server', 'storage', 'backup', 'weather', 'sync', 'online'],
    relatedKeywords: ['upload', 'download', 'folder', 'wifi'],
    accessibilityTip: 'Clearly distinguish cloud sync status with descriptive labels: "Saved to cloud" or "Syncing changes".'
  },
  {
    keyword: 'alert',
    title: 'Free Alert SVG Icons — Warning, Danger, Exclamation & Info Vector Icons',
    heading: 'Free Alert & Warning SVG Icons',
    description: 'Download free alert triangle, warning, exclamation mark, and error vector SVG icons for form errors, critical alerts, and notices.',
    category: 'Feedback & Actions',
    synonyms: ['warning', 'danger', 'error', 'exclamation', 'notice', 'caution'],
    relatedKeywords: ['info', 'check', 'close', 'shield'],
    accessibilityTip: 'Crucial for accessibility: ensure error alerts have role="alert" or aria-live="assertive" so screen readers interrupt to announce the error.'
  },
  {
    keyword: 'play',
    title: 'Free Play SVG Icons — Media, Video, Resume & Audio Vector Icons',
    heading: 'Free Play & Media SVG Icons',
    description: 'Download free play button vector SVG icons for video players, podcast episodes, music playlists, and media streaming controls.',
    category: 'Media & Devices',
    synonyms: ['start', 'resume', 'video', 'music', 'media', 'stream'],
    relatedKeywords: ['pause', 'camera', 'volume', 'heart'],
    accessibilityTip: 'Toggle media buttons between aria-label="Play video" and aria-label="Pause video".'
  }
]

export function getKeywordHub(keyword: string): KeywordHub | undefined {
  const clean = keyword.toLowerCase().trim()
  return KEYWORD_HUBS.find((k) => k.keyword === clean)
}
