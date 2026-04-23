# Procedural City

A procedural 3D city built with React Three Fiber.

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:7777

## Project Overview

This is a procedurally generated city with:
- Configurable buildings, roads, and city blocks
- Procedural trees with customizable parameters
- Street props (benches, lights, signs, etc.)
- Traffic system (disabled by default)
- Weather effects (disabled by default)
- Build mode for placing/removing objects
- Full settings UI

## Controls

| Key | Action |
|-----|--------|
| F | Toggle free camera |
| V | Satellite/top-down view |
| C | Cycle camera modes |
| ESC | Close settings |
| 1-3 | (Debug) Switch camera |

## Key Files

| File | Purpose |
|------|---------|
| `src/App.tsx` | Main scene composition |
| `src/store.ts` | Global state (Zustand) |
| `src/settings.ts` | Settings defaults & types |
| `src/components/City.tsx` | City generation |
| `src/components/Trees.tsx` | Procedural trees |
| `src/components/Settings.tsx` | Settings UI |

## Development

Run type checking:
```bash
npm run lint
```

Build for production:
```bash
npm run build
```

## Architecture

The project uses:
- **React Three Fiber** for 3D rendering
- **Zustand** for state management  
- **@react-three/cannon** for physics
- **Drei** for helpers and abstractions
- **Vite** for bundling

## Customization

### Adding New Settings

1. Add the setting type to `GameSettings` interface in `store.ts`
2. Add default value to `defaultSettings` in `settings.ts`
3. Add UI control in `Settings.tsx`

### Adding New Props

1. Create component in appropriate file (likely `Props.tsx` or new file)
2. Add to CityBlock generation in `City.tsx`
3. Add physics if needed using `useBox` or `useCylinder` from cannon

### Procedural Generation

- **Trees**: Configurable via Settings → Trees (trunk height, branch count, etc.)
- **City**: Random variations in house colors, styles, roofs per block
- **Ground**: Scattered grass/dirt patches with color variety
