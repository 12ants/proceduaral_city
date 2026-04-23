import { useEffect, useRef, useState } from 'react';
import { globalCarPosition, useGameStore } from '../store';

export function HUD() {
  const score = useGameStore(state => state.score);
  const playerState = useGameStore(state => state.playerState);
  const playerPosition = useGameStore(state => state.playerPosition);
  const carDamage = useGameStore(state => state.carDamage);
  const vehicleType = useGameStore(state => state.vehicleType);
  const drivingCameraMode = useGameStore(state => state.drivingCameraMode);
  const settings = useGameStore(state => state.settings);

  const positionRef = useRef<HTMLSpanElement>(null);
  const fpsRef = useRef<HTMLSpanElement>(null);
  const [fps, setFps] = useState(60);
  const frameTimesRef = useRef<number[]>([]);
  const lastTimeRef = useRef(performance.now());

  // FPS tracking
  useEffect(() => {
    let animationId: number;
    const updateFps = () => {
      const now = performance.now();
      const delta = now - lastTimeRef.current;
      lastTimeRef.current = now;
      
      frameTimesRef.current.push(delta);
      if (frameTimesRef.current.length > 60) {
        frameTimesRef.current.shift();
      }
      
      const avgDelta = frameTimesRef.current.reduce((a, b) => a + b, 0) / frameTimesRef.current.length;
      setFps(Math.round(1000 / avgDelta));
      
      animationId = requestAnimationFrame(updateFps);
    };
    animationId = requestAnimationFrame(updateFps);
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Calculate position for display
  const pos = playerState === 'walking' ? playerPosition : [globalCarPosition.x, globalCarPosition.y, globalCarPosition.z];

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (positionRef.current) {
        positionRef.current.textContent = `${pos[0].toFixed(1)}, ${pos[1].toFixed(1)}, ${pos[2].toFixed(1)}`;
      }
    }, 500);

    return () => window.clearInterval(intervalId);
  }, [pos]);

  const cameraMode = settings.freeCamera
    ? 'Free Orbit'
    : settings.satelliteView
      ? 'Satellite'
      : ['Chase', 'Wide', 'Top', 'Dash'][drivingCameraMode];
  const activePosition = playerState === 'walking' ? playerPosition : [globalCarPosition.x, globalCarPosition.y, globalCarPosition.z];
  const actorLabel = playerState === 'driving' ? `${vehicleType} / driving` : 'on foot';

  return (
    <>
      {/* Controls overlay */}
      <div className="controls-overlay">
        <div className="controls-overlay__item"><span>F</span> Camera</div>
        <div className="controls-overlay__item"><span>V</span> Satellite</div>
        <div className="controls-overlay__item"><span>ESC</span> Settings</div>
      </div>

      {/* FPS counter */}
      <div className="fps-counter" style={{ color: fps >= 50 ? '#4f8' : fps >= 30 ? '#fa4' : '#f44' }}>
        {fps} FPS
      </div>

      <div className="status-strip" aria-label="Runtime state">
        <div className="status-strip__group">
          <span className="status-strip__title">Actor</span>
          <span className="status-strip__item"><strong>State</strong>{actorLabel}</span>
          <span className="status-strip__item"><strong>Camera</strong>{cameraMode}</span>
          <span className="status-strip__item"><strong>Position</strong><span ref={positionRef}>{pos[0].toFixed(1)}, {pos[1].toFixed(1)}, {pos[2].toFixed(1)}</span></span>
        </div>
        <div className="status-strip__group">
          <span className="status-strip__title">World</span>
          <span className="status-strip__item"><strong>Traffic</strong>{settings.traffic ? settings.trafficVehicleCount : 'Off'}</span>
          <span className="status-strip__item"><strong>Buses</strong>{settings.busCount > 0 ? settings.busCount : 'Off'}</span>
          <span className="status-strip__item"><strong>Weather</strong>{settings.weather ? settings.weatherParticleDensity : 'Off'}</span>
          <span className="status-strip__item"><strong>Seed</strong>{settings.worldSeed}</span>
        </div>
        <div className="status-strip__group">
          <span className="status-strip__title">Display</span>
          <span className="status-strip__item"><strong>Grid</strong>{settings.showGrid ? 'On' : 'Off'}</span>
          <span className="status-strip__item"><strong>Axes</strong>{settings.showAxes ? 'On' : 'Off'}</span>
          <span className="status-strip__item"><strong>DPR</strong>{settings.pixelRatioCap}x</span>
        </div>
      </div>
    </>
  );
}
