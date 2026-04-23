/**
 * Procedural tree generation
 * Creates trees with configurable trunk and branch parameters
 * Based on seeded random for reproducible generation
 */

import { useBox } from '@react-three/cannon';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { CITY_OFFSET, useGameStore } from '../store';
import { Chunk } from './Chunk';
import { TreeGenerationParams, defaultTreeParams } from '../settings';

const CITY_RADIUS = 200;

/**
 * Seeded random number generator
 * Returns consistent results given the same seed value
 */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

/**
 * Check if position is outside city radius
 */
function isOutsideCity(x: number, z: number): boolean {
  const dx = (x + CITY_OFFSET[0]);
  const dz = (z + CITY_OFFSET[1]);
  return dx * dx + dz * dz > CITY_RADIUS * CITY_RADIUS;
}

/**
 * Branch data for tree structure
 */
interface Branch {
  startY: number;
  length: number;
  thickness: number;
  rotY: number;
  rotZ: number;
}

/**
 * Generate tree structure from parameters
 * Uses seeded random for reproducibility
 */
function generateTreeStructure(params: TreeGenerationParams, seed: number): { trunkHeight: number; branches: Branch[] } {
  const random = seededRandom(seed);
  
  const trunkHeight = params.trunkHeight * (0.8 + random() * params.randomness * 0.4);
  
  const branches: Branch[] = [];
  const branchPositions: number[] = [];
  
  for (let i = 0; i < params.branchCount; i++) {
    const startY = (random() * 0.6 + 0.3) * trunkHeight;
    
    let tooClose = false;
    for (const existingY of branchPositions) {
      if (Math.abs(startY - existingY) < 1.5) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    
    branchPositions.push(startY);
    
    const length = params.branchLengthMin + random() * (params.branchLengthMax - params.branchLengthMin);
    const thickness = params.branchThickness * (0.5 + random() * 0.5);
    
    const baseAngle = (params.branchAngle * Math.PI) / 180;
    const angleVariation = (random() - 0.5) * params.randomness * 0.5;
    const rotZ = baseAngle + angleVariation;
    
    const rotY = random() * Math.PI * 2;
    
    branches.push({
      startY,
      length,
      thickness,
      rotY,
      rotZ,
    });
  }
  
  return { trunkHeight, branches };
}

function ProceduralTree({ position, params }: { position: [number, number, number], params: TreeGenerationParams }) {
  const destructibles = useGameStore(s => s.settings.destructibles);
  const shadows = useGameStore(s => s.settings.shadows);
  
  const seed = useMemo(() => {
    const posSeed = Math.floor(position[0] * 1000 + position[2]);
    return params.seed + posSeed;
  }, [position, params.seed]);
  
  const { trunkHeight, branches } = useMemo(() => 
    generateTreeStructure(params, seed), 
    [params, seed]
  );
  
  const totalHeight = trunkHeight + params.branchLengthMax;
  
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? 150 : 0,
    position: [position[0], position[1] + totalHeight / 2, position[2]],
    args: [params.trunkThickness * 2, totalHeight, params.trunkThickness * 2],
    allowSleep: true,
  }), useRef<THREE.Group>(null));
  
  const trunkColor = useMemo(() => {
    const colors = ['#3d2817', '#4a3728', '#2c1810', '#5c4033', '#4d3a2b'];
    return colors[Math.floor(seededRandom(seed)() * colors.length)];
  }, [seed]);
  
  return (
    <group ref={ref}>
      <mesh position={[0, -totalHeight / 2 + trunkHeight / 2, 0]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[params.trunkThickness * 0.7, params.trunkThickness, trunkHeight, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      
      <mesh position={[0, -totalHeight / 2 + trunkHeight, 0]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[params.trunkThickness * 0.5, params.trunkThickness * 0.7, 0.8, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      
      {branches.map((branch, i) => (
        <group 
          key={i} 
          position={[0, -totalHeight / 2 + branch.startY, 0]}
          rotation={[0, branch.rotY, 0]}
        >
          <mesh 
            position={[0, branch.length / 2, 0]} 
            rotation={[branch.rotZ, 0, 0]}
            castShadow={shadows} 
            receiveShadow={shadows}
          >
            <cylinderGeometry args={[branch.thickness * 0.6, branch.thickness, branch.length, 4]} />
            <meshStandardMaterial color={trunkColor} roughness={0.95} />
          </mesh>
          
          <mesh 
            position={[
              Math.sin(branch.rotZ) * branch.length * 0.3,
              branch.length * 0.5,
              0
            ]}
            rotation={[branch.rotZ + 0.5, 0, 0]}
            castShadow={shadows}
          >
            <cylinderGeometry args={[branch.thickness * 0.4, branch.thickness * 0.5, branch.length * 0.4, 4]} />
            <meshStandardMaterial color={trunkColor} roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Trees() {
  const drawDistance = useGameStore(s => s.settings.drawDistance);
  const treeParams = useGameStore(s => s.settings.treeGeneration) || defaultTreeParams;
  
  const regenerateKey = useGameStore(s => s.settings.regenerateTrees);

  const chunks = useMemo(() => {
    const treePositions: { pos: [number, number, number]; seed: number }[] = [];
    
    const random = seededRandom(treeParams.seed + regenerateKey);
    const treeCount = 150;
    
    for (let i = 0; i < treeCount; i++) {
      const angle = random() * Math.PI * 2;
      const radius = 220 + random() * 150;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const treeSeed = Math.floor(random() * 100000);
      treePositions.push({ 
        pos: [CITY_OFFSET[0] + x, 0, CITY_OFFSET[1] + z],
        seed: treeSeed 
      });
    }

    const CHUNK_SIZE = 80;
    const map: Record<string, { pos: [number, number, number]; seed: number }[]> = {};
    
    treePositions.forEach(({ pos, seed }) => {
      const key = `${Math.floor(pos[0] / CHUNK_SIZE)},${Math.floor(pos[2] / CHUNK_SIZE)}`;
      if (!map[key]) map[key] = [];
      map[key].push({ pos, seed });
    });
    
    return map;
  }, [treeParams.seed, treeParams.branchCount, treeParams.branchLengthMin, treeParams.branchLengthMax, treeParams.trunkHeight, treeParams.trunkThickness, treeParams.branchThickness, treeParams.branchAngle, treeParams.randomness, regenerateKey]);

  return (
    <group>
      {Object.entries(chunks).map(([key, positions]) => {
        const [cx, cz] = key.split(',').map(Number);
        return (
          <Chunk key={key} position={[cx * 80 + 40, cz * 80 + 40]} renderDistance={drawDistance}>
            {positions.map(({ pos, seed }, i) => (
              <ProceduralTree 
                key={i} 
                position={pos} 
                params={{
                  ...treeParams,
                  seed: treeParams.seed + seed,
                }}
              />
            ))}
          </Chunk>
        );
      })}
    </group>
  );
}