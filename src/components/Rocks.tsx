/**
 * Rock scatter system
 * Generates randomly placed rocks around the world with varied colors
 */

import { useBox } from '@react-three/cannon';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { offsetCityPosition, useGameStore } from '../store';
import { Chunk } from './Chunk';

/**
 * Single rock with physics body
 * Uses dodecahedron geometry for natural rock appearance
 */
function Rock({ position, scale = 1, colorIndex }: { position: [number, number, number], scale?: number, colorIndex?: number }) {
  const halfExtent = scale * 1.5;
  const [ref] = useBox(() => ({
    type: 'Static',
    position: [position[0], position[1] + halfExtent, position[2]],
    args: [halfExtent * 2, halfExtent * 2, halfExtent * 2],
  }), useRef<THREE.Mesh>(null));

  const rockColors = ['#6b6b6b', '#8b7355', '#5f7161', '#7a5c5c', '#4a4a4a', '#6e5f4a', '#5a6e7a', '#7a6e5a'];
  const color = rockColors[(colorIndex || 0) % rockColors.length];

  return (
    <mesh ref={ref} castShadow receiveShadow>
      <dodecahedronGeometry args={[scale * 1.5, 1]} />
      <meshStandardMaterial color={color} roughness={0.9} metalness={0.1} flatShading />
    </mesh>
  );
}

/**
 * Rock system - generates scattered rocks outside the city
 */
export function Rocks() {
  const drawDistance = useGameStore(s => s.settings.drawDistance);
  const chunks = useMemo(() => {
    const rockPositions: { pos: [number, number, number], scale: number, colorIndex: number }[] = [];
    
    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 220 + Math.random() * 150;
      rockPositions.push({ 
        pos: offsetCityPosition(Math.cos(angle) * radius, 0, Math.sin(angle) * radius), 
        scale: Math.random() * 2 + 0.5,
        colorIndex: Math.floor(Math.random() * 8),
      });
    }

    const CHUNK_SIZE = 80;
    const map: Record<string, { pos: [number, number, number], scale: number, colorIndex: number }[]> = {};
    
    rockPositions.forEach(rock => {
      const key = `${Math.floor(rock.pos[0] / CHUNK_SIZE)},${Math.floor(rock.pos[2] / CHUNK_SIZE)}`;
      if (!map[key]) map[key] = [];
      map[key].push(rock);
    });
    
    return map;
  }, []);

  return (
    <group>
      {Object.entries(chunks).map(([key, rocks]) => {
        const [cx, cz] = key.split(',').map(Number);
        return (
          <Chunk key={key} position={[cx * 80 + 40, cz * 80 + 40]} renderDistance={drawDistance}>
            {rocks.map((rock, i) => <Rock key={i} position={rock.pos} scale={rock.scale} colorIndex={rock.colorIndex} />)}
          </Chunk>
        );
      })}
    </group>
  );
}
