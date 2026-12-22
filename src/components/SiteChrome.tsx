import Link from 'next/link'
import NewsletterForm from '@/components/NewsletterForm'
import SocialIcons from '@/components/SocialIcons'
import { SiteCopyProvider } from '@/components/SiteCopy'
import CookieSettingsButton from '@/components/CookieSettingsButton'
import Logo from '@/components/Logo'
import { getSocialLinks, hasSpecialOffers, getCategories, getBonusArea } from '@/lib/api'
import { buildOrganizationSchema, buildWebSiteSchema, jsonLdScript } from '@/lib/seo'
import { COPY } from '@/constants/copy'
import NavDropdown from '@/components/NavDropdown'
import FooterNavGroup from '@/components/FooterNavGroup'
import MobileNav from '@/components/MobileNav'
import { resolveImageUrl } from '@/lib/images'
import { LEGAL_PAGES } from '@/constants/legalPages'
import type { SocialLink } from '@shared/types/socialLink'
import type { SiteChromeCopy, SiteChromeFooterKey } from '@shared/types/specialOffer'

// The three faces of sites/starspinly.html.
//
// Unbounded is a geometric display face with very tight sidebearings and
// almost no contrast — closer to a wordmark than to a text face, which is why
// it only ever sets a heading here. Three weights are loaded and each has a
// job: 400 for the picks card's small heads, 600 for every section <h2> and
// card name, 800 for the hero and the wordmark. `.font-display` pins 600, so
// anything heavier has to ask for it.
//
// JetBrains Mono carries every READOUT: the kickers, the hero's coordinates,
// the column labels, the counts, the question numbers, the patch legends. It
// is a third family rather than a styling of the body face because this design
// is pretending to be an instrument, and a proportional face cannot do that —
// its tabular digits also keep a column of figures from reflowing.
//
// Instrument Sans carries everything read as prose. It is the mockup's own
// body pairing and shares Unbounded's geometry without competing with it.

/**
 * Subscribe capture: every entry point on this site — the newsletter form and,
 * where the site has one, the timed subscribe modal.
 *
 * The components, the /api/newsletter route and the backend double-opt-in flow
 * are never touched by this; it only decides whether they are rendered. That is
 * the point of a flag rather than deleted markup: turning capture off and back
 * on is one edit, and nothing has to be rebuilt from memory.
 */
const SUBSCRIBE_ENABLED = true

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? 'StarSpinly'

// Both strings live in COPY so this site's wording is defined in exactly one
// place — the same place the page-level titles and descriptions come from.
// The previous SITE_DESCRIPTION here was byte-identical to a sibling domain's,
// which made this site's default meta/og/twitter description duplicate content
// on every page that falls back to it.


/**
 * Viewport + theme colour.
 *
 * Next 14 moved these out of `metadata` into their own export; leaving
 * themeColor in `metadata` is silently ignored, which is why the sites had no
 * theme-color at all. `viewport-fit=cover` is deliberately omitted — nothing
 * here draws into the notch area.
 */

const NAV_LINKS = [
  { href: '/casinos', label: COPY.nav.casinos },
  { href: '/special-offers', label: COPY.nav.specialOffers },
  { href: '/categories', label: COPY.nav.categories },
]

/*
 * Which admin field renames which menu item. Declared beside NAV_LINKS so the
 * two cannot drift: a link added above with no entry here simply keeps its
 * own label, which is the right failure.
 */
const NAV_COPY_KEYS: Record<string, 'nav_casinos' | 'nav_offers' | 'nav_categories'> = {
  '/casinos': 'nav_casinos',
  '/special-offers': 'nav_offers',
  '/categories': 'nav_categories',
}

/** A header link — the mockup's `.hdr .nav a`: a flat PILL that takes the
 *  card ground and brightens its label on hover. Nothing on this site is a
 *  rounded rectangle; every control is a full pill. */
const NAV_LINK = 'flex min-h-11 items-center whitespace-nowrap rounded-full px-4 py-2 text-[15px] font-semibold text-ink-soft transition-colors hover:bg-paper hover:text-ink'

const FOOTER_LINK = 'inline-flex min-h-11 min-w-11 items-center text-[15px] font-medium text-night-ink transition-colors hover:text-night-accent'

/** A footer column head — the mockup's `.ftr h4`: mono capitals, widely
 *  tracked, in AQUA (12.67:1 on the footer ground). Aqua is this site's colour
 *  for a reading, and a column head is a label on an instrument. */
const FOOTER_HEAD = 'font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-accent'

// The 11 legal pages split into the footer's three columns, as in the mockup.
// Every page in LEGAL_PAGES lands in exactly one of them.
const FOOTER_EXPLORE = ['about', 'contact']
const FOOTER_LEGAL = ['privacy-policy', 'terms', 'cookie-policy', 'disclaimer']
const FOOTER_POLICIES = ['responsible-gambling', 'affiliate-disclosure', 'editorial-policy', 'aml-policy', 'kyc-policy']

/**
 * Which admin field renames which footer link, keyed by the page's slug.
 *
 * The LABEL only. The slug stays whatever legalPages.ts says, so renaming a
 * link in the admin can never change its URL or break an existing link, and a
 * page with no entry here simply keeps the label the site ships.
 */
const FOOTER_LINK_COPY: Record<string, SiteChromeFooterKey> = {
  about: 'footer_link_about',
  contact: 'footer_link_contact',
  'privacy-policy': 'footer_link_privacy_policy',
  terms: 'footer_link_terms',
  'cookie-policy': 'footer_link_cookie_policy',
  disclaimer: 'footer_link_disclaimer',
  'responsible-gambling': 'footer_link_responsible_gambling',
  'affiliate-disclosure': 'footer_link_affiliate_disclosure',
  'aml-policy': 'footer_link_aml_policy',
  'kyc-policy': 'footer_link_kyc_policy',
  'editorial-policy': 'footer_link_editorial_policy',
}

function footerPages(slugs: string[], copy: SiteChromeCopy) {
  return LEGAL_PAGES
    .filter(({ slug }) => slugs.includes(slug))
    .map(({ slug, label }) => {
      const key = FOOTER_LINK_COPY[slug]
      return { slug, label: (key !== undefined ? copy[key] : undefined) ?? label }
    })
}

/** The header dropdown panel, in this site's own palette. A flat panel on the
 *  card ground with a hairline — no shadow, because this design has none. */
const NAV_PANEL = {
  panelClassName: 'bg-paper ring-1 ring-line-2 rounded-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.45)]',
  itemClassName: 'text-ink-soft hover:bg-surface hover:text-ink',
  allItemClassName: 'text-ink hover:bg-surface hover:text-ink',
  arrowClassName: 'text-brand',
}

/** The phone menu (below `lg`), in this site's own palette. The trigger takes
 *  `line-strong` rather than `line`: it is a CONTROL, and the mockup's
 *  hairline is 1.58:1 where a control boundary needs 3:1. The trigger is a
 *  full circle, as the mockup's `.burger` is. */
const NAV_MOBILE = {
  triggerClassName: 'rounded-full border border-line-strong text-ink hover:bg-paper hover:text-ink',
  panelClassName: 'bg-surface border-line',
  rowClassName: 'text-ink hover:bg-paper hover:text-ink',
  rowExpandedClassName: 'bg-paper text-ink',
  allClassName: 'text-ink hover:bg-paper hover:text-ink',
  childClassName: 'text-ink-soft hover:bg-paper hover:text-ink',
  guideClassName: 'border-line',
}

/**
 * Everything the header and the footer both need, fetched once.
 *
 * Both components call this, and Next de-duplicates identical fetches within a
 * request, so rendering the two slots costs the same as the one layout did.
 */
async function chromeData(siteCopy: SiteChromeCopy) {
  /*
   * The admin's wording for the header, newsletter bar and footer.
   *
   * Only keys somebody overrode are present, so every read below is
   * `siteCopy.x ?? <this site's own string>` and an untouched site — or an
   * unreachable API, which returns the same `{}` — renders exactly as it
   * always did. See getSiteCopy(), which never throws.
   */
  /*
   * Widened to `string` deliberately.
   *
   * COPY is `as const`, so this would otherwise carry the LITERAL type of
   * whatever address is written in copy.ts — and TypeScript then rejects
   * `!== ''` as a comparison that can never be true. The check is not
   * pointless: a freshly cloned site ships with this blank, and the footer has
   * to omit the whole <address> element rather than print an empty one.
   */
  const postalAddress: string = siteCopy.footer_postal_address ?? COPY.footer.postalAddress

  let socialLinks: SocialLink[] = []
  try {
    socialLinks = (await getSocialLinks()).data
  } catch {
    socialLinks = []
  }

  // "Special Offers" only earns its slot in the nav when this site actually has
  // a visible offer to show; with none, the link would lead to an empty page,
  // so both the header and the footer drop it.
  const showSpecialOffers = await hasSpecialOffers()
  /*
   * The menu, keyed by DESTINATION rather than by its words.
   *
   * `nav_offers` reads "Bonuses" here and "Special Offers" on winpalack,
   * because the pages behind them are not quite the same thing — so matching
   * on the label would stop working the day somebody edits copy.ts. Matching
   * on /special-offers cannot.
   */
  const navLinks = NAV_LINKS
    .filter(({ href }) => href !== '/special-offers' || showSpecialOffers)
    .map(({ href, label }) => ({ href, label: siteCopy[NAV_COPY_KEYS[href]] ?? label }))

  // Children for the Casinos and Bonuses entries, header and footer
  // alike. Each carries the icon its chip shows, resolved here on the server so
  // the client menus never need the storage URL. A failed fetch yields no
  // items, and the entry then stays the plain link it always was.
  const categoryMenuItems = await getCategories()
    .then((res) => res.data.map((c) => ({ slug: c.slug, name: c.name, icon: resolveImageUrl(c.logo_path) })))
    .catch(() => [])
  // Bonus types with at least one visible offer on this site (the API drops
  // empty ones). getBonusArea already falls back to [] on failure.
  const bonusMenuItems = (await getBonusArea()).map((section) => ({
    slug: section.slug,
    name: section.name,
    icon: resolveImageUrl(section.icon_path),
  }))

  // Site-wide structured data, rendered once here so every page carries it.
  // Next.js manages the document <head> (manual <head> tags in a root layout are
  // discouraged), so per the framework's JSON-LD guide the <script> is rendered
  // in the layout body — crawlers read JSON-LD from anywhere in the document.
  // The `<` escaping keeps the payload XSS-safe.
  //
  // Two nodes, cross-referenced by @id: the publisher (Organization) and the
  // site (WebSite). socialLinks is already fetched above for the footer, so
  // `sameAs` costs no extra request.
  const siteGraph = [buildOrganizationSchema(socialLinks), buildWebSiteSchema()]

  return { postalAddress, socialLinks, showSpecialOffers, navLinks, categoryMenuItems, bonusMenuItems, siteGraph }
}

export async function SiteChromeHeader({ copy }: { copy: SiteChromeCopy }) {
  const siteCopy = copy
  const { navLinks, categoryMenuItems, bonusMenuItems, siteGraph } = await chromeData(siteCopy)

  return (
    <SiteCopyProvider copy={copy}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(siteGraph),
          }}
        />
        {/* THE TOP BAR — the mockup's `.topbar`, and this site's primary
            subscribe point. The deeper ground, a line of copy at the left and
            the field at the right, ABOVE the sticky header rather than inside
            it.

            This is why the header has room: on the siblings the form fights
            the nav for the same 1200px row and gets dropped below `xl`,
            leaving a phone with the band above the footer as its only way in.
            Here the bar is its own row, so the form is present at EVERY
            width — the mockup hides only the sentence beside it, which is
            what has to give when the row narrows. */}
        {SUBSCRIBE_ENABLED && (
          <div className="border-b border-line bg-surface">
            <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-2.5 sm:px-[22px]">
              <p className="hidden min-w-0 flex-1 text-[14px] text-ink-soft md:block">
                <b className="font-mono mr-2 font-bold uppercase tracking-[0.1em] text-brand">{COPY.newsletter.barLead}</b>
                {COPY.newsletter.barTail}
              </p>
              {/* `compact` = no intro: the sentence beside it is the intro.
                  `tone="bar"` is the mockup's `.hsub` — field and key inside
                  ONE outlined pill. */}
              <NewsletterForm compact tone="bar" className="w-full md:w-auto md:flex-[0_1_420px]" />
            </div>
          </div>
        )}

        {/* Header — the mockup's `.hdr`: the page ground at 88% behind a blur,
            closed by one hairline, with the brand at its left and the nav at
            its right.

            NO FORM HERE. The top bar above carries it at every width — see the
            comment there — so the header is the mark and the nav and nothing
            else, which is how the mockup draws it. */}
        <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 px-4 py-3 sm:px-[22px] sm:py-4">
            <Logo tagline={siteCopy.logo_tagline} taglineClassName="hidden sm:block" />
            <nav aria-label="Main navigation" className="hidden lg:block">
              <ul className="flex items-center gap-1" role="list">
                {navLinks.map(({ href, label }) =>
                  href === '/casinos' && categoryMenuItems.length > 0 ? (
                    <NavDropdown key={href} label={label} href={href} allLabel={(siteCopy.nav_all_casinos ?? COPY.nav.allCasinos)} itemBasePath="/categories" items={categoryMenuItems} triggerClassName={NAV_LINK} {...NAV_PANEL} />
                  ) : href === '/special-offers' && bonusMenuItems.length > 0 ? (
                    <NavDropdown key={href} label={label} href={href} allLabel={(siteCopy.nav_all_offers ?? COPY.nav.allOffers)} itemBasePath="/bonuses" items={bonusMenuItems} triggerClassName={NAV_LINK} {...NAV_PANEL} />
                  ) : (
                    <li key={href}>
                      <Link href={href} className={NAV_LINK}>
                        {label}
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </nav>

            {/* Below lg the nav strip above is hidden and this menu replaces it. */}
            <MobileNav
              links={navLinks}
              hideFrom="lg"
              groups={{
                '/casinos': { allLabel: (siteCopy.nav_all_casinos ?? COPY.nav.allCasinos), items: categoryMenuItems, itemBasePath: '/categories' },
                '/special-offers': { allLabel: (siteCopy.nav_all_offers ?? COPY.nav.allOffers), items: bonusMenuItems, itemBasePath: '/bonuses' },
              }}
              theme={NAV_MOBILE}
            />
          </div>
        </header>

    </SiteCopyProvider>
  )
}

export async function SiteChromeFooter({ copy }: { copy: SiteChromeCopy }) {
  const siteCopy = copy
  const { postalAddress, socialLinks, navLinks, categoryMenuItems, bonusMenuItems } = await chromeData(siteCopy)

  return (
    <SiteCopyProvider copy={copy}>
        {/* Footer — the mockup's `.ftr`: full bleed and one step DARKER than
            the page (#120A19), carrying the brand and its line, Explore /
            Legal / Policies, the 18+ panel and the legal bar.

            The footer is the mockup's own `.ftr` ground — one step OFF the
            page rather than darker than it, because this page's ground is
            already the darkest value in the palette and there is nothing
            below it to go to. */}
        <footer className="deep-panel text-night-ink">
          <div className="mx-auto max-w-[1200px] px-4 pb-7 pt-[60px] sm:px-[22px]">
            <div className="flex flex-wrap justify-between gap-10">
              <div className="max-w-[360px] flex-[1_1_300px]">
                {/* The Logo component itself, so the mark and wordmark here can
                    never drift from the header's. */}
                <Logo tagline={siteCopy.logo_tagline} onDark />
                <p className="mt-4 text-[15px] text-night-ink">{(siteCopy.footer_tagline ?? COPY.footer.tagline)}</p>
                {socialLinks.length > 0 && (
                  <div className="mt-5">
                    <p className={`${FOOTER_HEAD} mb-2.5`}>{siteCopy.footer_follow_us ?? 'Follow us'}</p>
                    <SocialIcons links={socialLinks} onDark />
                  </div>
                )}
              </div>

              <div className="grid flex-[2_1_480px] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-6">
                <div>
                  <p className={FOOTER_HEAD}>{siteCopy.footer_explore_heading ?? 'Explore'}</p>
                  <ul className="mt-2.5 flex flex-col">
                    {navLinks.map(({ href, label }) =>
                      href === '/casinos' && categoryMenuItems.length > 0 ? (
                        <FooterNavGroup key={href} label={label} href={href} allLabel={(siteCopy.nav_all_casinos ?? COPY.nav.allCasinos)} itemBasePath="/categories" items={categoryMenuItems} linkClassName={FOOTER_LINK} guideClassName="border-night-line" />
                      ) : href === '/special-offers' && bonusMenuItems.length > 0 ? (
                        <FooterNavGroup key={href} label={label} href={href} allLabel={(siteCopy.nav_all_offers ?? COPY.nav.allOffers)} itemBasePath="/bonuses" items={bonusMenuItems} linkClassName={FOOTER_LINK} guideClassName="border-night-line" />
                      ) : (
                        <li key={href}>
                          <Link href={href} className={FOOTER_LINK}>{label}</Link>
                        </li>
                      ),
                    )}
                    {footerPages(FOOTER_EXPLORE, siteCopy).map(({ slug, label }) => (
                      <li key={slug}><Link href={`/${slug}`} className={FOOTER_LINK}>{label}</Link></li>
                    ))}
                  </ul>
                </div>
                <nav aria-label="Legal">
                  <p className={FOOTER_HEAD}>{siteCopy.footer_legal_heading ?? 'Legal'}</p>
                  <ul className="mt-2.5 flex flex-col">
                    {footerPages(FOOTER_LEGAL, siteCopy).map(({ slug, label }) => (
                      <li key={slug}><Link href={`/${slug}`} className={FOOTER_LINK}>{label}</Link></li>
                    ))}
                    <li>
                      <CookieSettingsButton className={FOOTER_LINK} />
                    </li>
                  </ul>
                </nav>
                <nav aria-label="Policies">
                  <p className={FOOTER_HEAD}>{siteCopy.footer_policies_heading ?? 'Policies'}</p>
                  <ul className="mt-2.5 flex flex-col">
                    {footerPages(FOOTER_POLICIES, siteCopy).map(({ slug, label }) => (
                      <li key={slug}><Link href={`/${slug}`} className={FOOTER_LINK}>{label}</Link></li>
                    ))}
                  </ul>
                </nav>
              </div>
            </div>

            {/* The 18+ mark and the legal line, on one rule — the mockup's
                `.legal`. Not `aria-hidden`: the sentence beside it never says
                the age, so a screen reader needs the "18+" too.

                The mark is the mockup's `.age`, a COMET RING with comet
                numerals set in mono — 6.22:1 on this ground, over the 4.5 the
                figures need and the 3:1 the ring needs. A ring rather than a
                filled disc, because every circle on this site is drawn in line
                rather than fill. */}
            <div className="mt-11 flex flex-wrap items-center justify-between gap-4 border-t border-night-line pt-[22px] text-[14px] text-night-ink">
              <p className="flex min-w-0 flex-[1_1_320px] items-center gap-2.5">
                <span className="font-mono grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full border-[1.5px] border-comet text-[11.5px] font-bold text-comet">{siteCopy.footer_age_badge ?? '18+'}</span>
                <span>
                  <b className="text-ink">{siteCopy.footer_responsibly_lead ?? 'Gamble responsibly.'}</b> {(siteCopy.footer_disclaimer ?? COPY.footer.disclaimer)}
                </span>
              </p>
            </div>

            <div className="font-mono mt-4 flex flex-wrap justify-between gap-3 text-[13px] text-night-muted">
              <p>{(siteCopy.footer_copyright ?? '© {year} {site}. All rights reserved.')
                .replace('{year}', String(new Date().getFullYear()))
                .replace('{site}', SITE_NAME)}</p>
              {/* Rendered only when an address exists: a freshly cloned site
                  ships with this blank, and an empty <address> is worse than
                  none. `not-italic` is load-bearing — Preflight does not reset
                  the tag's italic default. */}
              {postalAddress !== '' && <address className="not-italic">{postalAddress}</address>}
            </div>
          </div>
        </footer>
    </SiteCopyProvider>
  )
}
