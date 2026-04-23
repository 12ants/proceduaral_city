import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store';

export function Weather() {
  const density = useGameStore(s => s.settings.weatherParticleDensity);
  const count = density === 'low' ? 400 : density === 'high' ? 1600 : 900;
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const frameAccumulator = useRef(0);

  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 400;
      const z = (Math.random() - 0.5) * 400;
      const y = Math.random() * 50;
      const speed = 0.5 + Math.random() * 0.5;
      temp.push({ x, y, z, speed });
    }
    return temp;
  }, [count]);

  useEffect(() => {
    if (!mesh.current) return;
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }, []);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    frameAccumulator.current += delta;
    if (frameAccumulator.current < 1 / 30) return;
    const frameDelta = frameAccumulator.current;
    frameAccumulator.current = 0;

    dummy.scale.set(0.05, 0.8, 0.05);
    for (let i = 0; i < particles.length; i++) {
      const particle = particles[i];
      particle.y -= particle.speed * (frameDelta * 60);
      if (particle.y < 0) {
        particle.y = 50;
      }

      dummy.position.set(particle.x, particle.y, particle.z);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#88ccff" transparent opacity={0.6} />
    </instancedMesh>
  );
}
