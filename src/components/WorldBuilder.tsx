import { useState, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGameStore } from '../store';
import * as THREE from 'three';

function PlacedObject({ obj, onRemove }: { obj: { id: string; type: string; position: [number, number, number] }; onRemove?: () => void }) {
  const shadows = useGameStore(s => s.settings.shadows);
  const buildMode = useGameStore(s => s.buildMode);

  if (obj.type === 'tree') {
    return (
      <group position={obj.position}>
        <mesh position={[0, -1.5, 0]} castShadow={shadows}>
          <cylinderGeometry args={[0.2, 0.3, 2, 5]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow={shadows}>
          <coneGeometry args={[1.5, 3, 5]} />
          <meshStandardMaterial color="#2e8b57" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.5, 0]} castShadow={shadows}>
          <coneGeometry args={[1.2, 2.5, 5]} />
          <meshStandardMaterial color="#3cb371" roughness={0.8} />
        </mesh>
      </group>
    );
  }

  if (obj.type === 'rock') {
    return (
      <group position={obj.position}>
        <mesh castShadow={shadows} rotation={[Math.random(), Math.random(), 0]}>
          <dodecahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial color="#666666" roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (obj.type === 'building') {
    return (
      <group position={obj.position}>
        <mesh castShadow={shadows}>
          <boxGeometry args={[4, 8, 4]} />
          <meshStandardMaterial color="#888888" roughness={0.7} />
        </mesh>
        <mesh position={[0, 4.5, 0]} castShadow={shadows}>
          <boxGeometry args={[4.5, 1, 4.5]} />
          <meshStandardMaterial color="#555555" roughness={0.8} />
        </mesh>
      </group>
    );
  }

  return null;
}

function GhostObject({ position, type }: { position: [number, number, number]; type: string }) {
  const color = type === 'tree' ? '#2e8b57' : type === 'rock' ? '#666666' : '#888888';

  return (
    <group position={position}>
      {type === 'tree' && (
        <>
          <mesh position={[0, -1.5, 0]}>
            <cylinderGeometry args={[0.2, 0.3, 2, 5]} />
            <meshStandardMaterial color={color} transparent opacity={0.5} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <coneGeometry args={[1.5, 3, 5]} />
            <meshStandardMaterial color={color} transparent opacity={0.5} />
          </mesh>
          <mesh position={[0, 1.5, 0]}>
            <coneGeometry args={[1.2, 2.5, 5]} />
            <meshStandardMaterial color={color} transparent opacity={0.5} />
          </mesh>
        </>
      )}
      {type === 'rock' && (
        <mesh>
          <dodecahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial color={color} transparent opacity={0.5} />
        </mesh>
      )}
      {type === 'building' && (
        <>
          <mesh>
            <boxGeometry args={[4, 8, 4]} />
            <meshStandardMaterial color={color} transparent opacity={0.5} />
          </mesh>
          <mesh position={[0, 4.5, 0]}>
            <boxGeometry args={[4.5, 1, 4.5]} />
            <meshStandardMaterial color="#555555" transparent opacity={0.5} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function WorldBuilder() {
  const buildMode = useGameStore(s => s.buildMode);
  const brushType = useGameStore(s => s.brushType);
  const placedObjects = useGameStore(s => s.placedObjects);
  const addPlacedObject = useGameStore(s => s.addPlacedObject);
  const removePlacedObject = useGameStore(s => s.removePlacedObject);
  const setBuildMode = useGameStore(s => s.setBuildMode);

  const { camera, gl } = useThree();
  const [hoverPos, setHoverPos] = useState<[number, number, number] | null>(null);
  const raycaster = useRef(new THREE.Raycaster());
  const groundPlane = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));

  useEffect(() => {
    if (buildMode === 'none') return;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.current.setFromCamera(new THREE.Vector2(x, y), camera);
      const point = new THREE.Vector3();
      raycaster.current.ray.intersectPlane(groundPlane.current, point);

      if (point) {
        const snappedX = Math.round(point.x / 2) * 2;
        const snappedZ = Math.round(point.z / 2) * 2;
        setHoverPos([snappedX, 0, snappedZ]);
      }
    };

    const handleClick = () => {
      if (!hoverPos) return;

      if (buildMode === 'place') {
        const exists = placedObjects.some(
          o => Math.abs(o.position[0] - hoverPos[0]) < 1 && Math.abs(o.position[2] - hoverPos[2]) < 1
        );
        if (!exists) {
          addPlacedObject({ type: brushType as 'tree' | 'rock' | 'building', position: hoverPos });
        }
      } else if (buildMode === 'erase') {
        const toRemove = placedObjects.find(
          o => Math.abs(o.position[0] - hoverPos[0]) < 2 && Math.abs(o.position[2] - hoverPos[2]) < 2
        );
        if (toRemove) {
          removePlacedObject(toRemove.id);
        }
      }
    };

    gl.domElement.addEventListener('pointermove', handlePointerMove);
    gl.domElement.addEventListener('click', handleClick);

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove);
      gl.domElement.removeEventListener('click', handleClick);
    };
  }, [buildMode, brushType, hoverPos, placedObjects, camera, gl, addPlacedObject, removePlacedObject]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && buildMode !== 'none') {
        setBuildMode('none');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [buildMode, setBuildMode]);

  if (buildMode === 'none') return null;

  return (
    <>
      {placedObjects.map(obj => (
        <PlacedObject key={obj.id} obj={obj} />
      ))}
      {hoverPos && buildMode === 'place' && (
        <GhostObject position={hoverPos} type={brushType} />
      )}
    </>
  );
}

export function BuildToolbar() {
  const buildMode = useGameStore(s => s.buildMode);
  const brushType = useGameStore(s => s.brushType);
  const setBuildMode = useGameStore(s => s.setBuildMode);
  const setBrushType = useGameStore(s => s.setBrushType);

  if (buildMode === 'none') {
    return (
      <div className="build-toolbar">
        <button className="build-btn" onClick={() => setBuildMode('place')}>Build</button>
      </div>
    );
  }

  return (
    <div className="build-toolbar build-toolbar--active">
      <div className="build-toolbar__row">
        <button
          className={`build-toolbar__btn ${buildMode === 'place' ? 'build-toolbar__btn--active' : ''}`}
          onClick={() => setBuildMode('place')}
        >Place</button>
        <button
          className={`build-toolbar__btn ${buildMode === 'erase' ? 'build-toolbar__btn--active' : ''}`}
          onClick={() => setBuildMode('erase')}
        >Erase</button>
        <button className="build-toolbar__btn" onClick={() => setBuildMode('none')}>Done</button>
      </div>
      {buildMode === 'place' && (
        <div className="build-toolbar__row">
          <button
            className={`build-toolbar__btn ${brushType === 'tree' ? 'build-toolbar__btn--active' : ''}`}
            onClick={() => setBrushType('tree')}
          >Tree</button>
          <button
            className={`build-toolbar__btn ${brushType === 'rock' ? 'build-toolbar__btn--active' : ''}`}
            onClick={() => setBrushType('rock')}
          >Rock</button>
          <button
            className={`build-toolbar__btn ${brushType === 'building' ? 'build-toolbar__btn--active' : ''}`}
            onClick={() => setBrushType('building')}
          >Building</button>
        </div>
      )}
      <div className="build-toolbar__hint">
        Click to {buildMode === 'place' ? 'place' : 'erase'} · ESC to exit
      </div>
    </div>
  );
}