import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { globalCarPosition } from '../store';

export function Chunk({ position, children, renderDistance = 150 }: { position: [number, number], children: React.ReactNode, renderDistance?: number }) {
  const renderDistanceSq = renderDistance * renderDistance;
  const preloadDistance = renderDistance * 0.7;
  const preloadDistanceSq = preloadDistance * preloadDistance;
  const nextCheckInRef = useRef(0);
  const [visible, setVisible] = useState(() => {
    const dx = globalCarPosition.x - position[0];
    const dz = globalCarPosition.z - position[1];
    return dx * dx + dz * dz < preloadDistanceSq;
  });

  useEffect(() => {
    const visibleRef = visible;
    let frameId: number;

    const check = () => {
      const dx = globalCarPosition.x - position[0];
      const dz = globalCarPosition.z - position[1];
      const distSq = dx * dx + dz * dz;

      const shouldBeVisible = distSq < preloadDistanceSq;
      if (shouldBeVisible !== visibleRef) {
        setVisible(shouldBeVisible);
      }

      if (visibleRef) {
        frameId = requestAnimationFrame(check);
      }
    };

    if (visible) {
      frameId = requestAnimationFrame(check);
    }

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [visible, position, preloadDistanceSq]);

  useFrame((_, delta) => {
    if (visible) return;

    if (nextCheckInRef.current > 0) {
      nextCheckInRef.current = Math.max(0, nextCheckInRef.current - delta);
      return;
    }

    nextCheckInRef.current = 0.25;

    const dx = globalCarPosition.x - position[0];
    const dz = globalCarPosition.z - position[1];
    const distSq = dx * dx + dz * dz;

    if (distSq < preloadDistanceSq) {
      setVisible(true);
    }
  });

  return visible ? <group>{children}</group> : null;
}
