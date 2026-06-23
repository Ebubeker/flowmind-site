# Flowmind Design System

Built with the `design-standards` skill (6 standards: tokens, AA contrast, hierarchy,
spacing, mobile-first, component consistency). Source of truth for the site's look.

## Aesthetic direction

Calm, modern, trustworthy. Think fintech-grade clarity (Stripe/Linear calm) but
warmer and simpler. Money-led means **uncluttered and confident**: lots of
whitespace, one strong accent, crisp type, no gradients-for-the-sake-of-it. The look
should say "this person is competent and honest," not "flashy AI startup."

## Color tokens

| Token | Hex | Use |
|---|---|---|
| `--navy` | `#0A1B5E` | headings, dark sections, footer |
| `--navy-900` | `#081449` | deepest backgrounds |
| `--blue` | `#1456F5` | primary CTA, links, accent |
| `--blue-hover` | `#0E40C4` | button hover (≈20% darker) |
| `--blue-50` | `#EEF3FF` | tints, highlight blocks |
| `--bg` | `#FFFFFF` | page surface |
| `--bg-alt` | `#F5F7FB` | alternating sections |
| `--heading` | `#0A1B5E` | headings on light |
| `--body` | `#39425A` | body text (9:1 on white) |
| `--muted` | `#5A6478` | secondary text (AA pass on white) |
| `--on-dark` | `#FFFFFF` | text on navy |
| `--on-dark-muted` | `#C3CCE6` | subtext on navy |
| `--border` | `#E3E8F2` | hairlines, card borders |

**Contrast (AA checked):** body `#39425A` on white ≈ 9:1, muted `#5A6478` ≈ 5.3:1,
white on `--blue` ≈ 5.7:1 (buttons pass), white on `--navy` ≈ 15:1. All pass AA.

## Type

- **Font:** Inter (system-ui fallback). Clean, modern, free, fast.
- Display 800 / H2 700 / H3 700 / body 400-500.
- Scale: display `clamp(2.4rem,5vw,3.4rem)`, h2 `clamp(1.7rem,3vw,2.1rem)`, h3 1.25rem,
  body 1.0625rem (17px), lead 1.1875rem (19px), small 0.9375rem (15px).
- Line height 1.1 display, 1.65 body. Letter-spacing -0.02em on display. Sentence case.

## Spacing

Scale: 4, 8, 12, 16, 24, 32, 48, 64, 96. Container max-width 1120px (24px side gutters,
20px mobile). Section padding 96px desktop / 64 tablet / 56 mobile. Card padding 28px.

## Radius & shadow

- Radius: `--radius-sm` 8px (badges), `--radius` 12px (cards/buttons), pill 999px.
- Shadows are navy-tinted for cohesion: `0 4px 16px rgba(10,27,94,.08), 0 16px 40px rgba(10,27,94,.07)`.

## Components

- **Buttons:** one primary (blue bg, white text), one secondary (white bg, navy text, border),
  one ghost (text + arrow). Min height 48px, 44px touch target on mobile.
- **Cards:** one base card (white, 1px border, sm shadow, 12px radius, 28px padding). Variants only.
- **Sections:** alternate white / `--bg-alt`. Dark bands (navy) for hero and final CTA.

## Preview

Live mockup at [`preview/index.html`](preview/index.html) (open in a browser). It applies
all of the above to the locked homepage copy.
