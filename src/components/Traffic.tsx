import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CITY_OFFSET, useGameStore } from '../store';
import { Bus, generateBusColor } from './Bus';

interface BusRoute {
  stops: Array<{ x: number; z: number; waitTime: number }>;
}

const BUS_ROUTES: BusRoute[] = [
  { stops: [
    { x: -160 + CITY_OFFSET[0], z: -120 + CITY_OFFSET[1], waitTime: 180 },
    { x: -80 + CITY_OFFSET[0], z: -120 + CITY_OFFSET[1], waitTime: 180 },
    { x: 0 + CITY_OFFSET[0], z: -120 + CITY_OFFSET[1], waitTime: 180 },
    { x: 80 + CITY_OFFSET[0], z: -120 + CITY_OFFSET[1], waitTime: 180 },
  ]},
  { stops: [
    { x: 160 + CITY_OFFSET[0], z: 40 + CITY_OFFSET[1], waitTime: 180 },
    { x: -160 + CITY_OFFSET[0], z: 40 + CITY_OFFSET[1], waitTime: 180 },
  ]},
  { stops: [
    { x: -80 + CITY_OFFSET[0], z: -40 + CITY_OFFSET[1], waitTime: 180 },
    { x: -80 + CITY_OFFSET[0], z: 120 + CITY_OFFSET[1], waitTime: 180 },
  ]},
  { stops: [
    { x: 80 + CITY_OFFSET[0], z: -40 + CITY_OFFSET[1], waitTime: 180 },
    { x: 80 + CITY_OFFSET[0], z: 120 + CITY_OFFSET[1], waitTime: 180 },
  ]},
];

export function Traffic() {
  const count = useGameStore(s => s.settings.trafficVehicleCount);
  const busCount = useGameStore(s => s.settings.busCount);
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const frameAccumulator = useRef(0);

  const [busStates, setBusStates] = useState<Array<{
    isX: boolean;
    road: number;
    pos: number;
    speed: number;
    color: THREE.Color;
    stopTimer: number;
    isStopped: boolean;
    stopDuration: number;
    routeIndex: number;
    currentStopIndex: number;
    direction: number;
    doorsOpen: boolean;
    headlightsOn: boolean;
  }>>([]);

  const timeOfDay = useGameStore(s => s.settings.timeOfDay);

  const cars = useMemo(() => {
    const temp = [];
    const roadsX = [-160, -80, 0, 80, 160].map(x => x + CITY_OFFSET[0]);
    const roadsZ = [-120, -40, 40, 120].map(z => z + CITY_OFFSET[1]);

    for (let i = 0; i < count; i++) {
      const isX = Math.random() > 0.5;
      const road = isX ? roadsX[Math.floor(Math.random() * roadsX.length)] : roadsZ[Math.floor(Math.random() * roadsZ.length)];
      const laneOffset = (Math.random() > 0.5 ? 2 : -2); 
      
      const pos = (Math.random() - 0.5) * 400;
      const speed = (0.2 + Math.random() * 0.3) * (Math.random() > 0.5 ? 1 : -1);
      
      temp.push({ 
        isX, 
        road: road + laneOffset, 
        pos, 
        speed,
        color: new THREE.Color().setHSL(Math.random(), 0.8, 0.5)
      });
    }
    return temp;
  }, [count]);

  const initialBuses = useMemo(() => {
    const temp = [];
    const roadsX = [-160, -80, 0, 80, 160].map(x => x + CITY_OFFSET[0]);
    const roadsZ = [-120, -40, 40, 120].map(z => z + CITY_OFFSET[1]);

    for (let i = 0; i < busCount; i++) {
      const routeIndex = Math.floor(Math.random() * BUS_ROUTES.length);
      const route = BUS_ROUTES[routeIndex];
      const currentStopIndex = Math.floor(Math.random() * route.stops.length);
      const direction = Math.random() > 0.5 ? 1 : -1;
      
      const isX = direction > 0;
      const road = isX ? route.stops[currentStopIndex].x : route.stops[currentStopIndex].z;
      const laneOffset = direction > 0 ? 1.5 : -1.5;
      
      const pos = isX ? route.stops[currentStopIndex].z : route.stops[currentStopIndex].x;
      const speed = 0.12 * direction;
      const stopTimer = Math.random() * 200;
      
      temp.push({ 
        isX, 
        road: road + laneOffset, 
        pos, 
        speed,
        color: generateBusColor(),
        stopTimer,
        isStopped: false,
        stopDuration: route.stops[currentStopIndex].waitTime,
        routeIndex,
        currentStopIndex,
        direction,
        doorsOpen: false,
        headlightsOn: timeOfDay !== 'twilight',
      });
    }
    return temp;
  }, [busCount, timeOfDay]);

  useEffect(() => {
    setBusStates(initialBuses);
  }, [initialBuses]);

  useEffect(() => {
    if (!mesh.current) return;

    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < cars.length; i++) {
      mesh.current.setColorAt(i, cars[i].color);
    }
    if (mesh.current.instanceColor) {
      mesh.current.instanceColor.needsUpdate = true;
    }
  }, [cars]);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    frameAccumulator.current += delta;
    if (frameAccumulator.current < 1 / 30) return;
    const frameDelta = frameAccumulator.current;
    frameAccumulator.current = 0;

    dummy.scale.set(2, 1.5, 4);
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      car.pos += car.speed * (frameDelta * 60);
      if (car.pos > 250) car.pos = -250;
      if (car.pos < -250) car.pos = 250;

      if (car.isX) {
        dummy.position.set(car.road, 1, CITY_OFFSET[1] + car.pos);
        dummy.rotation.set(0, 0, 0);
      } else {
        dummy.position.set(CITY_OFFSET[0] + car.pos, 1, car.road);
        dummy.rotation.set(0, Math.PI / 2, 0);
      }

      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;

    if (busStates.length === 0) return;
    
    setBusStates(prevStates => {
      const newStates = [...prevStates];
      for (let i = 0; i < newStates.length; i++) {
        const bus = newStates[i];
        const route = BUS_ROUTES[bus.routeIndex];
        
        if (bus.isStopped) {
          bus.stopTimer -= frameDelta * 60;
          bus.doorsOpen = true;
          
          if (bus.stopTimer <= 0) {
            bus.isStopped = false;
            bus.doorsOpen = false;
            bus.currentStopIndex = (bus.currentStopIndex + bus.direction + route.stops.length) % route.stops.length;
            bus.stopTimer = route.stops[bus.currentStopIndex].waitTime;
            bus.speed = 0.12 * bus.direction;
          }
        } else {
          bus.stopTimer -= frameDelta * 60;
          bus.headlightsOn = timeOfDay !== 'twilight';
          
          const currentStop = route.stops[bus.currentStopIndex];
          const targetX = bus.isX ? bus.road : currentStop.x;
          const targetZ = bus.isX ? currentStop.z : bus.road;
          const busX = bus.isX ? bus.road : CITY_OFFSET[0] + bus.pos;
          const busZ = bus.isX ? CITY_OFFSET[1] + bus.pos : bus.road;
          
          const distToStop = Math.sqrt((busX - targetX) ** 2 + (busZ - targetZ) ** 2);
          
          if (distToStop < 5 && bus.stopTimer <= 0 && !bus.doorsOpen) {
            bus.isStopped = true;
            bus.stopTimer = bus.stopDuration;
            bus.speed = 0;
            bus.doorsOpen = true;
          } else if (!bus.isStopped) {
            bus.pos += bus.speed * (frameDelta * 60);
            if (bus.pos > 250) {
              bus.pos = -250;
              bus.currentStopIndex = (bus.currentStopIndex + bus.direction + route.stops.length) % route.stops.length;
            }
            if (bus.pos < -250) {
              bus.pos = 250;
              bus.currentStopIndex = (bus.currentStopIndex - bus.direction + route.stops.length) % route.stops.length;
            }
          }
        }
      }
      return newStates;
    });
  });

  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial />
      </instancedMesh>
      {busStates.map((bus, i) => (
        <Bus 
          key={`bus-${i}`}
          position={new THREE.Vector3(
            bus.isX ? bus.road : CITY_OFFSET[0] + bus.pos,
            0,
            bus.isX ? CITY_OFFSET[1] + bus.pos : bus.road
          )}
          rotation={bus.isX ? 0 : Math.PI / 2}
          color={bus.color}
          doorsOpen={bus.doorsOpen}
          headlightsOn={bus.headlightsOn}
        />
      ))}
    </>
  );
}
