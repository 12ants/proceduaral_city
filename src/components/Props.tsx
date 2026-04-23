import { useRef } from 'react';
import { useBox } from '@react-three/cannon';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../store';
import { generateBusinessText, shouldBeNeon, getNeonColor, generateNeonText } from '../utils/signText';

// ---------------------------------------------------------------------------
// Physics mass / damping presets
// High mass + high damping = solid urban furniture that can be nudged by a
// vehicle but never goes flying. Lower values for lighter props.
// ---------------------------------------------------------------------------
const HEAVY  = { mass: 600, ld: 0.6, ad: 0.95 };  // bus-stop, billboard, tree, fountain
const MEDIUM = { mass: 250, ld: 0.5, ad: 0.92 };  // bench
const LIGHT  = { mass: 80,  ld: 0.4, ad: 0.90 };  // trash can, hydrant, mailbox, planter, bollard

// ---------------------------------------------------------------------------
// FenceRow — respects destructibles; each section collapses as one body
// ---------------------------------------------------------------------------
export function FenceRow({ position, rotation, count }: { position: [number, number, number], rotation: [number, number, number], count: number }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const totalWidth = count * 4;
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? count * 40 : 0,
    args: [totalWidth, 2, 0.3],
    position: [position[0], position[1] + 1, position[2]],
    rotation,
    linearDamping: 0.5,
    angularDamping: 0.95,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      {[...Array(count)].map((_, i) => (
        <group key={i} position={[i * 4 - totalWidth / 2 + 2, 0, 0]}>
          <mesh position={[0, 0, 0]} castShadow={shadows}>
            <boxGeometry args={[0.2, 2, 0.2]} />
            <meshStandardMaterial color="#4d3a2b" />
          </mesh>
          <mesh position={[2, 0.5, 0]} castShadow={shadows}>
            <boxGeometry args={[4, 0.2, 0.1]} />
            <meshStandardMaterial color="#4d3a2b" />
          </mesh>
          <mesh position={[2, -0.3, 0]} castShadow={shadows}>
            <boxGeometry args={[4, 0.2, 0.1]} />
            <meshStandardMaterial color="#4d3a2b" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Bench
// ---------------------------------------------------------------------------
export function Bench({ position, rotation }: { position: [number, number, number], rotation: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  // Single box collider enclosing the whole bench (3 × 1 × 1 m)
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? MEDIUM.mass : 0,
    args: [3, 0.9, 1],
    position: [position[0], position[1] + 0.45, position[2]],
    rotation,
    linearDamping: MEDIUM.ld,
    angularDamping: MEDIUM.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      {/* Legs */}
      <mesh position={[-1.2, -0.05, 0.4]} castShadow={shadows}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color="#222222" />
      </mesh>
      <mesh position={[1.2, -0.05, 0.4]} castShadow={shadows}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color="#222222" />
      </mesh>
      <mesh position={[-1.2, -0.05, -0.4]} castShadow={shadows}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color="#222222" />
      </mesh>
      <mesh position={[1.2, -0.05, -0.4]} castShadow={shadows}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color="#222222" />
      </mesh>
      {/* Seat */}
      <mesh position={[0, 0.35, 0]} castShadow={shadows}>
        <boxGeometry args={[3, 0.1, 1]} />
        <meshStandardMaterial color="#4d3a2b" />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.95, -0.45]} rotation={[0.2, 0, 0]} castShadow={shadows}>
        <boxGeometry args={[3, 0.8, 0.1]} />
        <meshStandardMaterial color="#4d3a2b" />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// TrashCan
// ---------------------------------------------------------------------------
export function TrashCan({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? LIGHT.mass : 0,
    args: [0.9, 1.35, 0.9],
    position: [position[0], position[1] + 0.675, position[2]],
    linearDamping: LIGHT.ld,
    angularDamping: LIGHT.ad,
    allowSleep: true,
  }), useRef<THREE.Mesh>(null));

  return (
    <mesh ref={ref} castShadow={shadows}>
      <boxGeometry args={[0.9, 1.35, 0.9]} />
      <meshStandardMaterial color="#224422" roughness={0.8} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Bollard
// ---------------------------------------------------------------------------
export function Bollard({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? LIGHT.mass : 0,
    args: [0.35, 1.15, 0.35],
    position: [position[0], position[1] + 0.575, position[2]],
    linearDamping: LIGHT.ld,
    angularDamping: LIGHT.ad,
    allowSleep: true,
  }), useRef<THREE.Mesh>(null));

  return (
    <mesh ref={ref} castShadow={shadows}>
      <boxGeometry args={[0.35, 1.15, 0.35]} />
      <meshStandardMaterial color="#444444" />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// FireHydrant
// ---------------------------------------------------------------------------
export function FireHydrant({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? LIGHT.mass * 1.5 : 0,
    args: [0.5, 0.85, 0.5],
    position: [position[0], position[1] + 0.425, position[2]],
    linearDamping: LIGHT.ld,
    angularDamping: LIGHT.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      <mesh position={[0, 0, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.15, 0.2, 0.8, 8]} />
        <meshStandardMaterial color="#cc3333" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 8]} />
        <meshStandardMaterial color="#cc3333" roughness={0.5} />
      </mesh>
      <mesh position={[0.15, 0.15, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.15]} />
        <meshStandardMaterial color="#aaaaaa" metalness={0.8} />
      </mesh>
      <mesh position={[-0.15, 0.15, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.15]} />
        <meshStandardMaterial color="#aaaaaa" metalness={0.8} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// BusStop — one box for the whole shelter
// ---------------------------------------------------------------------------
export function BusStop({ position, rotation }: { position: [number, number, number], rotation: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? HEAVY.mass : 0,
    args: [4.2, 3.2, 1.2],
    position: [position[0], position[1] + 1.6, position[2]],
    rotation,
    linearDamping: HEAVY.ld,
    angularDamping: HEAVY.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      {/* Back glass */}
      <mesh position={[0, -0.1, -0.55]} castShadow={shadows}>
        <boxGeometry args={[4, 3, 0.1]} />
        <meshStandardMaterial color="#88ccff" transparent opacity={0.4} roughness={0.1} />
      </mesh>
      {/* Side glass */}
      <mesh position={[-2, -0.1, -0.15]} rotation={[0, Math.PI / 2, 0]} castShadow={shadows}>
        <boxGeometry args={[0.8, 3, 0.1]} />
        <meshStandardMaterial color="#88ccff" transparent opacity={0.4} roughness={0.1} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 1.5, -0.15]} castShadow={shadows}>
        <boxGeometry args={[4.2, 0.1, 1.2]} />
        <meshStandardMaterial color="#333333" roughness={0.8} />
      </mesh>
      {/* Poles */}
      <mesh position={[-2, -0.1, -0.55]} castShadow={shadows}>
        <cylinderGeometry args={[0.05, 0.05, 3, 8]} />
        <meshStandardMaterial color="#555555" metalness={0.8} />
      </mesh>
      <mesh position={[2, -0.1, -0.55]} castShadow={shadows}>
        <cylinderGeometry args={[0.05, 0.05, 3, 8]} />
        <meshStandardMaterial color="#555555" metalness={0.8} />
      </mesh>
      {/* Bench */}
      <mesh position={[0, -0.9, -0.25]} castShadow={shadows}>
        <boxGeometry args={[3, 0.1, 0.6]} />
        <meshStandardMaterial color="#4d3a2b" />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Traffic Sign
// ---------------------------------------------------------------------------
export function TrafficSign({ position, rotation, signType = 'stop' }: { position: [number, number, number], rotation: [number, number, number], signType?: 'stop' | 'yield' | 'speed25' | 'speed35' | 'oneway' }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? LIGHT.mass : 0,
    position: [position[0], position[1] + 1.5, position[2]],
    rotation,
    args: [0.3, 3, 0.3],
    linearDamping: LIGHT.ld,
    angularDamping: LIGHT.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  const signColors: Record<string, string> = {
    stop: '#ff3333',
    yield: '#ffcc00',
    speed25: '#3333ff',
    speed35: '#3333ff',
    oneway: '#ffffff'
  };
  
  const signText: Record<string, string> = {
    stop: 'STOP',
    yield: 'YIELD',
    speed25: '25',
    speed35: '35',
    oneway: '→'
  };

  return (
    <group ref={ref}>
      <mesh position={[0, 0, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.08, 0.08, 3, 6]} />
        <meshStandardMaterial color="#444444" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.8, 0]} rotation={[0, 0, 0]} castShadow={shadows}>
        <circleGeometry args={[0.6, 8]} />
        <meshStandardMaterial color={signColors[signType]} roughness={0.5} />
      </mesh>
      <Text
        position={[0, 1.8, 0.05]}
        fontSize={0.4}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {signText[signType]}
      </Text>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Sewer Grate
// ---------------------------------------------------------------------------
export function SewerGrate({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  
  return (
    <group position={position}>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow={shadows}>
        <circleGeometry args={[0.6, 8]} />
        <meshStandardMaterial color="#222222" roughness={0.9} />
      </mesh>
      {/* Grate bars */}
      {[0, Math.PI/4, Math.PI/2, Math.PI*0.75].map((angle, i) => (
        <mesh key={i} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, angle]} castShadow={shadows}>
          <boxGeometry args={[0.8, 0.08, 0.05]} />
          <meshStandardMaterial color="#333333" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Park Fountain
// ---------------------------------------------------------------------------
export function ParkFountain({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  
  return (
    <group position={position}>
      {/* Base pool */}
      <mesh position={[0, 0.1, 0]} castShadow={shadows}>
        <cylinderGeometry args={[2.5, 2.8, 0.5, 16]} />
        <meshStandardMaterial color="#888888" roughness={0.8} />
      </mesh>
      {/* Water */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[2.3, 2.3, 0.1, 16]} />
        <meshStandardMaterial color="#4a9eff" transparent opacity={0.7} roughness={0.1} />
      </mesh>
      {/* Center pillar */}
      <mesh position={[0, 1, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.4, 0.5, 2, 8]} />
        <meshStandardMaterial color="#666666" roughness={0.7} />
      </mesh>
      {/* Top bowl */}
      <mesh position={[0, 2.2, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.8, 0.6, 0.4, 12]} />
        <meshStandardMaterial color="#666666" roughness={0.7} />
      </mesh>
      {/* Water spray effect */}
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.5, 8]} />
        <meshStandardMaterial color="#88ccff" transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Awning
// ---------------------------------------------------------------------------
export function Awning({ position, rotation, color = '#cc2222' }: { position: [number, number, number], rotation: [number, number, number], color?: string }) {
  const shadows = useGameStore(s => s.settings.shadows);
  
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0]} castShadow={shadows}>
        <boxGeometry args={[3, 0.1, 1.5]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* Scalloped edge */}
      {[-1.2, -0.4, 0.4, 1.2].map((x, i) => (
        <mesh key={i} position={[x, 0, 0.7]} castShadow={shadows}>
          <sphereGeometry args={[0.2, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Billboard
// ---------------------------------------------------------------------------
export function Billboard({ position, rotation, seed = 0 }: { position: [number, number, number], rotation: [number, number, number], seed?: number }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? HEAVY.mass : 0,
    args: [0.8, 12, 0.8],
    position: [position[0], position[1] + 6, position[2]],
    rotation,
    linearDamping: HEAVY.ld,
    angularDamping: HEAVY.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  const billboardText = generateBusinessText(seed);
  const isNeon = shouldBeNeon(seed + 100);
  const neonColor = getNeonColor(seed + 200);

  return (
    <group ref={ref}>
      {/* Pole */}
      <mesh position={[0, -2, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.3, 0.4, 8, 8]} />
        <meshStandardMaterial color="#333333" />
      </mesh>
      {/* Board back - slightly thicker to prevent z-fighting */}
      <mesh position={[0, 2, 0.01]} castShadow={shadows}>
        <boxGeometry args={[8, 4, 0.6]} />
        <meshStandardMaterial color={isNeon ? '#0a0a0a' : '#222222'} />
      </mesh>
      {/* Board face */}
      <mesh position={[0, 2, 0.31]} castShadow={shadows}>
        <boxGeometry args={[8, 4, 0.02]} />
        <meshStandardMaterial color={isNeon ? '#0a0a0a' : '#111111'} />
      </mesh>
      {isNeon ? (
        <>
          <Text
            position={[0, 2, 0.33]}
            fontSize={1.0}
            color={neonColor}
            anchorX="center"
            anchorY="middle"
            align="center"
          >
            {billboardText}
          </Text>
          {/* Neon glow - behind text */}
          <mesh position={[0, 2, 0.32]}>
            <planeGeometry args={[7.8, 3.8]} />
            <meshBasicMaterial color={neonColor} transparent opacity={0.15} />
          </mesh>
        </>
      ) : (
        <>
          <Text
            position={[0, 2, 0.33]}
            fontSize={1.0}
            color="#ffcc00"
            anchorX="center"
            anchorY="middle"
            align="center"
          >
            {billboardText}
          </Text>
          {/* Billboard face texture */}
          <mesh position={[0, 2, 0.32]}>
            <planeGeometry args={[7.8, 3.8]} />
            <meshStandardMaterial color="#ffcc00" emissive="#ffaa00" emissiveIntensity={0.2} />
          </mesh>
        </>
      )}
      {/* Board outline for definition */}
      <mesh position={[0, 2, 0.01]} castShadow={shadows}>
        <boxGeometry args={[8.02, 4.02, 0.62]} />
        <meshStandardMaterial color="#000000" transparent opacity={0.1} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------
export function Tree({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  // Upright box collider for the whole tree (trunk + crown)
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? HEAVY.mass : 0,
    args: [1.5, 5, 1.5],
    position: [position[0], position[1] + 2.5, position[2]],
    linearDamping: HEAVY.ld,
    angularDamping: HEAVY.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      {/* Trunk */}
      <mesh position={[0, -1.5, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.2, 0.3, 2, 6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>
      {/* Leaves */}
      <mesh position={[0, 0, 0]} castShadow={shadows}>
        <dodecahedronGeometry args={[1.5]} />
        <meshStandardMaterial color="#2d5a27" roughness={0.8} />
      </mesh>
      <mesh position={[0.5, 1, 0.5]} castShadow={shadows}>
        <dodecahedronGeometry args={[1]} />
        <meshStandardMaterial color="#3a7033" roughness={0.8} />
      </mesh>
      <mesh position={[-0.5, 0.5, -0.5]} castShadow={shadows}>
        <dodecahedronGeometry args={[1.2]} />
        <meshStandardMaterial color="#24471f" roughness={0.8} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Planter
// ---------------------------------------------------------------------------
export function Planter({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? LIGHT.mass * 2 : 0,
    args: [1, 1.4, 1],
    position: [position[0], position[1] + 0.7, position[2]],
    linearDamping: LIGHT.ld,
    angularDamping: LIGHT.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      <mesh position={[0, -0.3, 0]} castShadow={shadows}>
        <boxGeometry args={[1, 0.8, 1]} />
        <meshStandardMaterial color="#888888" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow={shadows}>
        <dodecahedronGeometry args={[0.6]} />
        <meshStandardMaterial color="#2d5a27" roughness={0.8} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Fountain — large concrete structure, very heavy, barely movable
// ---------------------------------------------------------------------------
export function Fountain({ position }: { position: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? 3000 : 0,
    args: [6, 2.4, 6],
    position: [position[0], position[1] + 1.2, position[2]],
    linearDamping: 0.8,
    angularDamping: 0.99,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      {/* Base */}
      <mesh position={[0, -1, 0]} castShadow={shadows}>
        <cylinderGeometry args={[3, 3, 0.4, 16]} />
        <meshStandardMaterial color="#cccccc" roughness={0.8} />
      </mesh>
      {/* Water */}
      <mesh position={[0, -0.9, 0]}>
        <cylinderGeometry args={[2.8, 2.8, 0.41, 16]} />
        <meshStandardMaterial color="#44aaff" transparent opacity={0.8} roughness={0.1} />
      </mesh>
      {/* Center Pillar */}
      <mesh position={[0, -0.2, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.5, 0.8, 2, 8]} />
        <meshStandardMaterial color="#cccccc" roughness={0.8} />
      </mesh>
      {/* Top Bowl */}
      <mesh position={[0, 0.8, 0]} castShadow={shadows}>
        <cylinderGeometry args={[1.5, 0.5, 0.3, 16]} />
        <meshStandardMaterial color="#cccccc" roughness={0.8} />
      </mesh>
      {/* Top Water */}
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[1.4, 1.4, 0.31, 16]} />
        <meshStandardMaterial color="#44aaff" transparent opacity={0.8} roughness={0.1} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Mailbox
// ---------------------------------------------------------------------------
export function Mailbox({ position, rotation }: { position: [number, number, number], rotation: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const destructibles = useGameStore(s => s.settings.destructibles);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? LIGHT.mass : 0,
    args: [0.6, 1.5, 0.6],
    position: [position[0], position[1] + 0.75, position[2]],
    rotation,
    linearDamping: LIGHT.ld,
    angularDamping: LIGHT.ad,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      <mesh position={[0, -0.15, 0]} castShadow={shadows}>
        <boxGeometry args={[0.6, 1.2, 0.6]} />
        <meshStandardMaterial color="#1a4b8c" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 2]} castShadow={shadows}>
        <cylinderGeometry args={[0.3, 0.3, 0.6, 16, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#1a4b8c" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.05, 0.31]}>
        <planeGeometry args={[0.4, 0.1]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

