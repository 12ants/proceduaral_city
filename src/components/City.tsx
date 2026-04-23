import { useBox } from '@react-three/cannon';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';

import { useGameStore } from '../store';
import { generateStreetText, generateBusinessText, shouldBeNeon, getNeonColor, generateNeonText } from '../utils/signText';

import { Chunk } from './Chunk';
import { Bench, TrashCan, Bollard, FireHydrant, BusStop, Billboard, Tree, Mailbox, Planter, Fountain, SewerGrate, ParkFountain, TrafficSign } from './Props';

function House({ position, size, color, style }: { position: [number, number, number], size: [number, number, number], color: string, style: number }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const [ref] = useBox(() => ({
    type: 'Static',
    position: [position[0], position[1] + size[1] / 2, position[2]],
    args: size,
  }), useRef<THREE.Group>(null));

  const doorColor = useMemo(() => {
    const colors = ['#2c1810', '#4a3728', '#1a1a1a', '#3d2817', '#5c4033', '#3d2b1f', '#4d3825'];
    return colors[Math.floor(Math.random() * colors.length)];
  }, []);

  const windowColor = useMemo(() => {
    const colors = ['#87ceeb', '#6bb3d9', '#5a9cc4', '#4a8ab3', '#3d7a9e', '#2d6a8e', '#a8d8ea', '#b8e0f0'];
    return colors[Math.floor(Math.random() * colors.length)];
  }, []);

  const roofColors = ['#333333', '#444444', '#555555', '#222222', '#1a1a1a', '#3d2817', '#5c4033', '#2c1810', '#8b0000', '#6b8e23'];
  const roofColor = roofColors[Math.floor(Math.random() * roofColors.length)];
   
  const hasChimney = Math.random() > 0.7;
  const hasPorchLight = Math.random() > 0.5;
  const hasFlowerBox = Math.random() > 0.6;
  const hasDriveway = Math.random() > 0.5;
  const hasBayWindow = Math.random() > 0.7;
  const hasBalcony = Math.random() > 0.8;
  const hasDormer = Math.random() > 0.8;
  const hasShutters = Math.random() > 0.6;
  const shutterColor = useMemo(() => {
    const colors = ['#8b0000', '#006400', '#00008b', '#8b4513', '#2f4f4f'];
    return colors[Math.floor(Math.random() * colors.length)];
  }, []);

  return (
    <group ref={ref}>
      <mesh castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      {/* Front door */}
       <mesh position={[size[0] / 2 + 0.01, -size[1] / 2 + 1.2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow={shadows}>
         <planeGeometry args={[1, 2.2]} />
         <meshStandardMaterial color={doorColor} roughness={0.7} />
       </mesh>
       {/* Back door */}
       <mesh position={[-size[0] / 2 - 0.01, -size[1] / 2 + 1.2, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow={shadows}>
         <planeGeometry args={[1, 2.2]} />
         <meshStandardMaterial color={doorColor} roughness={0.7} />
       </mesh>
       {/* Right door */}
       <mesh position={[0, -size[1] / 2 + 1.2, size[2] / 2 + 0.01]} castShadow={shadows}>
         <planeGeometry args={[1, 2.2]} />
         <meshStandardMaterial color={doorColor} roughness={0.7} />
       </mesh>
       {/* Left door */}
       <mesh position={[0, -size[1] / 2 + 1.2, -size[2] / 2 - 0.01]} rotation={[0, Math.PI, 0]} castShadow={shadows}>
         <planeGeometry args={[1, 2.2]} />
         <meshStandardMaterial color={doorColor} roughness={0.7} />
       </mesh>
       
       {/* Shutters */}
       {hasShutters && (
         <>
           {/* Left shutters */}
           <mesh position={[size[0] / 2 + 0.1, -size[1] / 2 + 1.2, size[2] / 2 + 0.1]} rotation={[0, Math.PI / 2, 0]} castShadow={shadows}>
             <boxGeometry args={[0.05, 1.8, 0.3]} />
             <meshStandardMaterial color={shutterColor} roughness={0.7} />
           </mesh>
           <mesh position={[size[0] / 2 + 0.1, -size[1] / 2 + 1.2, -size[2] / 2 - 0.1]} rotation={[0, Math.PI / 2, 0]} castShadow={shadows}>
             <boxGeometry args={[0.05, 1.8, 0.3]} />
             <meshStandardMaterial color={shutterColor} roughness={0.7} />
           </mesh>
           {/* Right shutters */}
           <mesh position={[-size[0] / 2 - 0.1, -size[1] / 2 + 1.2, size[2] / 2 + 0.1]} rotation={[0, -Math.PI / 2, 0]} castShadow={shadows}>
             <boxGeometry args={[0.05, 1.8, 0.3]} />
             <meshStandardMaterial color={shutterColor} roughness={0.7} />
           </mesh>
           <mesh position={[-size[0] / 2 - 0.1, -size[1] / 2 + 1.2, -size[2] / 2 - 0.1]} rotation={[0, -Math.PI / 2, 0]} castShadow={shadows}>
             <boxGeometry args={[0.05, 1.8, 0.3]} />
             <meshStandardMaterial color={shutterColor} roughness={0.7} />
           </mesh>
         </>
       )}
       
       {/* Bay window */}
       {hasBayWindow && (
         <group position={[size[0] / 2 + 0.01, -size[1] / 2 + 2.0, 0]}>
           <mesh castShadow={shadows}>
             <boxGeometry args={[1.2, 1.5, 0.3]} />
             <meshStandardMaterial color={windowColor} roughness={0.3} transparent opacity={0.8} />
           </mesh>
           <mesh position={[0, 0, 0.15]} castShadow={shadows}>
             <boxGeometry args={[0.3, 1.5, 0.3]} />
             <meshStandardMaterial color={windowColor} roughness={0.3} transparent opacity={0.8} />
           </mesh>
           <mesh position={[0, 0, -0.15]} castShadow={shadows}>
             <boxGeometry args={[0.3, 1.5, 0.3]} />
             <meshStandardMaterial color={windowColor} roughness={0.3} transparent opacity={0.8} />
           </mesh>
         </group>
       )}
       
       {/* Balcony */}
       {hasBalcony && (
         <group position={[0, -size[1] / 2 + 2.5, size[2] / 2 + 0.1]}>
           <mesh castShadow={shadows}>
             <boxGeometry args={[size[0] * 0.8, 0.1, 1.2]} />
             <meshStandardMaterial color="#8b4513" roughness={0.9} />
           </mesh>
           <mesh position={[0, 0.05, 0]} castShadow={shadows}>
             <cylinderGeometry args={[0.05, 0.5, 0.05, 8]} />
             <meshStandardMaterial color="#8b4513" roughness={0.9} />
           </mesh>
           <mesh position={[0, 0.05, 0.5]} castShadow={shadows}>
             <cylinderGeometry args={[0.05, 0.5, 0.05, 8]} />
             <meshStandardMaterial color="#8b4513" roughness={0.9} />
           </mesh>
           <mesh position={[0, 0.05, -0.5]} castShadow={shadows}>
             <cylinderGeometry args={[0.05, 0.5, 0.05, 8]} />
             <meshStandardMaterial color="#8b4513" roughness={0.9} />
           </mesh>
         </group>
       )}
       
       {/* Dormer */}
       {hasDormer && (
         <group position={[0, size[1] / 2 + 0.5, size[2] / 3]}>
           <mesh castShadow={shadows}>
             <boxGeometry args={[1.5, 1, 1]} />
             <meshStandardMaterial color={windowColor} roughness={0.3} transparent opacity={0.9} />
           </mesh>
           <mesh position={[0, 0.5, 0]}>
             <boxGeometry args={[1.5, 0.5, 1]} />
             <meshStandardMaterial color={roofColor} roughness={0.8} />
           </mesh>
         </group>
       )}
      {/* Roof vent */}
      <mesh position={[0, -size[1] / 2 + 2.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size[0] * 0.6, size[2] * 0.6]} />
        <meshStandardMaterial color={windowColor} transparent opacity={0.5} roughness={0.1} />
      </mesh>
      
      {/* Chimney */}
      {hasChimney && (
        <mesh position={[size[0] / 3, size[1] / 2 + 1.5, size[2] / 4]} castShadow={shadows}>
          <boxGeometry args={[0.8, 3, 0.8]} />
          <meshStandardMaterial color="#553322" roughness={0.9} />
        </mesh>
      )}
      
      {/* Flower box under front window */}
      {hasFlowerBox && (
        <mesh position={[size[0] / 2 + 0.1, -size[1] / 2 + 0.8, size[2] / 2]} castShadow={shadows}>
          <boxGeometry args={[0.3, 0.3, 0.8]} />
          <meshStandardMaterial color="#3d2817" roughness={0.9} />
        </mesh>
      )}
      
      {/* Porch light */}
      {hasPorchLight && (
        <group position={[size[0] / 2 + 0.1, -size[1] / 2 + 2.5, size[2] / 2]}>
          <mesh castShadow={shadows}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color="#ffffcc" emissive="#ffff66" emissiveIntensity={0.5} />
          </mesh>
        </group>
      )}
      
      {/* driveway */}
      {hasDriveway && (
        <mesh position={[0, -size[1] / 2 + 0.02, size[2] / 2 + 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={shadows}>
          <planeGeometry args={[3, 4]} />
          <meshStandardMaterial color="#444444" roughness={0.95} />
        </mesh>
      )}
      {style === 0 && (
        <mesh castShadow={shadows} receiveShadow={shadows} position={[0, size[1] / 2 + size[0] / 4, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[size[0] * 0.8, size[0] / 2, 4]} />
          <meshStandardMaterial color={roofColor} roughness={0.8} />
        </mesh>
      )}
       {style === 1 && (
         <mesh castShadow={shadows} receiveShadow={shadows} position={[0, size[1] / 2 + size[0] / 4, 0]} rotation={[0, 0, 0]}>
           <boxGeometry args={[size[0] * 0.5, size[0] / 2, size[0] * 0.5]} />
           <meshStandardMaterial color={roofColor} roughness={0.8} />
         </mesh>
       )}
      {style === 2 && (
        <group position={[0, size[1] / 2 + 0.5, 0]}>
            <mesh castShadow={shadows} receiveShadow={shadows}>
                <boxGeometry args={[size[0] * 0.9, 1, size[2] * 0.9]} />
                <meshStandardMaterial color={roofColor} roughness={0.8} />
            </mesh>
            <mesh castShadow={shadows} receiveShadow={shadows} position={[0, 1, 0]}>
                <boxGeometry args={[size[0] * 0.5, 1, size[2] * 0.5]} />
                <meshStandardMaterial color={roofColor} roughness={0.8} />
            </mesh>
        </group>
      )}
      {style === 3 && (
        <mesh castShadow={shadows} receiveShadow={shadows} position={[0, size[1] / 2 + 0.25, 0]}>
          <boxGeometry args={[size[0], 0.5, size[2]]} />
          <meshStandardMaterial color={roofColor} roughness={0.8} />
        </mesh>
      )}
      {style === 4 && (
        <group position={[0, size[1] / 2, 0]}>
          <mesh castShadow={shadows} receiveShadow={shadows} position={[0, 1, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 2]} />
            <meshStandardMaterial color="#888" metalness={0.8} />
          </mesh>
          <mesh castShadow={shadows} receiveShadow={shadows} position={[0, 2, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.1]} />
            <meshStandardMaterial color="#f00" emissive="#f00" emissiveIntensity={0.5} />
          </mesh>
        </group>
      )}
      
      {/* Modern glass building - tall with glass facade */}
      {style === 6 && (
        <group>
          {/* Main building */}
          <mesh castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[size[0], size[1], size[2]]} />
            <meshStandardMaterial color="#2a3a4a" metalness={0.4} roughness={0.3} />
          </mesh>
          {/* Glass windows */}
          <mesh position={[size[0] / 2 + 0.01, 0, 0]} castShadow={shadows}>
            <planeGeometry args={[size[1] * 0.8, size[1] * 0.8]} />
            <meshStandardMaterial color="#88aacc" transparent opacity={0.6} metalness={0.8} roughness={0.1} />
          </mesh>
          <mesh position={[-size[0] / 2 - 0.01, 0, 0]} rotation={[0, Math.PI, 0]} castShadow={shadows}>
            <planeGeometry args={[size[1] * 0.8, size[1] * 0.8]} />
            <meshStandardMaterial color="#88aacc" transparent opacity={0.6} metalness={0.8} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0, size[2] / 2 + 0.01]} rotation={[0, Math.PI / 2, 0]} castShadow={shadows}>
            <planeGeometry args={[size[0] * 0.8, size[1] * 0.8]} />
            <meshStandardMaterial color="#88aacc" transparent opacity={0.6} metalness={0.8} roughness={0.1} />
          </mesh>
          {/* Rooftop detail */}
          <mesh position={[0, size[1] / 2 + 0.3, 0]} castShadow={shadows}>
            <boxGeometry args={[size[0] * 0.3, 0.6, size[2] * 0.3]} />
            <meshStandardMaterial color="#444444" roughness={0.7} />
          </mesh>
        </group>
      )}
      
      {/* Art Deco building - stepped top */}
      {style === 7 && (
        <group>
          <mesh castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[size[0], size[1], size[2]]} />
            <meshStandardMaterial color="#c9b896" roughness={0.85} />
          </mesh>
          {/* Stepped top */}
          <mesh position={[0, size[1] / 2 + 1.5, 0]} castShadow={shadows}>
            <boxGeometry args={[size[0] * 0.7, 3, size[2] * 0.7]} />
            <meshStandardMaterial color="#b8a886" roughness={0.85} />
          </mesh>
          <mesh position={[0, size[1] / 2 + 3, 0]} castShadow={shadows}>
            <boxGeometry args={[size[0] * 0.4, 3, size[2] * 0.4]} />
            <meshStandardMaterial color="#a89876" roughness={0.85} />
          </mesh>
          {/* Crown detail */}
          <mesh position={[0, size[1] / 2 + 4.5, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 1, 8]} />
            <meshStandardMaterial color="#888888" metalness={0.6} />
          </mesh>
        </group>
      )}
      
      {/* Interior detail for style 5-7 - transparent front to see inside */}
      {(style >= 5 && style <= 7) && (
        <>
          {/* Floor */}
          <mesh position={[0, -size[1] / 2 + 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={shadows}>
            <planeGeometry args={[size[0] - 0.2, size[2] - 0.2]} />
            <meshStandardMaterial color="#5c4033" roughness={0.9} />
          </mesh>
          
          {/* Interior walls */}
          <mesh position={[size[0] / 2 - 0.1, 0, 0]} castShadow={shadows}>
            <planeGeometry args={[size[2] - 0.2, size[1]]} />
            <meshStandardMaterial color="#d4c4b4" roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-size[0] / 2 + 0.1, 0, 0]} castShadow={shadows}>
            <planeGeometry args={[size[2] - 0.2, size[1]]} />
            <meshStandardMaterial color="#d4c4b4" roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, -size[2] / 2 + 0.1]} castShadow={shadows}>
            <planeGeometry args={[size[0] - 0.2, size[1]]} />
            <meshStandardMaterial color="#d4c4b4" roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          
          {/* Interior furniture - couch */}
          <mesh position={[size[0] / 4, -size[1] / 2 + 0.75, -size[2] / 4]} castShadow={shadows}>
            <boxGeometry args={[3, 1.5, 1.2]} />
            <meshStandardMaterial color="#6b4423" roughness={0.85} />
          </mesh>
          
          {/* Coffee table */}
          <mesh position={[size[0] / 4, -size[1] / 2 + 0.4, size[2] / 4]} castShadow={shadows}>
            <boxGeometry args={[2, 0.3, 1.2]} />
            <meshStandardMaterial color="#3d2817" roughness={0.8} />
          </mesh>
          
          {/* TV stand */}
          <mesh position={[-size[0] / 4, -size[1] / 2 + 0.8, -size[2] / 3]} castShadow={shadows}>
            <boxGeometry args={[2.5, 1.6, 0.5]} />
            <meshStandardMaterial color="#222222" roughness={0.9} />
          </mesh>
          
          {/* TV screen */}
          <mesh position={[-size[0] / 4, -size[1] / 2 + 1.8, -size[2] / 3 + 0.26]} castShadow={shadows}>
            <planeGeometry args={[2, 1.2]} />
            <meshStandardMaterial color="#111111" emissive="#111122" emissiveIntensity={0.3} />
          </mesh>
          
          {/* Dining table */}
          <mesh position={[size[0] / 4, -size[1] / 2 + 0.9, 0]} castShadow={shadows}>
            <cylinderGeometry args={[1.2, 1.2, 0.1, 16]} />
            <meshStandardMaterial color="#5c4033" roughness={0.8} />
          </mesh>
          
          {/* Chairs around table */}
          {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle, i) => (
            <mesh key={i} position={[
              size[0] / 4 + Math.sin(angle) * 1.8,
              -size[1] / 2 + 0.5,
              Math.cos(angle) * 1.8
            ]} rotation={[0, angle, 0]} castShadow={shadows}>
              <boxGeometry args={[0.5, 1, 0.5]} />
              <meshStandardMaterial color="#4a3020" roughness={0.85} />
            </mesh>
          ))}
          
          {/* Kitchen counter */}
          <mesh position={[-size[0] / 3, -size[1] / 2 + 1.5, size[2] / 3]} castShadow={shadows}>
            <boxGeometry args={[3, 3, 1]} />
            <meshStandardMaterial color="#888888" roughness={0.7} />
          </mesh>
          
          {/* Counter back splash */}
          <mesh position={[-size[0] / 3, -size[1] / 2 + 3, size[2] / 3 + 0.51]} castShadow={shadows}>
            <planeGeometry args={[3, 1.5]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          
          {/* Fridge */}
          <mesh position={[-size[0] / 3 + 1, -size[1] / 2 + 1.5, size[2] / 3 + 0.6]} castShadow={shadows}>
            <boxGeometry args={[1, 3, 0.8]} />
            <meshStandardMaterial color="#cccccc" metalness={0.6} roughness={0.4} />
          </mesh>
          
          {/* Lamp */}
          <mesh position={[size[0] / 4, -size[1] / 2 + 0.1, -size[2] / 4]}>
            <sphereGeometry args={[0.2, 8, 8]} />
            <meshStandardMaterial color="#ffffcc" emissive="#ffff66" emissiveIntensity={0.6} />
          </mesh>
        </>
      )}
    </group>
  );
}

function StreetLight({ position, rotation }: { position: [number, number, number], rotation: [number, number, number] }) {
  const destructibles = useGameStore(s => s.settings.destructibles);
  const shadows = useGameStore(s => s.settings.shadows);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? 300 : 0,
    position: [position[0], position[1] + 4, position[2]],
    rotation,
    args: [0.5, 8, 0.5],
    linearDamping: 0.5,
    angularDamping: 0.95,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  return (
    <group ref={ref}>
      <mesh position={[0, 0, 0]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[0.15, 0.2, 8, 5]} />
        <meshStandardMaterial color="#222" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.5, 1.2]} rotation={[Math.PI / 2, 0, 0]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[0.1, 0.1, 3, 5]} />
        <meshStandardMaterial color="#222" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.3, 2.5]}>
        <boxGeometry args={[0.4, 0.2, 0.6]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 3.1, 2.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 0.5]} />
        <meshStandardMaterial color="#ffcc77" emissive="#ffcc77" emissiveIntensity={3} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3, 2.5]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.1, 4]} />
        <meshBasicMaterial color="#ffcc77" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

function StreetSign({ position, rotation, seed = 0 }: { position: [number, number, number], rotation: [number, number, number], seed?: number }) {
  const destructibles = useGameStore(s => s.settings.destructibles);
  const shadows = useGameStore(s => s.settings.shadows);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? 150 : 0,
    position: [position[0], position[1] + 2, position[2]],
    rotation,
    args: [0.4, 4, 0.4],
    linearDamping: 0.5,
    angularDamping: 0.95,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  const signText = useMemo(() => generateStreetText(seed), [seed]);
  const isNeon = useMemo(() => shouldBeNeon(seed + 1), [seed]);
  const neonColor = useMemo(() => getNeonColor(seed + 2), [seed]);

  return (
    <group ref={ref}>
      {/* Sign post */}
      <mesh position={[0, 0, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.05, 0.05, 4, 4]} />
        <meshStandardMaterial color="#444" />
      </mesh>
      {/* Sign backboard - slightly thicker to avoid z-fighting */}
      <mesh position={[0, 1.0, 0.02]} castShadow={shadows}>
        <boxGeometry args={[1.2, 0.4, 0.1]} />
        <meshStandardMaterial color={isNeon ? '#0a0a0a' : '#2d6a4f'} />
      </mesh>
      {/* Sign text - positioned above the backboard to avoid z-fighting */}
      <Text
        position={[0, 1.0, 0.08]}
        fontSize={0.22}
        color={isNeon ? neonColor : '#ffffff'}
        anchorX="center"
        anchorY="middle"
        align="center"
      >
        {signText}
      </Text>
      {/* Neon glow effect - positioned behind the text */}
      {isNeon && (
        <mesh position={[0, 1.0, 0.06]}>
          <planeGeometry args={[1.2, 0.4]} />
          <meshBasicMaterial color={neonColor} transparent opacity={0.2} />
        </mesh>
      )}
      {/* Sign border for better definition */}
      <mesh position={[0, 1.0, 0.03]} castShadow={shadows}>
        <boxGeometry args={[1.22, 0.42, 0.08]} />
        <meshStandardMaterial color={isNeon ? neonColor : '#1a1a1a'} transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

function TrafficLight({ position, rotation, offset = 0 }: { position: [number, number, number], rotation: [number, number, number], offset?: number }) {
  const destructibles = useGameStore(s => s.settings.destructibles);
  const shadows = useGameStore(s => s.settings.shadows);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? 300 : 0,
    position: [position[0], position[1] + 3, position[2]],
    rotation,
    args: [0.5, 6, 0.5],
    linearDamping: 0.5,
    angularDamping: 0.95,
    allowSleep: true,
  }), useRef<THREE.Group>(null));

  const redRef = useRef<THREE.MeshStandardMaterial>(null);
  const yellowRef = useRef<THREE.MeshStandardMaterial>(null);
  const greenRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const cycle = (t + offset) % 10;
    
    let state = 0;
    if (cycle < 4) state = 0; // Green
    else if (cycle < 5) state = 1; // Yellow
    else state = 2; // Red

    if (redRef.current) {
      redRef.current.emissiveIntensity = state === 2 ? 2 : 0;
      redRef.current.color.setHex(state === 2 ? 0xff0000 : 0x330000);
    }
    if (yellowRef.current) {
      yellowRef.current.emissiveIntensity = state === 1 ? 2 : 0;
      yellowRef.current.color.setHex(state === 1 ? 0xffff00 : 0x333300);
    }
    if (greenRef.current) {
      greenRef.current.emissiveIntensity = state === 0 ? 2 : 0;
      greenRef.current.color.setHex(state === 0 ? 0x00ff00 : 0x003300);
    }
  });

  return (
    <group ref={ref}>
      <mesh position={[0, -0.5, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.15, 0.15, 5, 8]} />
        <meshStandardMaterial color="#333" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2, 0]} castShadow={shadows}>
        <boxGeometry args={[0.6, 1.8, 0.6]} />
        <meshStandardMaterial color="#111" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.6, 0.31]}>
        <circleGeometry args={[0.2, 16]} />
        <meshStandardMaterial ref={redRef} color="#ff0000" emissive="#ff0000" toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.0, 0.31]}>
        <circleGeometry args={[0.2, 16]} />
        <meshStandardMaterial ref={yellowRef} color="#ffff00" emissive="#ffff00" toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.4, 0.31]}>
        <circleGeometry args={[0.2, 16]} />
        <meshStandardMaterial ref={greenRef} color="#00ff00" emissive="#00ff00" toneMapped={false} />
      </mesh>
    </group>
  );
}

function ParkedCar({ position, rotation, color }: { position: [number, number, number], rotation: [number, number, number], color: string }) {
  const destructibles = useGameStore(s => s.settings.destructibles);
  const shadows = useGameStore(s => s.settings.shadows);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? 1000 : 0,
    position: [position[0], 0.75, position[2]],
    rotation,
    args: [2, 1.5, 4],
    allowSleep: true,
  }), useRef<THREE.Mesh>(null));

  return (
    <mesh ref={ref} castShadow={shadows} receiveShadow={shadows}>
      <boxGeometry args={[2, 1.5, 4]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.4} />
    </mesh>
  );
}

function Ramp({ position, rotation, args = [6, 0.5, 8] }: { position: [number, number, number], rotation: [number, number, number], args?: [number, number, number] }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const [ref] = useBox(() => ({
    type: 'Static',
    position,
    rotation,
    args,
  }), useRef<THREE.Mesh>(null));

  return (
    <mesh ref={ref} castShadow={shadows} receiveShadow={shadows}>
      <boxGeometry args={args} />
      <meshStandardMaterial color="#ffb703" roughness={0.8} />
    </mesh>
  );
}

function Crate({ position }: { position: [number, number, number] }) {
  const destructibles = useGameStore(s => s.settings.destructibles);
  const shadows = useGameStore(s => s.settings.shadows);
  const [ref] = useBox(() => ({
    type: destructibles ? 'Dynamic' : 'Static',
    mass: destructibles ? 80 : 0,
    position,
    args: [1.5, 1.5, 1.5],
    linearDamping: 0.3,
    angularDamping: 0.7,
  }), useRef<THREE.Mesh>(null));

  return (
    <mesh ref={ref} castShadow={shadows} receiveShadow={shadows}>
      <boxGeometry args={[1.5, 1.5, 1.5]} />
      <meshStandardMaterial color="#d4a373" roughness={0.9} />
    </mesh>
  );
}

function CityBlock({ position, size }: { position: [number, number, number], size: number }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const elevation = position[1];
  const [blockRef] = useBox(() => ({
    type: 'Static',
    position: [position[0], elevation / 2 + 0.25, position[2]],
    args: [size, elevation + 0.5, size]
  }), useRef<THREE.Mesh>(null));

  const { houses, streetLights, signs, parkedCars, props, trafficLights, footpaths, sidewalkColor, grassColor } = useMemo(() => {
    const h = [];
    const sl = [];
    const sg = [];
    const tl = [];
    const pc = [];
    const pr = [];
    const fp = [];
    const colors = ['#f4a261', '#e76f51', '#2a9d8f', '#e9c46a', '#ffffff', '#a8dadc', '#457b9d', '#1d3557', '#8d99ae', '#d62828', '#003049', '#fcbf49', '#e07a5f', '#81b29a'];
    const carColors = ['#e63946', '#1d3557', '#457b9d', '#f1faee', '#2a9d8f', '#e9c46a', '#ff6b6b', '#4ecdc4', '#95e1d3', '#f38181'];
    const sidewalkColors = ['#888888', '#999999', '#aaaaaa', '#7a7a7a', '#b0b0b0', '#858585'];
    const grassColors = ['#4a5d23', '#3d4f1f', '#556b2f', '#3a4a1a', '#4f5d2b', '#2d3a15'];
    
    const offset = size / 4;
    const positions = [
      [position[0] - offset, position[2] - offset],
      [position[0] + offset, position[2] - offset],
      [position[0] - offset, position[2] + offset],
      [position[0] + offset, position[2] + offset],
    ];

    positions.forEach(pos => {
      if (Math.random() > 0.1) {
        const w = Math.random() * 10 + 15;
        const d = Math.random() * 10 + 15;
        const height = Math.random() * 30 + 15;
        const color = colors[Math.floor(Math.random() * colors.length)];
        const style = Math.floor(Math.random() * 9); // 0-8 building styles
        h.push({ pos: [pos[0], elevation + 0.5, pos[1]] as [number, number, number], size: [w, height, d] as [number, number, number], color, style });
        
        // Add a footpath connecting the house to the street
        const dx = pos[0] - position[0];
        const dz = pos[1] - position[2];
        
        // Randomly choose X or Z direction for the path
        if (Math.random() > 0.5) {
          // Path to X street
          const pathLength = (size / 2 - 1) - Math.abs(dx);
          const pathX = position[0] + Math.sign(dx) * (Math.abs(dx) + pathLength / 2);
          fp.push({ pos: [pathX, elevation + 0.5, pos[1]] as [number, number, number], size: [pathLength, 3] as [number, number] });
        } else {
          // Path to Z street
          const pathLength = (size / 2 - 1) - Math.abs(dz);
          const pathZ = position[2] + Math.sign(dz) * (Math.abs(dz) + pathLength / 2);
          fp.push({ pos: [pos[0], elevation + 0.5, pathZ] as [number, number, number], size: [3, pathLength] as [number, number] });
        }
      }
    });

    const edgeOffset = size / 2 - 1.5;
    
    // Street Lights
    const slPositions = [-20, 20];
    slPositions.forEach(p => {
      // North side - Street is at -Z, light should face -Z -> Rot PI (180 deg)
      sl.push({ pos: [position[0] + p, elevation + 0.5, position[2] + edgeOffset] as [number, number, number], rot: [0, 0, 0] as [number, number, number] });
      // South side - Street is at +Z, light should face +Z -> Rot 0
      sl.push({ pos: [position[0] + p, elevation + 0.5, position[2] - edgeOffset] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number] });
      // East side - Street is at +X, light should face +X -> Rot PI/2
      sl.push({ pos: [position[0] + edgeOffset, elevation + 0.5, position[2] + p] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number] });
      // West side - Street is at -X, light should face -X -> Rot -PI/2
      sl.push({ pos: [position[0] - edgeOffset, elevation + 0.5, position[2] + p] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number] });
    });

    // Street Signs (Corners)
    const cornerOffset = size / 2 - 2;
    const cornerRotations: [number, number, number][] = [
      [0, Math.PI/4, 0],
      [0, -Math.PI*0.75, 0],
      [0, Math.PI*0.75, 0],
      [0, -Math.PI/4, 0]
    ];
    const signPositions: [number, number, number][] = [
      [position[0] - cornerOffset, elevation + 0.5, position[2] - cornerOffset],
      [position[0] + cornerOffset, elevation + 0.5, position[2] + cornerOffset],
      [position[0] - cornerOffset, elevation + 0.5, position[2] + cornerOffset],
      [position[0] + cornerOffset, elevation + 0.5, position[2] - cornerOffset]
    ];
    signPositions.forEach((pos, i) => {
      sg.push({ pos, rot: cornerRotations[i], seed: Math.floor(Math.random() * 10000) });
    });

    // Traffic Lights (Corners)
    const tlOffset = size / 2 - 1.5;
    tl.push({ pos: [position[0] - tlOffset, elevation + 0.5, position[2] - tlOffset] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], offset: 0 });
    tl.push({ pos: [position[0] + tlOffset, elevation + 0.5, position[2] - tlOffset] as [number, number, number], rot: [0, -Math.PI/2, 0] as [number, number, number], offset: 5 });
    tl.push({ pos: [position[0] + tlOffset, elevation + 0.5, position[2] + tlOffset] as [number, number, number], rot: [0, 0, 0] as [number, number, number], offset: 0 });
    tl.push({ pos: [position[0] - tlOffset, elevation + 0.5, position[2] + tlOffset] as [number, number, number], rot: [0, Math.PI/2, 0] as [number, number, number], offset: 5 });

    // Props (Benches, Trash Cans, Bollards)
    const sideLength = size - 10;
    const step = 4;
    const propsOffset = size / 2 - 2.5;
    
    const addPropsLine = (startX: number, startZ: number, dx: number, dz: number, rot: [number, number, number]) => {
      for (let i = -sideLength/2; i <= sideLength/2; i += step) {
        // Avoid placing props near footpaths (which are at +/- 15)
        if (Math.abs(i - 15) < 3 || Math.abs(i + 15) < 3) continue;
        // Avoid placing props near street lights (which are at 0, +/- 20)
        if (Math.abs(i) < 2 || Math.abs(i - 20) < 2 || Math.abs(i + 20) < 2) continue;

        if (Math.random() > 0.3) {
           const type = Math.random();
           const px = startX + (dx * i);
           const pz = startZ + (dz * i);
           // Add some jitter
           const jx = (Math.random() - 0.5) * 0.5;
           const jz = (Math.random() - 0.5) * 0.5;
           
           if (type < 0.08) {
             pr.push({ type: 'bench', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot });
           } else if (type < 0.3) {
             pr.push({ type: 'trash', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot });
           } else if (type < 0.45) {
             pr.push({ type: 'bollard', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot });
           } else if (type < 0.55) {
             pr.push({ type: 'hydrant', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot });
           } else if (type < 0.65) {
             pr.push({ type: 'mailbox', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot });
           } else if (type < 0.75) {
             pr.push({ type: 'busstop', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot });
           } else if (type < 0.8) {
             pr.push({ type: 'billboard', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot });
           } else if (type < 0.9) {
             pr.push({ type: 'planter', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot: [0,0,0] as [number, number, number] });
           } else {
             pr.push({ type: 'tree', pos: [px + jx, elevation + 0.5, pz + jz] as [number, number, number], rot: [0,0,0] as [number, number, number] });
           }
        }
      }
    };

    // North side (Z negative) - Street is at -Z, bench should face -Z -> Rot PI (180 deg)
    addPropsLine(position[0], position[2] - propsOffset, 1, 0, [0, Math.PI, 0]);
    // South side (Z positive) - Street is at +Z, bench should face +Z -> Rot 0
    addPropsLine(position[0], position[2] + propsOffset, 1, 0, [0, 0, 0]);
    // East side (X positive) - Street is at +X, bench should face +X -> Rot PI/2
    addPropsLine(position[0] + propsOffset, position[2], 0, 1, [0, Math.PI/2, 0]);
    // West side (X negative) - Street is at -X, bench should face -X -> Rot -PI/2
    addPropsLine(position[0] - propsOffset, position[2], 0, 1, [0, -Math.PI/2, 0]);

    // Add trees inside the block
    for(let i=0; i<5; i++) {
        if (Math.random() > 0.5) {
            pr.push({ type: 'tree', pos: [position[0] + (Math.random() * (size - 10) - (size - 10)/2), elevation + 0.5, position[2] + (Math.random() * (size - 10) - (size - 10)/2)] as [number, number, number], rot: [0,0,0] as [number, number, number] });
        }
    }

    // Parked Cars (On the road, outside the block)
    const roadOffset = size / 2 + 2;
    if (Math.random() > 0.2) pc.push({ pos: [position[0] + (Math.random() * 20 - 10), 0, position[2] + roadOffset] as [number, number, number], rot: [0, Math.PI/2, 0] as [number, number, number], color: carColors[Math.floor(Math.random() * carColors.length)] });
    if (Math.random() > 0.2) pc.push({ pos: [position[0] + (Math.random() * 20 - 10), 0, position[2] - roadOffset] as [number, number, number], rot: [0, Math.PI/2, 0] as [number, number, number], color: carColors[Math.floor(Math.random() * carColors.length)] });
    if (Math.random() > 0.2) pc.push({ pos: [position[0] + roadOffset, 0, position[2] + (Math.random() * 20 - 10)] as [number, number, number], rot: [0, 0, 0] as [number, number, number], color: carColors[Math.floor(Math.random() * carColors.length)] });
    if (Math.random() > 0.2) pc.push({ pos: [position[0] - roadOffset, 0, position[2] + (Math.random() * 20 - 10)] as [number, number, number], rot: [0, 0, 0] as [number, number, number], color: carColors[Math.floor(Math.random() * carColors.length)] });

    const sc = sidewalkColors[Math.floor(Math.random() * sidewalkColors.length)];
    const gc = grassColors[Math.floor(Math.random() * grassColors.length)];
    return { houses: h, streetLights: sl, signs: sg, parkedCars: pc, props: pr, trafficLights: tl, footpaths: fp, sidewalkColor: sc, grassColor: gc };
  }, [position, size, elevation]);

  return (
    <group>
      {/* Road surface extending under sidewalk */}
      <mesh position={[position[0], elevation + 0.02, position[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size + 2, size + 2]} />
        <meshStandardMaterial color="#333333" roughness={0.95} />
      </mesh>
      
      {/* Sidewalk Base */}
      <mesh ref={blockRef} receiveShadow={shadows}>
        <boxGeometry args={[size, elevation + 0.15, size]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.95} />
      </mesh>
      
      {/* Sidewalk texture strips - darker concrete strips for visual interest */}
      <mesh position={[position[0], elevation + 0.21, position[2] - size/2 + 1]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size - 4, 1.5]} />
        <meshStandardMaterial color="#6a6a6a" roughness={0.85} />
      </mesh>
      <mesh position={[position[0], elevation + 0.21, position[2] + size/2 - 1]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size - 4, 1.5]} />
        <meshStandardMaterial color="#6a6a6a" roughness={0.85} />
      </mesh>
      <mesh position={[position[0] - size/2 + 1, elevation + 0.21, position[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[size - 4, 1.5]} />
        <meshStandardMaterial color="#6a6a6a" roughness={0.85} />
      </mesh>
      <mesh position={[position[0] + size/2 - 1, elevation + 0.21, position[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[size - 4, 1.5]} />
        <meshStandardMaterial color="#6a6a6a" roughness={0.85} />
      </mesh>
      
      {/* Curbs with slightly different color and rounded edges */}
      {/* North curb - with rounded corners */}
      <mesh position={[position[0], elevation + 0.20, position[2] - size/2 + 0.35]} receiveShadow={shadows}>
        <boxGeometry args={[size - 4, 0.10, 0.5]} />
        <meshStandardMaterial color="#666666" roughness={0.85} />
      </mesh>
      {/* South curb */}
      <mesh position={[position[0], elevation + 0.20, position[2] + size/2 - 0.35]} receiveShadow={shadows}>
        <boxGeometry args={[size - 4, 0.10, 0.5]} />
        <meshStandardMaterial color="#666666" roughness={0.85} />
      </mesh>
      {/* West curb */}
      <mesh position={[position[0] - size/2 + 0.35, elevation + 0.20, position[2]]} receiveShadow={shadows}>
        <boxGeometry args={[0.5, 0.10, size - 4]} />
        <meshStandardMaterial color="#666666" roughness={0.85} />
      </mesh>
      {/* East curb */}
      <mesh position={[position[0] + size/2 - 0.35, elevation + 0.20, position[2]]} receiveShadow={shadows}>
        <boxGeometry args={[0.5, 0.10, size - 4]} />
        <meshStandardMaterial color="#666666" roughness={0.85} />
      </mesh>
      
      {/* Rounded curb corners */}
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([dx, dz], i) => (
        <mesh 
          key={`corner-${i}`} 
          position={[
            position[0] + dx * (size/2 - 0.35), 
            elevation + 0.20, 
            position[2] + dz * (size/2 - 0.35)
          ]}
          receiveShadow={shadows}
        >
          <cylinderGeometry args={[0.35, 0.35, 0.10, 8]} />
          <meshStandardMaterial color="#666666" roughness={0.85} />
        </mesh>
      ))}
      
      {/* Inner Grass */}
      <mesh position={[position[0], elevation + 0.21, position[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size - 4, size - 4]} />
        <meshStandardMaterial color={grassColor} roughness={1} />
      </mesh>
      
      {/* Footpaths */}
      {footpaths.map((fp, i) => (
        <mesh key={`fp-${i}`} position={[fp.pos[0], elevation + 0.22, fp.pos[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={fp.size} />
          <meshStandardMaterial color="#c9a67a" roughness={0.85} />
        </mesh>
      ))}

      {houses.map((h, i) => <House key={`house-${i}`} position={h.pos} size={h.size} color={h.color} style={h.style} />)}
      {streetLights.map((l, i) => <StreetLight key={`light-${i}`} position={l.pos} rotation={l.rot} />)}
      {signs.map((s, i) => <StreetSign key={`sign-${i}`} position={s.pos} rotation={s.rot} seed={s.seed} />)}
      {trafficLights.map((t, i) => <TrafficLight key={`tl-${i}`} position={t.pos} rotation={t.rot} offset={t.offset} />)}
      {parkedCars.map((c, i) => <ParkedCar key={`car-${i}`} position={c.pos} rotation={c.rot} color={c.color} />)}
      {props.map((p, i) => {
        if (p.type === 'bench') return <Bench key={`prop-${i}`} position={p.pos} rotation={p.rot} />;
        if (p.type === 'trash') return <TrashCan key={`prop-${i}`} position={p.pos} />;
        if (p.type === 'bollard') return <Bollard key={`prop-${i}`} position={p.pos} />;
        if (p.type === 'hydrant') return <FireHydrant key={`prop-${i}`} position={p.pos} />;
        if (p.type === 'mailbox') return <Mailbox key={`prop-${i}`} position={p.pos} rotation={p.rot} />;
        if (p.type === 'busstop') return <BusStop key={`prop-${i}`} position={p.pos} rotation={p.rot} />;
        if (p.type === 'billboard') return <Billboard key={`prop-${i}`} position={p.pos} rotation={p.rot} />;
        if (p.type === 'planter') return <Planter key={`prop-${i}`} position={p.pos} />;
        if (p.type === 'tree') return <Tree key={`prop-${i}`} position={p.pos} />;
        return null;
      })}
    </group>
  );
}

function CentralPark({ position, size }: { position: [number, number, number], size: number }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const elevation = position[1];
  const [blockRef] = useBox(() => ({
    type: 'Static',
    position: [position[0], elevation / 2 + 0.075, position[2]],
    args: [size, elevation + 0.15, size]
  }), useRef<THREE.Mesh>(null));

  const { benches, trashCans, trafficLights, trees, planters, streetLights, sidewalkColor, grassColor } = useMemo(() => {
    const b = [];
    const tc = [];
    const tl = [];
    const tr = [];
    const pl = [];
    const sl = [];
    
    // Add trees to the park
    for(let i=0; i<12; i++) {
      tr.push([position[0] + (Math.random() * 40 - 20), elevation + 0.5, position[2] + (Math.random() * 40 - 20)] as [number, number, number]);
    }
    
    // Add planters to the park
    for(let i=0; i<8; i++) {
      pl.push([position[0] + (Math.random() * 30 - 15), elevation + 0.5, position[2] + (Math.random() * 30 - 15)] as [number, number, number]);
    }
    
    // Add benches and trash cans along the paths
    const pathLength = size - 10;
    const step = 8;
    for (let i = -pathLength/2; i <= pathLength/2; i += step) {
      // Z-aligned path (X constant)
      if (Math.random() > 0.4) {
        b.push({ pos: [position[0] - 3, elevation + 0.5, position[2] + i] as [number, number, number], rot: [0, Math.PI/2, 0] as [number, number, number] });
      } else if (Math.random() > 0.5) {
        tc.push({ pos: [position[0] - 3, elevation + 0.5, position[2] + i] as [number, number, number] });
      }
      if (Math.random() > 0.4) {
        b.push({ pos: [position[0] + 3, elevation + 0.5, position[2] + i] as [number, number, number], rot: [0, -Math.PI/2, 0] as [number, number, number] });
      } else if (Math.random() > 0.5) {
        tc.push({ pos: [position[0] + 3, elevation + 0.5, position[2] + i] as [number, number, number] });
      }
      
      // X-aligned path (Z constant)
      if (Math.random() > 0.4) {
        b.push({ pos: [position[0] + i, elevation + 0.5, position[2] - 3] as [number, number, number], rot: [0, 0, 0] as [number, number, number] });
      } else if (Math.random() > 0.5) {
        tc.push({ pos: [position[0] + i, elevation + 0.5, position[2] - 3] as [number, number, number] });
      }
      if (Math.random() > 0.4) {
        b.push({ pos: [position[0] + i, elevation + 0.5, position[2] + 3] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number] });
      } else if (Math.random() > 0.5) {
        tc.push({ pos: [position[0] + i, elevation + 0.5, position[2] + 3] as [number, number, number] });
      }
    }
    
    // Traffic Lights (Corners)
    const tlOffset = size / 2 - 1.5;
    tl.push({ pos: [position[0] - tlOffset, elevation + 0.5, position[2] - tlOffset] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], offset: 0 });
    tl.push({ pos: [position[0] + tlOffset, elevation + 0.5, position[2] - tlOffset] as [number, number, number], rot: [0, -Math.PI/2, 0] as [number, number, number], offset: 5 });
    tl.push({ pos: [position[0] + tlOffset, elevation + 0.5, position[2] + tlOffset] as [number, number, number], rot: [0, 0, 0] as [number, number, number], offset: 0 });
    tl.push({ pos: [position[0] - tlOffset, elevation + 0.5, position[2] + tlOffset] as [number, number, number], rot: [0, Math.PI/2, 0] as [number, number, number], offset: 5 });

    // Street Lights
    const edgeOffset = size / 2 - 1.5;
    const slPositions = [-20, 20];
    slPositions.forEach(p => {
      // North side - Street is at -Z, light should face -Z -> Rot PI (180 deg)
      sl.push({ pos: [position[0] + p, elevation + 0.5, position[2] + edgeOffset] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number] });
      // South side - Street is at +Z, light should face +Z -> Rot 0
      sl.push({ pos: [position[0] + p, elevation + 0.5, position[2] - edgeOffset] as [number, number, number], rot: [0, 0, 0] as [number, number, number] });
      // East side - Street is at +X, light should face +X -> Rot PI/2
      sl.push({ pos: [position[0] + edgeOffset, elevation + 0.5, position[2] + p] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number] });
      // West side - Street is at -X, light should face -X -> Rot -PI/2
      sl.push({ pos: [position[0] - edgeOffset, elevation + 0.5, position[2] + p] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number] });
    });

    return { benches: b, trashCans: tc, trafficLights: tl, trees: tr, planters: pl, streetLights: sl, sidewalkColor: ['#888888', '#999999', '#aaaaaa', '#7a7a7a'][Math.floor(Math.random() * 4)], grassColor: ['#3a5f4b', '#2d4f3d', '#4a6f5b', '#355540'][Math.floor(Math.random() * 4)] };
  }, [position, elevation]);

  return (
    <group>
      <mesh ref={blockRef} receiveShadow={shadows}>
        <boxGeometry args={[size, elevation + 0.5, size]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.95} />
      </mesh>
      <mesh position={[position[0], elevation + 0.21, position[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size - 2, size - 2]} />
        <meshStandardMaterial color={grassColor} roughness={1} />
      </mesh>
      {/* Park Paths */}
      <mesh position={[position[0], elevation + 0.22, position[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size, 4]} />
        <meshStandardMaterial color="#c9a67a" roughness={0.85} />
      </mesh>
      <mesh position={[position[0], elevation + 0.22, position[2]]} receiveShadow={shadows} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[size, 4]} />
        <meshStandardMaterial color="#c9a67a" roughness={0.85} />
      </mesh>
      
      {/* Park curbs along paths */}
      <mesh position={[position[0] - 2.1, elevation + 0.18, position[2]]} receiveShadow={shadows}>
        <boxGeometry args={[size - 4, 0.06, 0.2]} />
        <meshStandardMaterial color="#777777" roughness={0.9} />
      </mesh>
      <mesh position={[position[0] + 2.1, elevation + 0.18, position[2]]} receiveShadow={shadows}>
        <boxGeometry args={[size - 4, 0.06, 0.2]} />
        <meshStandardMaterial color="#777777" roughness={0.9} />
      </mesh>
      <mesh position={[position[0], elevation + 0.18, position[2] - 2.1]} receiveShadow={shadows}>
        <boxGeometry args={[0.2, 0.06, size - 4]} />
        <meshStandardMaterial color="#777777" roughness={0.9} />
      </mesh>
      <mesh position={[position[0], elevation + 0.18, position[2] + 2.1]} receiveShadow={shadows}>
        <boxGeometry args={[0.2, 0.06, size - 4]} />
        <meshStandardMaterial color="#777777" roughness={0.9} />
      </mesh>

      {/* Park Paths */}
      {benches.map((b, i) => <Bench key={`bench-${i}`} position={b.pos} rotation={b.rot} />)}
      {trashCans.map((tc, i) => <TrashCan key={`tc-${i}`} position={tc.pos} />)}
      {trafficLights.map((t, i) => <TrafficLight key={`tl-${i}`} position={t.pos} rotation={t.rot} offset={t.offset} />)}
      {streetLights.map((l, i) => <StreetLight key={`light-${i}`} position={l.pos} rotation={l.rot} />)}
      {trees.map((pos, i) => <Tree key={`tree-${i}`} position={pos} />)}
      {planters.map((pos, i) => <Planter key={`planter-${i}`} position={pos} />)}
      
      {/* Center Park Fountain */}
      <ParkFountain position={[position[0], elevation + 0.5, position[2]]} />
      
      {/* Park entry sign */}
      {Math.random() > 0.5 && (
        <TrafficSign 
          position={[position[0] + size/2 - 3, elevation + 0.5, position[2]]} 
          rotation={[0, -Math.PI/2, 0]} 
          signType="oneway" 
        />
      )}
    </group>
  );
}

export function City() {
  const blockSize = 60;
  const drawDistance = useGameStore(s => s.settings.drawDistance);

  const roadWidth = 20;
  const gridSize = 5;
  
  const blocks = useMemo(() => {
    const b = [];
    const offset = (gridSize * blockSize + (gridSize - 1) * roadWidth) / 2 - blockSize / 2;

    for (let x = 0; x < gridSize; x++) {
      for (let z = 0; z < gridSize; z++) {
        const posX = x * (blockSize + roadWidth) - offset;
        const posZ = z * (blockSize + roadWidth) - offset;
        const isPark = (x === 2 && z === 2) || Math.random() > 0.8;
        const elevation = (x === 2 && z === 2) ? 0 : (Math.random() > 0.8 ? 0.15 : 0);
        b.push({ pos: [posX, elevation, posZ] as [number, number, number], isPark });
      }
    }
    return b;
  }, []);

  return (
    <group>
      <Chunk position={[0, 0]} renderDistance={drawDistance}>
        {/* Asphalt covering the city area */}
        <mesh position={[0, 0.05, 0]} receiveShadow={useGameStore(s => s.settings.shadows)} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.8} />
        </mesh>

        {/* Highway leading to the city from the south */}
        <mesh position={[0, 0.05, -200]} receiveShadow={useGameStore(s => s.settings.shadows)} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[80, 400]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.8} />
        </mesh>

        {/* Highway lane dividers - solid white lines */}
        <mesh position={[-15, 0.06, -200]} receiveShadow={useGameStore(s => s.settings.shadows)} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.2, 400]} />
          <meshStandardMaterial color="#ffffff" roughness={0.8} />
        </mesh>
        <mesh position={[15, 0.06, -200]} receiveShadow={useGameStore(s => s.settings.shadows)} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.2, 400]} />
          <meshStandardMaterial color="#ffffff" roughness={0.8} />
        </mesh>

        {/* Highway dashed center line */}
        <mesh position={[0, 0.06, -200]} receiveShadow={useGameStore(s => s.settings.shadows)} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.1, 400]} />
          <meshStandardMaterial color="#ffcc00" roughness={0.8} />
        </mesh>

        {/* Crosswalks at intersections */}
        {blocks.map((b, i) => {
          const bx = b.pos[0];
          const bz = b.pos[2];
          const halfBlock = 60;
          const halfRoad = 10;
          return (
            <group key={`crosswalk-${i}`}>
              {/* Crosswalk at north side */}
              <mesh position={[bx, 0.06, bz - halfBlock - halfRoad]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[8, 3]} />
                <meshStandardMaterial color="#ffffff" roughness={0.7} />
              </mesh>
              {/* Crosswalk at east side */}
              <mesh position={[bx + halfBlock + halfRoad, 0.06, bz]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[8, 3]} />
                <meshStandardMaterial color="#ffffff" roughness={0.7} />
              </mesh>
              {/* Zebra stripes */}
              <mesh position={[bx - 2, 0.065, bz - halfBlock - halfRoad]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[0.4, 3]} />
                <meshStandardMaterial color="#ffcc00" roughness={0.7} />
              </mesh>
              <mesh position={[bx + 2, 0.065, bz - halfBlock - halfRoad]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[0.4, 3]} />
                <meshStandardMaterial color="#ffcc00" roughness={0.7} />
              </mesh>
            </group>
          );
        })}

        {/* Road lane markers in center of roads */}
        {blocks.map((b, i) => {
          const bx = b.pos[0];
          const bz = b.pos[2];
          const halfBlock = 60;
          return (
            <group key={`lanes-${i}`}>
              {/* North-South road lane lines */}
              <mesh position={[bx - 5, 0.06, bz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[0.15, 50]} />
                <meshStandardMaterial color="#ffffff" roughness={0.8} />
              </mesh>
              <mesh position={[bx + 5, 0.06, bz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[0.15, 50]} />
                <meshStandardMaterial color="#ffffff" roughness={0.8} />
              </mesh>
              {/* East-West road lane lines */}
              <mesh position={[bx, 0.06, bz - 5]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[0.15, 50]} />
                <meshStandardMaterial color="#ffffff" roughness={0.8} />
              </mesh>
              <mesh position={[bx, 0.06, bz + 5]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow={useGameStore(s => s.settings.shadows)}>
                <planeGeometry args={[0.15, 50]} />
                <meshStandardMaterial color="#ffffff" roughness={0.8} />
              </mesh>
            </group>
          );
        })}
      </Chunk>

      {blocks.map((b, i) => (
        <Chunk key={i} position={[b.pos[0], b.pos[2]]} renderDistance={drawDistance}>
          {b.isPark ? 
            <CentralPark position={b.pos} size={blockSize} /> :
            <CityBlock position={b.pos} size={blockSize} />
          }
        </Chunk>
      ))}
    </group>
  );
}
