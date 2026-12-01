# Design: Localworkman UK

The locked system. Every Hallmark run reads this first and inner directory pages share it. Homepage (`/`) remains unchanged in `homepage.css`.

## System
- Genre: modern-minimal
- Shapes: Pricing (`Offer` + switcher), Trust & Safety (`Index-First` + hairline ledger), Search (`Ecosystem Index` + map), Trader Profile (`Offer` + business dossier)
- Theme: brand (`navy ink & blurple accent on cool crisp paper`)
- Axes: light/grotesk-sans/chromatic-indigo · posture: restrained

## Tokens
`src/styles/tokens.css` is the source of truth:
```css
:root {
  --color-paper: oklch(99.5% 0.002 250);
  --color-paper-2: oklch(97.8% 0.006 250);
  --color-paper-3: oklch(95.2% 0.009 250);
  --color-ink: oklch(24.5% 0.065 250);
  --color-ink-2: oklch(34% 0.042 250);
  --color-muted: oklch(46% 0.025 250);
  --color-rule: oklch(90% 0.01 250);
  --color-accent: oklch(50.5% 0.245 278);
  --color-accent-ink: oklch(99% 0.003 250);
  --color-focus: oklch(50.5% 0.245 278);
  --font-display: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-body: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-outlier: var(--font-body);
  --radius-card: 8px; --radius-pill: 999px; --rule-hair: 1px;
  --shadow-card: 0 2px 6px oklch(20% 0.04 250 / 0.04);
}
```

## Controls
- Primary: solid `--color-accent` fill with `--color-accent-ink` text, `6px` radius, `44px` min height.
- Secondary: `1px solid var(--color-rule)` outline over `--color-paper`, same radius and height.

## Motion
- Character: calm and still; CSS state transitions on `transform`, `opacity`, `background-color`, and `border-color` only; collapsed under `prefers-reduced-motion: reduce`.

## Exports
`src/styles/tokens.css` and `src/styles/base.css`.
