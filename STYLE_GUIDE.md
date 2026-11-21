# MonoCore — Monochromatic Style Guide & Design Tokens

A lean, minimalist, Pinterest-inspired **Monochromatic** design system built for high-throughput operational dashboards.

## Core Principles
1. **Strict Monochromatic Palette**: High-contrast Zinc/Slate grayscale. Zero saturated chromatic noise.
2. **Tactile Pinterest Geometry**: Generous curves (`--mono-radius-card: 20px`), full-pill actions (`--mono-radius-pill: 9999px`), and razor-thin `1px` hairlines.
3. **Soft Diffuse Elevation**: Smooth physics-based hover transitions and diffuse ambient shadows.
4. **Config-Driven Routing & Sidebar**: Single source of truth in `src/config/navigation.ts`.

## Design Tokens (`src/styles/design-tokens.css`)

### Color & Surface Scale
- `--mono-canvas`: `#fafafa` (Light) / `#09090b` (Dark)
- `--mono-surface`: `#ffffff` (Light) / `#121214` (Dark)
- `--mono-surface-subtle`: `#f4f4f5` (Light) / `#18181b` (Dark)
- `--mono-text-primary`: `#09090b` (Light) / `#fafafa` (Dark)
- `--mono-text-secondary`: `#52525b` (Light) / `#d4d4d8` (Dark)
- `--mono-text-muted`: `#71717a` (Light) / `#a1a1aa` (Dark)
- `--mono-border`: `#e4e4e7` (Light) / `#27272a` (Dark)
- `--mono-solid`: `#09090b` (Light) / `#fafafa` (Dark)
- `--mono-solid-fg`: `#ffffff` (Light) / `#09090b` (Dark)

### Utility Classes
- `.mono-card`: Base Pinterest pin surface
- `.mono-card-interactive`: Pin card with subtle hover lift and ring
- `.mono-pill`: Rounded status chip
- `.mono-pill-solid`: High-contrast solid pill
- `.mono-pill-tag`: Micro uppercase tag
- `.mono-btn-primary`: High-contrast solid action button
- `.mono-btn-secondary`: Crisp bordered surface button
- `.mono-btn-ghost`: Borderless hover fill button
- `.mono-input`: Minimalist form control with subtle focus ring
- `.mono-stat-value`: Large metric number with `-0.035em` tight tracking
- `.mono-dot`: Pulsing indicator dot
