# AGENTS.md

## Commands

- `npm run dev` - Dev server on port 7777
- `npm run build` - Build to dist/
- `npm run lint` - TypeScript typecheck via `tsc --noEmit`

## Setup

- `npm install` runs postinstall script: `node ./scripts/patch-r3f-timer.mjs`

## Project Structure

```
src/
├── main.tsx              # React entry point
├── App.tsx               # Main app: Canvas, Physics, Scene composition
├── store.ts              # Zustand global state (settings, game state)
├── settings.ts           # Default settings, normalization functions
├── constants.ts          # Static game constants
├── locations.ts          # City coordinate generation
├── hooks/
│   └── useControls.ts   # Keyboard input handling
├── utils/
│   ├── signText.ts         # Sign text generation (street names, business names, neon)
│   └── exportGLTF.ts       # GLTF/GLB export utility
├── components/
│   ├── City.tsx            # Procedural city blocks, houses, roads
│   ├── Ground.tsx          # Terrain plane, grass patches, debug
│   ├── Trees.tsx            # Procedural trees with configurable params
│   ├── Rocks.tsx           # Scattered rocks with color variety
│   ├── Mountains.tsx        # Distant mountain range
│   ├── Props.tsx           # Street furniture (benches, lights, etc)
│   ├── Traffic.tsx         # AI vehicle system (cars + buses)
│   ├── Bus.tsx             # Detailed bus with interior, lights
│   ├── Weather.tsx         # Particle effects (snow/rain)
│   ├── Player.tsx          # Player character (disabled)
│   ├── Car.tsx             # Vehicle physics (disabled)
│   ├── Chunk.tsx           # LOD chunk system for culling
│   ├── Settings.tsx        # Settings modal UI
│   ├── WorldBuilder.tsx    # Build mode with brush placement
│   ├── HUD.tsx             # On-screen UI elements
│   ├── IntroScreen.tsx     # Start screen
│   ├── EnvironmentDetails.tsx
│   └── SceneExportHandler.tsx # GLTF export and grid/axes helpers
```

## Architecture

- **React Three Fiber** - 3D rendering with React
- **Zustand** - Global state management
- **Physics** - @react-three/cannon for collisions

### State Flow
1. `main.tsx` → creates React root
2. `App.tsx` → sets up Canvas, Physics, renders scene components
3. Components subscribe to `store.ts` for settings and game state

## Features

- **Cinematic Camera** (default): Animated hovering camera that circles the world center
- **Free Camera**: Press F to toggle orbit controls
- **Satellite View**: Press V for top-down view
- **Build Mode**: Click "Build" button to place/erase trees, rocks, buildings
- **Settings Screen**: Click "Settings" button for full settings modal (ESC to close)
- **Procedural Trees**: Configurable via Settings → Trees section
- **Procedural City**: Random house colors, doors, roofs; varied sidewalks/grass
- **Drivable Buses**: Buses with interiors that drive on roads and stop at bus stops
- **World Seed**: Regenerate world with new seed for procedural variation
- **GLTF Export**: Export world to .glb format via Settings → Export GLTF

## Settings Types

Located in `settings.ts`:
- TreeGenerationParams - procedural tree configuration
- GameSettings - all runtime settings (shadows, traffic, etc.)

## Notes

- No test framework configured
- Vite build uses React 19, R3F v9, Drei v10
- Car/Player currently disabled (toggle via code in App.tsx)