import { usePlane } from '@react-three/cannon';
import { Text } from '@react-three/drei';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../store';

const GROUND_SIZE_METERS = 2000;
const GRID_STEP_METERS = 10;
const DEBUG_RING_MARKERS = [50, 100, 200];
const DEBUG_RING_COLORS = ['#6fd3ff', '#ffd166', '#ff7b7b'] as const;
const DEBUG_REFERENCE_OFFSET: [number, number, number] = [140, 0, 140];

function GrassPatches() {
  const patches = useMemo(() => {
    const result: { pos: [number, number, number], scale: number, color: string }[] = [];
    const colors = ['#3d5c3b', '#2f4f2f', '#4a6b3a', '#355534', '#2d4c3b', '#3a5f40', '#425d35', '#2a4030'];
    
    for (let i = 0; i < 200; i++) {
      const x = (Math.random() - 0.5) * 600;
      const z = (Math.random() - 0.5) * 600;
      
      const distFromCenter = Math.sqrt(x * x + z * z);
      if (distFromCenter < 220) continue;
      
      result.push({
        pos: [x, -0.04, z],
        scale: Math.random() * 15 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    return result;
  }, []);

  return (
    <group>
      {patches.map((patch, i) => (
        <mesh key={i} position={patch.pos} rotation={[-Math.PI / 2, 0, Math.random() * Math.PI]} receiveShadow>
          <circleGeometry args={[patch.scale, 6]} />
          <meshStandardMaterial color={patch.color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function DirtPatches() {
  const patches = useMemo(() => {
    const result: { pos: [number, number, number], scale: number, color: string }[] = [];
    const colors = ['#6b5344', '#5a4636', '#7a6354', '#4d3d2d', '#5f4d3d'];
    
    for (let i = 0; i < 60; i++) {
      const x = (Math.random() - 0.5) * 600;
      const z = (Math.random() - 0.5) * 600;
      
      const distFromCenter = Math.sqrt(x * x + z * z);
      if (distFromCenter < 220) continue;
      
      result.push({
        pos: [x, -0.04, z],
        scale: Math.random() * 8 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    return result;
  }, []);

  return (
    <group>
      {patches.map((patch, i) => (
        <mesh key={i} position={patch.pos} rotation={[-Math.PI / 2, 0, Math.random() * Math.PI]} receiveShadow>
          <circleGeometry args={[patch.scale, 5]} />
          <meshStandardMaterial color={patch.color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

export function Ground() {
  const debugPhysics = useGameStore(s => s.settings.debugPhysics);
  const [ref] = usePlane(() => ({
    type: 'Static',
    rotation: [-Math.PI / 2, 0, 0],
    material: 'ground',
  }), useRef<THREE.Mesh>(null));

  return (
    <group>
      {/* Invisible collision plane */}
      <mesh ref={ref} visible={false}>
        <planeGeometry args={[GROUND_SIZE_METERS, GROUND_SIZE_METERS]} />
      </mesh>
      
      {/* Outer Grass Plane */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[GROUND_SIZE_METERS, GROUND_SIZE_METERS]} />
        <meshStandardMaterial color="#2d4c3b" roughness={1} metalness={0} />
      </mesh>

      <GrassPatches />
      <DirtPatches />

      <gridHelper
        args={[GROUND_SIZE_METERS, GROUND_SIZE_METERS / GRID_STEP_METERS, '#4f6675', '#2f3e49']}
        position={[0, 0.02, 0]}
      />

      {debugPhysics && (
        <group position={DEBUG_REFERENCE_OFFSET}>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[200, 0.05, 0.05]} />
            <meshBasicMaterial color="#ff5e5e" />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.05, 0.05, 200]} />
            <meshBasicMaterial color="#64a1ff" />
          </mesh>

          {DEBUG_RING_MARKERS.map((marker, index) => (
            <group key={marker}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03 + index * 0.01, 0]}>
                <ringGeometry args={[marker - 0.35, marker, 96]} />
                <meshBasicMaterial color={DEBUG_RING_COLORS[index]} transparent opacity={0.65} />
              </mesh>
              <Text
                position={[marker + 2, 1 + index * 0.2, 0]}
                fontSize={1.8}
                color={DEBUG_RING_COLORS[index]}
                anchorX="left"
                anchorY="middle"
              >
                {`${marker}m`}
              </Text>
            </group>
          ))}

          <mesh position={[1, 0.5, 1]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#f1f4f7" metalness={0} roughness={0.5} />
          </mesh>
          <Text position={[2.1, 1.2, 1]} fontSize={0.8} color="#f1f4f7" anchorX="left" anchorY="middle">
            1m cube
          </Text>
        </group>
      )}
    </group>
  );
}
