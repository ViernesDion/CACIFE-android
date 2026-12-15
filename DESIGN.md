---
name: Serene Balance
colors:
  surface: '#faf8ff'
  surface-dim: '#d5d9f3'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f2ff'
  surface-container: '#ebedff'
  surface-container-high: '#e4e7ff'
  surface-container-highest: '#dde1fc'
  on-surface: '#161b2e'
  on-surface-variant: '#46464d'
  inverse-surface: '#2b2f44'
  inverse-on-surface: '#efefff'
  outline: '#76767e'
  outline-variant: '#c6c5ce'
  surface-tint: '#565d7c'
  primary: '#00041d'
  on-primary: '#ffffff'
  primary-container: '#161d38'
  on-primary-container: '#7e85a5'
  inverse-primary: '#bec5e8'
  secondary: '#724d9b'
  on-secondary: '#ffffff'
  secondary-container: '#d1a7fd'
  on-secondary-container: '#5c3784'
  tertiary: '#0b001b'
  on-tertiary: '#ffffff'
  tertiary-container: '#2c0e48'
  on-tertiary-container: '#9979b8'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#bec5e8'
  on-primary-fixed: '#131a35'
  on-primary-fixed-variant: '#3f4563'
  secondary-fixed: '#efdbff'
  secondary-fixed-dim: '#dbb8ff'
  on-secondary-fixed: '#2b0052'
  on-secondary-fixed-variant: '#593581'
  tertiary-fixed: '#f0dbff'
  tertiary-fixed-dim: '#dcb8fc'
  on-tertiary-fixed: '#290a45'
  on-tertiary-fixed-variant: '#573974'
  background: '#faf8ff'
  on-background: '#161b2e'
  surface-variant: '#dde1fc'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.03em
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 17px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.03em
  numeral-display:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-sm: 0.75rem
  margin: 1.25rem
  margin-tablet: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.25rem
---

## Brand & Style

The design system is crafted to transform the traditionally anxious relationship with personal finances into an experience of clarity, serenity, and mindful self-care. Designed for conscious professionals seeking balanced financial wellness without rigid spreadsheets or intimidating banking aesthetics, it establishes an atmosphere that feels closer to a modern wellness sanctuary than an austere ledger.

### Aesthetic Foundation
- **Lunes Studio-Inspired Elegance:** Rooted in deep cosmic navy bases, softened by airy lavender layers, and framed by warm ivory backgrounds. The look is distinctly editorial, serene, and uncluttered.
- **Tonal Softness:** High-contrast financial alarms are replaced with refined, desaturated status accents—soft mint for cash inflows, muted salmon for expenses, and warm honey amber for pending obligations.
- **Tactile Modernism:** Surfaces feel weightless yet present, using generous organic radii (rounded-2xl and rounded-3xl), delicate tone-on-tone hairline dividers, and fluid micro-transitions.

## Colors

The palette balances the architectural depth of deep midnight navy with the ethereal warmth of pale lavender and whipped ivory. Financial indicators avoid aggressive primary neon tones, utilizing muted pastel semaphores to encourage calm decision-making.

### Hierarchy & Functional Roles
- **Primary Navy (`#161D38`, `#0E1326`):** Anchors hero summary tiles, primary interactive states, dark-mode conversions, and high-emphasis metric typography.
- **Lavender & Lilac Accents (`#C49BF0`, `#D8B4F8`, `#EADBFC`):** Directs focal energy toward goals, positive milestones, interactive pill selections, and atmospheric card backgrounds.
- **Canvas & Surface Creams (`#F9F8F6`, `#FFFFFF`):** Form the clean, breathing background that keeps complex budgeting data light and approachable.
- **Semantic Accents:**
  - **Inflow / Positive:** Soft Mint (`#6BCB9D`, soft background `#EAF7F0`)
  - **Outflow / Expense:** Gentle Coral / Salmon (`#F28B82`, soft background `#FDF0EE`)
  - **Due Dates / Caution:** Warm Honey Amber (`#E5A93C`, soft background `#FCF5E9`)
  - **Milestones / Balance:** Muted Lavender (`#C49BF0`, soft background `#F6EEFD`)

## Typography

**Plus Jakarta Sans** serves as the universal typeface across all roles. Its geometric precision paired with open apertures delivers readability at tiny tabular sizes, while its subtle rounded terminals preserve warmth in display headers and monetary balance values.

### Rules & Execution
- **Monetary Formats:** Financial balance readouts must use `numeral-display` with tight tracking (`-0.03em`) and tabular figure settings (`font-variant-numeric: tabular-nums`) to ensure vertical alignment across transaction feeds.
- **Micro-copy & Status Badges:** Use `label-sm` or `label-md` in medium to semi-bold weights with gentle positive letter tracking to maximize legibility against desaturated pill containers.
- **Hierarchy Separation:** Large headlines leverage deep navy (`#0E1326`), whereas supporting contextual descriptions transition into desaturated slate tones (`#68708A`) to avoid visual fatigue.

## Layout & Spacing

The layout is built for native mobile ergonomics, focusing on clean single-column or dual-card rhythm with comfortable thumb reach.

### Layout System
- **Mobile Foundation:** A 4-column fluid layout with an edge canvas margin of `1.25rem` (20px) and gutters of `1rem` (16px).
- **Tablet / Responsive Adaptation:** Beyond 768px, layout expands to an 8-column structure with `2rem` (32px) outer margins, allowing secondary metrics and visual breakdown charts to sit adjacent to primary account lists.
- **Vertical Flow:** Stacked modules rely on a consistent 8pt incremental spacing system. Card clusters maintain `0.75rem` internal margins, with sectional breaks expanding to `1.5rem` (`space-lg`) or `2.25rem` (`space-xl`) to establish breathing room.

## Elevation & Depth

Visual hierarchy abandons heavy black shadows in favor of a hybrid approach combining **tonal surface separation**, **soft ambient illumination**, and **whisper-light borders**.

### Layering Principles
- **Base Layer (Canvas):** Warm ivory `#F9F8F6` creates an easy-on-the-eyes organic backdrop.
- **Raised Surfaces (Cards & Modules):** Pure white `#FFFFFF` or pale lilac-tinted white `#FCFAFF` elevated by an ultra-diffused shadow tinted with deep navy: `0 8px 24px -4px rgba(14, 19, 38, 0.04), 0 2px 6px -1px rgba(14, 19, 38, 0.02)`.
- **Floating Highlights & Hero Cards:** Deep navy containers (`#0E1326` to `#161D38`) establish focal anchors for total net worth or primary balance, subtly accompanied by a soft lilac glow: `0 16px 36px -8px rgba(196, 155, 240, 0.25)`.
- **Structural Outlines:** Ghost borders (`1px solid rgba(22, 29, 56, 0.05)`) provide tactile separation between white cards and ivory backgrounds without harsh delineations.

## Shapes

The geometry reflects organic softness inspired by pebble-like contours and editorial lifestyle interfaces. 

### Corner Radius System
- **Primary Modules & Dashboards (`rounded-2xl` / 1rem / 16px):** Standard containers for transaction groups, metric items, and input elements.
- **Featured Hero Cards (`rounded-3xl` / 1.5rem / 24px):** Dominant cards housing consolidated health scores, main wallet balances, and promotional goal visualizers.
- **Interactive Badges & CTAs (`rounded-full` / 9999px):** Status chips, transaction tags, segment selectors, and floating action buttons retain full pill contours to invite touch.

## Components

### Buttons
- **Primary:** Deep navy background (`#161D38`) with soft ivory text (`#F9F8F6`), 52px height on mobile, fully pill-shaped (`rounded-full`), paired with a slight haptic-like scale transition on press (`scale: 0.98`).
- **Secondary / Lilac:** Lavender wash (`#EADBFC`) with deep navy text (`#161D38`), used for secondary workflows such as "Transferir" or "Filtrar".
- **Ghost:** Transparent background with subtle navy typography and borderless design for dismissive or auxiliary actions.

### Cards & Financial Tiles
- **Hero Balance Card:** Navy canvas (`#0E1326`), carrying an integrated linear accent gradient of `#161D38` to `#242E54`. Metric figures are displayed in stark crisp white with secondary indicator tags set in lilac (`#D8B4F8`).
- **Standard Account/Card Tile:** Pure white background, `rounded-2xl`, faint neutral edge border, soft inner padding (`1.25rem`).

### Chips & Semantic Status Badges
- **Format:** Height of 28px–32px, `rounded-full`, horizontal padding of `0.75rem`.
- **Inflow Tag:** Background `#EAF7F0`, text `#1F7A4D`, accompanied by a tiny upward indicator arrow.
- **Expense Tag:** Background `#FDF0EE`, text `#B83A30`.
- **Due Date Pill:** Background `#FCF5E9`, text `#9C690E`.
- **Goal Pill:** Background `#F6EEFD`, text `#7C3FB5`.

### Input Fields & Controls
- **Inputs:** Pill or 16px rounded borders with ivory/light-gray fill (`#F3F2EE`), transitioning to a crisp 1.5px lilac ring (`#C49BF0`) on focus. Label floats cleanly in `label-sm` slate text.
- **Checkboxes & Radios:** Fully rounded check indicators. In checked state, fills with `#161D38` or `#C49BF0` with a smooth SVG checkmark reveal.

### Transaction List Items
- Fluid horizontal layout with 44px round icon badges (tinted matching their category), item headline in `title-md`, timestamp in `body-sm` slate, and amount flush-right formatted in tabular numerals.
- Soft tap state yields a delicate background shift to `#F3F0EC`.