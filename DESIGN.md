# Evitrace design system

Status: locked for marketing redesign · 2026-08-04  
Approved direction: **Variant A · Split poster**  
Memorable line: Walk into review with proof, not memory.

## Direction

Editorial / utilitarian hybrid. Serious peer software for engineers and managers. Cool navy + Atlassian-like blue on a soft cool-gray atmosphere. Not HR fluff, not purple SaaS, not cream-and-serif brochure.

## Typography

| Role | Face | Notes |
|------|------|--------|
| Brand / display | Source Serif 4 | Hero-level brand is the loudest text in the first viewport |
| Body / UI | IBM Plex Sans | Buttons, nav, product chrome, body copy |
| Avoid | Inter, Roboto, Arial, system-ui as primary | |

## Color

| Token | Hex | Use |
|-------|-----|-----|
| primary | `#0052CC` | Primary CTA, links, active accents |
| primaryHover | `#0065FF` | Hover |
| primarySoft | `#DEEBFF` | Soft chips, selected surfaces |
| navy | `#172B4D` | Headlines, brand text |
| slate | `#42526E` | Secondary body |
| subtle | `#6B778C` | Meta labels |
| bg | `#FAFBFC` | Page base |
| card | `#FFFFFF` | Product surfaces |
| border | `#DFE1E6` | Dividers |
| borderStrong | `#C1C7D0` | Secondary CTA borders |
| green | `#36B37E` | Live / success pulse |
| atmosphere | cool gray wash + light grain | Never flat cream; never purple gradient |

Source of truth in app: `C` in `src/features/home/shared/ui-kit.tsx`.

## Composition (marketing)

SAFE
- One composition in first viewport: brand + one headline + one sentence + dual CTA + one living product surface
- Brand **Evitrace** is louder than the headline (Variant A: left column brand display)
- Dual CTAs to different destinations: Start free → signup; Request team pilot → dedicated pilot screen
- Product visual feels live (readiness %, mapped win)
- Before → After as its own mid-page section
- 2–3 intentional motions only (live pulse, metric settle, CTA hover)

RISK / avoid
- Inset hero card collage / floating 3-card stack
- Classic 3-up icon grids with colored circles
- Mid-page repeating Capture / Match / Share after the same story already told
- Pilot CTA routing to generic Sign in / Welcome back
- Purple-on-white, glow stacks, emoji, bubbly uniform radius everywhere

## Motion budget

1. Live green pulse on evidence / readiness
2. Metric settle on readiness %
3. Primary button hover (primary → primaryHover)

## Landing structure

1. Sticky nav  
2. Split-poster hero  
3. Integration strip  
4. Problem (one narrative + scan lines)  
5. Before → After  
6. One product walkthrough  
7. How it works (3 steps once)  
8. Pricing  
9. Founder note with a number  
10. Final CTA  
