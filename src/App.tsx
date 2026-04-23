/**
 * Main application entry point
 * Renders React-Three-Fiber canvas with game scene, physics, and UI overlays
 * @license SPDX-License-Identifier: Apache-2.0
 */

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Physics, Debug } from '@react-three/cannon';
import * as THREE from 'three';

// Game components
import { Ground } from './components/Ground';
import { IntroScreen } from './components/IntroScreen';
import { HUD } from './components/HUD';
import { SettingsScreen } from './components/Settings';
import { WorldBuilder } from './components/WorldBuilder';
import { BuildToolbar } from './components/WorldBuilder';
import { SceneExportHandler } from './components/SceneExportHandler';
import { MobileControls } from './components/MobileControls';

// Third-party 3D components
import { Sky, Environment, PerspectiveCamera, SoftShadows, OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Perf } from 'r3f-perf';

// State management and types
import { useGameStore, globalCarPosition, type ShadowQuality } from './store';

// React utilities
import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { CAR_SPAWN_POSITION } from './constants';

/**
 * Lazy-loaded world components
 * Code-split to reduce initial bundle size
 * Only loaded when cityMap setting is enabled
 */
const City = lazy(() => import('./components/City').then(m => ({ default: m.City })));
const Trees = lazy(() => import('./components/Trees').then(m => ({ default: m.Trees })));
const Mountains = lazy(() => import('./components/Mountains').then(m => ({ default: m.Mountains })));
const Traffic = lazy(() => import('./components/Traffic').then(m => ({ default: m.Traffic })));
const Weather = lazy(() => import('./components/Weather').then(m => ({ default: m.Weather })));

/**
 * Loading progress bar component
 * Displays game initialization status with step-by-step breakdown
 * Fades out after gameplay begins
 */
function LoadingBar() {
  const status = useGameStore(s => s.status);
  const loading = useGameStore(s => s.loading);
  const [show, setShow] = useState(true);
  const loadingDetailMap: Record<string, { summary: string; detail: string }> = {
    'Reserving parking lot spawn': {
      summary: 'Allocating initial spawn state',
      detail: 'Positioning the vehicle on the parking deck and resetting runtime state before control handoff.',
    },
    'Mounting terrain and road network': {
      summary: 'Constructing ground, roads, and approach routes',
      detail: 'Preparing the parking area, city asphalt, collision surfaces, and traversal paths for the first frame.',
    },
    'Preparing physics and vehicle systems': {
      summary: 'Initializing driving and movement systems',
      detail: 'Bringing up the vehicle body, player controller, physics world, and interaction bindings.',
    },
     'Streaming city chunks and props': {
       summary: 'Activating city blocks and world detail',
       detail: 'Mounting procedural blocks, trees, rocks, and optional world props around the active zone.',
     },
    'Finalizing gameplay systems': {
      summary: 'Synchronizing HUD and gameplay runtime',
      detail: 'Finalizing score state, prompts, cameras, rendering options, and the delivery loop before entering play.',
    },
    Ready: {
      summary: 'Startup complete',
      detail: 'All requested startup phases finished. Transferring control to live gameplay.',
    },
  };
  const activeDescriptor = loadingDetailMap[loading.currentStep] ?? {
    summary: loading.currentStep,
    detail: 'Preparing the next runtime stage.',
  };
  const totalSteps = loading.steps.length;
  const activeStepNumber = loading.active
    ? Math.min(loading.completedSteps + 1, totalSteps)
    : totalSteps;

  useEffect(() => {
    if (status === 'playing') {
      const timer = setTimeout(() => setShow(false), 500);
      return () => clearTimeout(timer);
    }

    setShow(true);

    // Auto-detect mobile and set setting
    const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    ) || ('ontouchstart' in window);
    
    if (isMobileDevice && useGameStore.getState) {
      const store = useGameStore.getState();
      if (store.settings && store.settings.isMobile === false) {
        store.updateSetting('isMobile', true);
      }
    }
  }, [status]);

  if (!show || (!loading.active && status !== 'playing')) return null;

  return (
    <div className="loading-screen">
      <div className="loading-block">
        <div className="loading-progress-head">
          <span>Initializing System</span>
          <span>{loading.progress}%</span>
        </div>
        <div className="loading-progress-bar">
          <span style={{ width: `${loading.progress}%` }} />
        </div>
      </div>
      <div className="loading-panel">
        <div className="loading-row">
          <span>Current Phase</span>
          <span>
            Step {activeStepNumber} / {totalSteps}
          </span>
        </div>
        <div className="loading-title">{activeDescriptor.summary}</div>
        <div className="loading-copy">{activeDescriptor.detail}</div>
        <div className="loading-stats">
          <div className="loading-stat">
            <div>Completed</div>
            <div className="loading-stat__value">{loading.completedSteps}</div>
          </div>
          <div className="loading-stat">
            <div>Remaining</div>
            <div className="loading-stat__value">{Math.max(totalSteps - activeStepNumber, 0)}</div>
          </div>
          <div className="loading-stat">
            <div>Status</div>
            <div className="loading-stat__value">{loading.active ? 'Booting' : 'Ready'}</div>
          </div>
        </div>
      </div>
      <div className="loading-steps">
        {loading.steps.map((step, index) => {
          const isComplete = index < loading.completedSteps;
          const isActive = index === loading.completedSteps && loading.active;
          const className = isComplete
            ? 'loading-step loading-step--done'
            : isActive
              ? 'loading-step loading-step--active'
              : 'loading-step';

          return (
            <div key={step} className={className}>
              <div className="loading-step__row">
                <span>{step}</span>
                <span>{isComplete ? '[done]' : isActive ? '[load]' : '[wait]'}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const startGame = useGameStore(s => s.startGame);
  const settings = useGameStore(s => s.settings);
  const status = useGameStore(s => s.status);
  const interactPrompt = useGameStore(s => s.interactPrompt);
  const isPlaying = status === 'playing';
  const dpr = typeof window === 'undefined'
    ? 1
    : Math.min(window.devicePixelRatio || 1, settings.pixelRatioCap);
  const shadowQuality = settings.shadowQuality;

  useEffect(() => {
    if (!isPlaying || typeof window === 'undefined') {
      return;
    }

    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) {
        return false;
      }

      const tagName = target.tagName;
      return tagName === 'INPUT' || tagName === 'SELECT' || tagName === 'TEXTAREA';
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isTypingTarget(event.target)) {
        return;
      }

      const { updateSetting } = useGameStore.getState();
      if (event.key.toLowerCase() === 'f') {
        updateSetting('freeCamera', !useGameStore.getState().settings.freeCamera);
      } else if (event.key.toLowerCase() === 'v') {
        updateSetting('satelliteView', !useGameStore.getState().settings.satelliteView);
      } else if (event.key.toLowerCase() === 'p') {
        updateSetting('debugPhysics', !useGameStore.getState().settings.debugPhysics);
      } else if (event.key.toLowerCase() === '0') {
        updateSetting('wireframe', !useGameStore.getState().settings.wireframe);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying]);

  return (
    <div className="app-shell">
      <div className="canvas-frame" />
      <div className="canvas-vignette" />
      {status === 'intro' && <IntroScreen />}
      {isPlaying && <HUD />}
      {isPlaying && <SettingsScreen />}
      {isPlaying && <BuildToolbar />}

      {isPlaying && interactPrompt && (
        <div className="overlay-prompt">
          {interactPrompt}
        </div>
      )}

      <LoadingBar />

      <Canvas
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false }}
        shadows={settings.shadows ? { type: THREE.PCFShadowMap } : false}
        camera={{ position: [0, 5, 15], fov: settings.fov, near: 0.1, far: 5000 }}
        dpr={dpr}
      >
        {isPlaying && <AdaptivePerformanceGuard />}
        <color attach="background" args={[settings.timeOfDay === 'twilight' ? '#ff9e79' : '#1a1a2e']} />

        <Sky
          sunPosition={settings.timeOfDay === 'twilight' ? [160, 5, 200] : [100, -5, 100]}
          turbidity={settings.timeOfDay === 'twilight' ? 110 : 5}
          rayleigh={settings.timeOfDay === 'twilight' ? 4 : 1}
        />
        <Environment preset={settings.timeOfDay === 'twilight' ? 'sunset' : 'night'} />

        <ambientLight intensity={settings.shadows ? (settings.timeOfDay === 'twilight' ? 0.5 : 0.3) : 0.4} />

        {settings.shadows && (
          <>
            <SoftShadows
              size={shadowQuality === 'high' ? 18 : 10}
              focus={0.4}
              samples={shadowQuality === 'high' ? 8 : 4}
            />
            <DynamicShadows quality={shadowQuality === 'off' ? 'low' : shadowQuality} />
          </>
        )}

        <Physics broadphase="SAP" gravity={[0, -9, 0]}>
          {settings.debugPhysics ? (
            <Debug color="black" scale={1}>
              <Scene />
            </Debug>
          ) : (
            <Scene />
          )}
        </Physics>

        {settings.postProcessing && (
          <EffectComposer>
            <Bloom luminanceThreshold={1} mipmapBlur intensity={0.5} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>
        )}

        <WireframeEffect enabled={settings.wireframe} />

        {settings.devInfo && isPlaying && <Perf position="bottom-right" />}
      </Canvas>
    </div>
  );
}

function AdaptivePerformanceGuard() {
  const status = useGameStore(s => s.status);
  const settings = useGameStore(s => s.settings);
  const settingsRef = useRef(settings);
  const updateSettingRef = useRef(useGameStore.getState().updateSetting);
  const badFrameSeconds = useRef(0);
  const cooldownSeconds = useRef(0);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    updateSettingRef.current = useGameStore.getState().updateSetting;
  });

  useFrame((_, delta) => {
    if (status !== 'playing') {
      badFrameSeconds.current = 0;
      cooldownSeconds.current = 0;
      return;
    }

    const frameTimeMs = delta * 1000;
    if (frameTimeMs > 22) {
      badFrameSeconds.current += delta;
    } else {
      badFrameSeconds.current = Math.max(0, badFrameSeconds.current - delta * 1.4);
    }

    if (cooldownSeconds.current > 0) {
      cooldownSeconds.current -= delta;
      return;
    }

    if (badFrameSeconds.current < 2.5) {
      return;
    }

    const current = settingsRef.current;
    const updateSetting = updateSettingRef.current;

    if (current.postProcessing) {
      updateSetting('postProcessing', false);
    } else if (current.shadows) {
      updateSetting('shadows', false);
    } else if (current.weather) {
      updateSetting('weather', false);
    } else if (current.traffic) {
      updateSetting('traffic', false);
      if (current.trafficVehicleCount > 0) {
        updateSetting('trafficVehicleCount', 0);
      }
    } else if (current.drawDistance > 120) {
      updateSetting('drawDistance', current.drawDistance - 20);
    } else {
      return;
    }

    badFrameSeconds.current = 0;
    cooldownSeconds.current = 4;
  });

  return null;
}

function WireframeEffect({ enabled }: { enabled: boolean }) {
  const { scene } = useThree();
  const origWireframes = useRef<Map<THREE.Material, boolean>>(new Map());

  useFrame(() => {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        const mat = obj.material as THREE.Material;
        if (enabled) {
          if (!origWireframes.current.has(mat)) {
            origWireframes.current.set(mat, (mat as THREE.MeshStandardMaterial).wireframe);
          }
          (mat as THREE.MeshStandardMaterial).wireframe = true;
        } else if (origWireframes.current.has(mat)) {
          (mat as THREE.MeshStandardMaterial).wireframe = origWireframes.current.get(mat) ?? false;
        }
      }
    });
  });

  return null;
}

function Scene() {
  const settings = useGameStore(s => s.settings);

  return (
    <>
      <Ground />
      <Suspense fallback={null}>
        {settings.cityMap && (
          <>
            <City key={`city-${settings.destructibles}`} />
            <Trees key={`trees-${settings.destructibles}`} />
            <Mountains />
            {settings.traffic && <Traffic key={`traffic-${settings.trafficVehicleCount}`} />}
            {settings.weather && <Weather key={`weather-${settings.weatherParticleDensity}`} />}
          </>
        )}
      </Suspense>
      <SceneExportHandler />
      <MobileControls />
      <WorldBuilder />
      {settings.freeCamera && <FreeCamera />}
      {!settings.freeCamera && settings.satelliteView && <SatelliteCamera />}
      {!settings.freeCamera && !settings.satelliteView && <CinematicCamera />}
    </>
  );
}

function CinematicCamera() {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null!);
  const angleRef = useRef(0);
  const targetPos = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((_, delta) => {
    if (!cameraRef.current) return;
    angleRef.current += delta * 0.15;
    const radius = 80;
    const height = 45;
    const x = Math.cos(angleRef.current) * radius;
    const z = Math.sin(angleRef.current) * radius;
    const y = height + Math.sin(angleRef.current * 0.5) * 15;
    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(targetPos.current);
  });

  return <PerspectiveCamera ref={cameraRef} makeDefault fov={50} position={[80, 45, 0]} near={0.1} far={5000} />;
}

function FreeCamera() {
  return (
    <>
      <PerspectiveCamera
        makeDefault
        fov={55}
        position={[32, 18, 32]}
        near={0.1}
        far={5000}
      />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        target={[0, 0, 0]}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </>
  );
}

function SatelliteCamera() {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null!);
  const desiredPosition = useRef(new THREE.Vector3(0, 150, 0));
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    if (cameraRef.current) {
      cameraRef.current.position.lerp(desiredPosition.current, 0.12);
      cameraRef.current.lookAt(lookTarget.current);
    }
  });

  return <PerspectiveCamera ref={cameraRef} makeDefault fov={50} position={[0, 150, 0]} near={0.1} far={5000} />;
}

// Offset computed once at module level — not a hook value, never changes.
const SHADOW_LIGHT_OFFSET = new THREE.Vector3(40, 60, 150).normalize().multiplyScalar(100);

function DynamicShadows({ quality }: { quality: Exclude<ShadowQuality, 'off'> }) {
  const lightRef = useRef<THREE.DirectionalLight>(null!);
  const targetRef = useRef<THREE.Object3D>(null!);
  const offset = SHADOW_LIGHT_OFFSET;
  const shadowMapSize = quality === 'high' ? 1536 : 768;
  const shadowExtent = quality === 'high' ? 50 : 36;
  const shadowFar = quality === 'high' ? 180 : 140;
  const shadowBias = quality === 'high' ? -0.00035 : -0.0006;

  useEffect(() => {
    if (lightRef.current && targetRef.current) {
      lightRef.current.target = targetRef.current;
    }
  }, []);

  useFrame(() => {
    if (lightRef.current && targetRef.current) {
      lightRef.current.position.set(
        globalCarPosition.x + offset.x,
        globalCarPosition.y + offset.y,
        globalCarPosition.z + offset.z,
      );
      targetRef.current.position.set(globalCarPosition.x, globalCarPosition.y, globalCarPosition.z);
    }
  });

  return (
    <group>
      <directionalLight
        ref={lightRef}
        castShadow
        intensity={0.8}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-near={10}
        shadow-camera-far={shadowFar}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-bias={shadowBias}
      />
      <object3D ref={targetRef} />
    </group>
  );
}
