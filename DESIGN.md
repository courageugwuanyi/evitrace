# Evitrace design system

Status: one system for the public site, sign-in, app, and extension since 2026-12-25.

## Source of truth

- `--ev-*` variables in `src/styles.css` hold every colour, with a light and a dark value.
- `C` in `src/features/home/shared/ui-kit.tsx` and the Tailwind names (`bg-card`, `text-foreground`) point at those variables.
- `--s-*` variables under `.site` in `src/styles.css` hold the same neutral colours for the public site, dark and light.
- Do not hardcode a hex value in a component. Add or reuse a token.

## Logo

- Use `BrandMark` and `BrandLogo` from `src/components/brand-logo.tsx`.
- The wordmark is recoloured with `--ev-navy`, so one file works on light and dark.
- We only have PNG files (the SVG in the logo pack is a PNG in a wrapper). Replace them when a true vector file exists.
- `favicon-*.png` and `favicon.ico` come straight from the logo pack. `apple-touch-icon.png` has a white background because iOS fills transparent icons with black.
- `icon16`, `icon32`, and `icon48` fill the canvas so they stay readable in the browser toolbar. `icon128` is 96px artwork with 16px of space around it, which the Chrome Web Store asks for.
- When an icon changes, update the `?v=` date in `src/routes/__root.tsx` and `src/components/brand-logo.tsx`.

## Color

Neutral surfaces and buttons, with the logo as the only strong colour.

| Role | Light | Dark |
|------|-------|------|
| Page background | `#fafafb` | `#0d0f13` |
| Card | `#ffffff` | `#14161b` |
| Text | `#171920` | `#f6f6f8` |
| Filled buttons (`C.action`) | Near black, white text | Near white, dark text |
| Links, selection, focus (`C.primary`) | Same as text | Same as text |
| Confirmed, switches that are on | Green | Green |
| Needs proof | Amber | Amber |

Text on a filled button uses `--ev-on-action`, never `text-white`, because dark mode buttons are near white.

Pink, orange, yellow, violet, and blue from the ribbon are accents for the logo, stat icons, and charts.
Do not use them for buttons, large fills, or gradients.

## Theme

- One choice (system, light, or dark) covers the public site, sign-in, and the app. It is saved in the browser and starts as light.
- `src/lib/theme.ts` owns it. `AppThemeScope` applies dark mode while a sign-in or app screen is mounted.
- Dark values apply to screens only, so reports print on white.

## Typography

Schibsted Grotesk for text. Outfit for large headings, app page titles, and dashboard numbers (`--font-display`). Headings stay light in weight. No all-caps labels. Use tabular figures for numbers that change.

## Icons

- Phosphor for navigation, dashboard, and tabs. Filled when selected, regular otherwise.
- Lucide remains in older views. Do not mix both sets inside one control.

## Tabs

Use `SegmentedTabs` from `src/components/ui/segmented-tabs.tsx`.

- `underline` switches the content of a card.
- `pill` switches a view or mode.
- Arrow keys, Home, and End move between tabs. The indicator does not slide under reduced motion.

## Sidebar

- A 72px strip of areas, then a 232px panel with the pages in that area. Only the selected area's icon uses a logo colour.
- Collapsed, the panel opens over the page on hover or focus. Escape closes it.
- On a phone, every area is listed in one menu.

## Integrations

- Use `ConnectOptions` and `DesktopDownload` from `src/features/connect/connect-options.tsx` on both the site and the app.
- Mark each one with `StatusTag`: Available or Coming soon. Only call something Available once a person can use it.

## Arrows

- Down: moves to a place on the same page. Right: opens another page. Top-right: opens a new tab, and nothing else.

## Dashboard

- Order: numbers, then work to act on, then pinned resources.
- On a phone each number is a single row so the inbox stays near the top.

## Sign-in and setup

`AuthFrame` is the shared split screen: form on the left, ribbon drawing on the right. Sign-in, signup, setup, password reset, and the team pilot screen all use it. On a phone only the form shows.

## Tables

Put the title first with its description underneath. Leave out empty values instead of repeating "Not Set". Filters name what they filter ("All skills", not "All").

## Public site

- Pages: home, `/pricing`, `/integrations`, and `/for-managers`. All use `SiteShell`. Pricing is not repeated on the home page.
- Flat background, thin borders, 12px cards, and large light-weight headings. No glow or texture behind content.
- The logo ribbon is the only strong colour. It runs from work, through skills, to the review.
- Step cards open the matching step of the walkthrough. Choices there carry forward and are labelled as an example.
- Tool logos show what people can save work from. Never present them as customers.
- The proof section uses the founder's story and facts that are true today. Add customer names, logos, or numbers only when they are real and approved.
- Start free opens signup. Request a team pilot opens the pilot screen. Other pages reach them with `/#signup`, `/#login`, and `/#pilot`.
- With reduced motion, show the finished ribbon and do not animate it.

## Avoid

- Gradients, glow, glass cards, dot grids, sparkle icons, and emoji.
- Three-up feature tiles that repeat the same story.
- Serif poster headlines.
