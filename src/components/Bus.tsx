import { useMemo, useRef, forwardRef, useImperativeHandle } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BusProps {
  position: THREE.Vector3;
  rotation: number;
  color: THREE.Color;
  doorsOpen?: boolean;
  headlightsOn?: boolean;
}

const BUS_LENGTH = 12;
const BUS_WIDTH = 2.5;
const BUS_HEIGHT = 3.2;
const WINDOW_OFFSET = 0.05;
const WHEEL_OFFSET = 0.45;

const busColors = ['#1a5f7a', '#2d6a4f', '#7b2d26', '#1e3a5f', '#4a4a4a', '#8b4513', '#2f4f4f', '#800020'];

export function Bus({ position, rotation, color, doorsOpen = false, headlightsOn = false }: BusProps) {
  const bodyColor = useMemo(() => color, [color]);
  const windowColor = useMemo(() => new THREE.Color('#88ccff'), []);
  
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const leftDoorProgress = useRef(0);
  const rightDoorProgress = useRef(0);
  
  useFrame((_, delta) => {
    if (!delta) return;
    const targetProgress = doorsOpen ? 1 : 0;
    leftDoorProgress.current += (targetProgress - leftDoorProgress.current) * Math.min(delta * 5, 1);
    rightDoorProgress.current = leftDoorProgress.current;
    
    if (leftDoorRef.current) {
      leftDoorRef.current.position.x = -leftDoorProgress.current * 0.8;
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.position.x = rightDoorProgress.current * 0.8;
    }
  });

  const interiorElements = useMemo(() => {
    const elements: { pos: [number, number, number]; type: 'seat' | 'pole' }[] = [];
    const rowSpacing = 2;
    const seatY = 0.4;
    const poleY = 1.4;

    for (let i = 0; i < 4; i++) {
      const xPos = -4 + i * rowSpacing;
      elements.push({ pos: [xPos, seatY, -0.9], type: 'seat' });
      elements.push({ pos: [xPos, seatY, 0.9], type: 'seat' });
      elements.push({ pos: [xPos + 0.8, poleY, -0.8], type: 'pole' });
      elements.push({ pos: [xPos + 0.8, poleY, 0.8], type: 'pole' });
    }
    return elements;
  }, []);

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, BUS_HEIGHT / 2 + 0.1, 0]} castShadow>
        <boxGeometry args={[BUS_LENGTH, BUS_HEIGHT, BUS_WIDTH]} />
        <meshStandardMaterial color={bodyColor} metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Windows - left side */}
      <mesh position={[0, BUS_HEIGHT / 2 + 0.1, BUS_WIDTH / 2 + WINDOW_OFFSET]} castShadow>
        <boxGeometry args={[BUS_LENGTH - 1, 1.2, 0.05]} />
        <meshStandardMaterial color={windowColor} transparent opacity={0.5} roughness={0.1} metalness={0.8} />
      </mesh>
      {/* Windows - right side */}
      <mesh position={[0, BUS_HEIGHT / 2 + 0.1, -BUS_WIDTH / 2 - WINDOW_OFFSET]} castShadow>
        <boxGeometry args={[BUS_LENGTH - 1, 1.2, 0.05]} />
        <meshStandardMaterial color={windowColor} transparent opacity={0.5} roughness={0.1} metalness={0.8} />
      </mesh>

      <mesh position={[BUS_LENGTH / 2 + WINDOW_OFFSET, BUS_HEIGHT / 2 + 0.1, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[BUS_WIDTH - 0.4, 1.2, 0.05]} />
        <meshStandardMaterial color={windowColor} transparent opacity={0.5} roughness={0.1} metalness={0.8} />
      </mesh>
      <mesh position={[-BUS_LENGTH / 2 - WINDOW_OFFSET, BUS_HEIGHT / 2 + 0.1, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[BUS_WIDTH - 0.4, 1.2, 0.05]} />
        <meshStandardMaterial color={windowColor} transparent opacity={0.5} roughness={0.1} metalness={0.8} />
      </mesh>

      {/* Engine hood */}
      <mesh position={[BUS_LENGTH / 2 - 1, 0.4, 0]} castShadow>
        <boxGeometry args={[2, 0.8, BUS_WIDTH - 0.2]} />
        <meshStandardMaterial color="#333333" roughness={0.9} />
      </mesh>

      {/* Headlights - front */}
      <group position={[BUS_LENGTH / 2 + 0.05, 0.5, 0]}>
        <mesh position={[0, 0, 0.6]} castShadow>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color="#ffffcc" emissive="#ffffcc" emissiveIntensity={headlightsOn ? 2 : 0.8} />
        </mesh>
        <mesh position={[0, 0, -0.6]} castShadow>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color="#ffffcc" emissive="#ffffcc" emissiveIntensity={headlightsOn ? 2 : 0.8} />
        </mesh>
      </group>

      {/* Tail lights - rear */}
      <mesh position={[-BUS_LENGTH / 2 - 0.05, 0.5, 0.6]} castShadow>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#ff3333" emissive="#ff3333" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[-BUS_LENGTH / 2 - 0.05, 0.5, -0.6]} castShadow>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#ff3333" emissive="#ff3333" emissiveIntensity={0.6} />
      </mesh>

      {[-BUS_WIDTH / 2 + 0.3, BUS_WIDTH / 2 - 0.3].map((z, i) => (
        <mesh key={`wheel-${i}`} position={[-3, WHEEL_OFFSET, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.4, 0.4, 0.3, 16]} />
          <meshStandardMaterial color="#222222" roughness={0.9} />
        </mesh>
      ))}
      {[-BUS_WIDTH / 2 + 0.3, BUS_WIDTH / 2 - 0.3].map((z, i) => (
        <mesh key={`wheel2-${i}`} position={[3, WHEEL_OFFSET, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.4, 0.4, 0.3, 16]} />
          <meshStandardMaterial color="#222222" roughness={0.9} />
        </mesh>
      ))}
      {[-BUS_WIDTH / 2 + 0.3, BUS_WIDTH / 2 - 0.3].map((z, i) => (
        <mesh key={`wheel3-${i}`} position={[0, WHEEL_OFFSET, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.4, 0.4, 0.3, 16]} />
          <meshStandardMaterial color="#222222" roughness={0.9} />
        </mesh>
      ))}

      {/* Roof AC unit */}
      <mesh position={[BUS_LENGTH / 2 - 0.5, BUS_HEIGHT + 0.1, 0]} castShadow>
        <boxGeometry args={[1, 0.2, BUS_WIDTH]} />
        <meshStandardMaterial color="#222222" />
      </mesh>

      {/* Sliding doors - left side */}
      <group ref={leftDoorRef} position={[-1, BUS_HEIGHT / 2 - 0.2, BUS_WIDTH / 2 + 0.08]}>
        <mesh castShadow>
          <boxGeometry args={[1.2, 2, 0.05]} />
          <meshStandardMaterial color={bodyColor} metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.8, 1.8, 0.02]} />
          <meshStandardMaterial color="#888888" metalness={0.5} roughness={0.5} />
        </mesh>
      </group>

      {/* Sliding doors - right side */}
      <group ref={rightDoorRef} position={[-1, BUS_HEIGHT / 2 - 0.2, -BUS_WIDTH / 2 - 0.08]}>
        <mesh castShadow>
          <boxGeometry args={[1.2, 2, 0.05]} />
          <meshStandardMaterial color={bodyColor} metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[0.8, 1.8, 0.02]} />
          <meshStandardMaterial color="#888888" metalness={0.5} roughness={0.5} />
        </mesh>
      </group>

      {/* Interior dome light */}
      <pointLight position={[0, 2.5, 0]} color="#ffffdd" intensity={doorsOpen ? 5 : 0} distance={4} decay={2} />

      {interiorElements.map((el, i) => (
        el.type === 'seat' ? (
          <mesh key={`seat-${i}`} position={el.pos} castShadow>
            <boxGeometry args={[1.2, 0.5, 0.6]} />
            <meshStandardMaterial color="#8b4513" roughness={0.8} />
          </mesh>
        ) : (
          <mesh key={`pole-${i}`} position={el.pos} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 1.5, 8]} />
            <meshStandardMaterial color="#888888" metalness={0.8} roughness={0.3} />
          </mesh>
        )
      ))}
    </group>
  );
}

export function generateBusColor(): THREE.Color {
  const idx = Math.floor(Math.random() * busColors.length);
  return new THREE.Color(busColors[idx]);
}