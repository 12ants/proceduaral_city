import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useBox, useSphere, useRaycastVehicle } from '@react-three/cannon';
import { useControls as useKeyboard } from '../hooks/useControls';
import * as THREE from 'three';
import { useGameStore, globalCarPosition, type CarDamageRegion } from '../store';
import { CAR_SPAWN_POSITION } from '../constants';

export const INTERACT_HANDOFF_COOLDOWN_MS = 240;
export const CAMERA_HANDOFF_TIMEOUT_MS = 1200;
const EXIT_INTERACT_COOLDOWN_MS = 180;
const CAMERA_TRANSITION_DURATION_MS = 600;

export const activeGameplayFocusTarget = { ...globalCarPosition };
export const cameraHandoffState = {
  active: false,
  mode: null as 'driving' | 'walking' | null,
  focusFrom: new THREE.Vector3(),
  expiresAt: 0,
};
export const interactionHandoffState = {
  lockUntil: 0,
  exitFacingYaw: null as number | null,
};

const _exitRight = new THREE.Vector3();
const _exitForward = new THREE.Vector3();
const _exitLeftCandidate = new THREE.Vector3();
const _exitRightCandidate = new THREE.Vector3();
const _exitSpawnPosition = new THREE.Vector3();
const WHEEL_INDICES = [0, 1, 2, 3] as const;
const FRONT_WHEEL_INDICES = [0, 1] as const;
const CAMERA_PRESETS: ReadonlyArray<{ camera: [number, number, number]; lookAt: [number, number, number] }> = [
  { camera: [0, 3, 8], lookAt: [0, 1, -5] },
  { camera: [0, 6, 14], lookAt: [0, 1, -5] },
  { camera: [0, 25, 0.1], lookAt: [0, 0, 0] },
  { camera: [-0.4, 0.8, -0.5], lookAt: [-0.4, 0.8, -10] },
];

const syncSharedCarPosition = (x: number, y: number, z: number) => {
  globalCarPosition.x = x;
  globalCarPosition.y = y;
  globalCarPosition.z = z;
};

export const clearCameraHandoffMode = (mode: 'driving' | 'walking') => {
  if (cameraHandoffState.active && cameraHandoffState.mode === mode) {
    cameraHandoffState.active = false;
    cameraHandoffState.mode = null;
    cameraHandoffState.expiresAt = 0;
  }
};

const isCameraHandoffActive = (mode: 'driving' | 'walking', now: number) => (
  cameraHandoffState.active &&
  cameraHandoffState.mode === mode &&
  now <= cameraHandoffState.expiresAt
);

const clearWalkingHandoff = () => {
  if (cameraHandoffState.active && cameraHandoffState.mode === 'walking') {
    cameraHandoffState.active = false;
    cameraHandoffState.mode = null;
    cameraHandoffState.expiresAt = 0;
  }
};

export function Car({ position = CAR_SPAWN_POSITION }: { position?: [number, number, number] }) {
  const mass = 1500;
  const engineForce = 4500;
  const maxBrake = 120;
  const steeringValue = 0.4;
  const suspensionStiffness = 45;
  const suspensionRestLength = 0.3;
  const frictionSlip = 6;
  const dampingRelaxation = 4.5;
  const dampingCompression = 6.5;
  const rollInfluence = 0.01;

  const vehicleType = useGameStore(s => s.vehicleType);
  const chassisWidth = 1.7;
  const chassisHeight = vehicleType === 'truck' ? 1.7 : vehicleType === 'van' ? 1.4 : 0.7;
  const chassisLength = 4.4;
  const wheelRadius = 0.5;
  const wheelWidth = 0.25;

  const massMultiplier = vehicleType === 'truck' ? 2 : vehicleType === 'van' ? 1.5 : 1;
  const engineMultiplier = vehicleType === 'truck' ? 1.5 : vehicleType === 'van' ? 1.2 : 1;

  const chassisRef = useRef<THREE.Group>(null);
  const collisionPoint = useMemo(() => new THREE.Vector3(), []);
  const localCollisionPoint = useMemo(() => new THREE.Vector3(), []);
  const recentCollisionIds = useRef(new Map<string, number>());
  const [chassisBody, chassisApi] = useBox(() => ({
    mass: mass * massMultiplier,
    position,
    args: [chassisWidth, chassisHeight, chassisLength],
    allowSleep: false,
    userData: { id: 'car' },
    onCollide: (e) => {
      if (!chassisRef.current) {
        return;
      }

      const impactVelocity = Math.abs(e.contact.impactVelocity);
      if (impactVelocity < 2.5) {
        return;
      }

      const collisionId = String(e.contact.id);
      const now = performance.now();
      const lastCollisionAt = recentCollisionIds.current.get(collisionId);
      if (lastCollisionAt !== undefined && now - lastCollisionAt < 120) {
        return;
      }
      recentCollisionIds.current.set(collisionId, now);

      collisionPoint.fromArray(e.contact.contactPoint as [number, number, number]);
      localCollisionPoint.copy(collisionPoint);
      chassisRef.current.worldToLocal(localCollisionPoint);

      let region: CarDamageRegion = 'roof';
      if (localCollisionPoint.z < -chassisLength * 0.2) {
        region = 'front';
      } else if (localCollisionPoint.z > chassisLength * 0.2) {
        region = 'rear';
      } else if (localCollisionPoint.x < -chassisWidth * 0.2) {
        region = 'left';
      } else if (localCollisionPoint.x > chassisWidth * 0.2) {
        region = 'right';
      }

      const impulse = impactVelocity * (massMultiplier * 1.35);
      useGameStore.getState().registerCarImpact(impulse, region);
    }
  }), chassisRef);

  const wheelRefs = [
    useRef<THREE.Group>(null),
    useRef<THREE.Group>(null),
    useRef<THREE.Group>(null),
    useRef<THREE.Group>(null),
  ];

  const wheelY = -chassisHeight / 2 + (vehicleType === 'car' ? 0.1 : 0.2);
  const wheelPositions: [number, number, number][] = [
    [-chassisWidth / 2 - 0.1, wheelY, -chassisLength / 2 + 0.7], // Front Left
    [chassisWidth / 2 + 0.1, wheelY, -chassisLength / 2 + 0.7],  // Front Right
    [-chassisWidth / 2 - 0.1, wheelY, chassisLength / 2 - 0.6], // Rear Left
    [chassisWidth / 2 + 0.1, wheelY, chassisLength / 2 - 0.6],  // Rear Right
  ];

  const wheelInfos = wheelPositions.map((pos, index) => ({
    radius: wheelRadius,
    directionLocal: [0, -1, 0] as [number, number, number],
    suspensionStiffness,
    suspensionRestLength,
    frictionSlip,
    dampingRelaxation,
    dampingCompression,
    maxSuspensionForce: 100000,
    rollInfluence,
    axleLocal: [-1, 0, 0] as [number, number, number],
    chassisConnectionPointLocal: pos,
    isFrontWheel: index < 2,
    useCustomSlidingRotationalSpeed: true,
    customSlidingRotationalSpeed: -30,
  }));

  const [vehicle, vehicleApi] = useRaycastVehicle(() => ({
    chassisBody,
    wheelInfos,
    wheels: wheelRefs,
    indexForwardAxis: 2,
    indexRightAxis: 0,
    indexUpAxis: 1,
  }), useRef<THREE.Group>(null));

  const controls = useKeyboard();

  const settings = useGameStore(s => s.settings);
  const playerState = useGameStore(s => s.playerState);
  const drivingCameraMode = useGameStore(s => s.drivingCameraMode);
  const setInteractPrompt = useGameStore(s => s.setInteractPrompt);
  const carDamage = useGameStore(s => s.carDamage);
  const cycleDrivingCameraMode = useGameStore(s => s.cycleDrivingCameraMode);
  const lastPrompt = useRef<string | null>(null);
  const lastInteractPressId = useRef(controls.interactPressId);
  const lastCameraCyclePressId = useRef(controls.cameraCyclePressId);
  const wasDriving = useRef(playerState === 'driving');
  const lastEngineForce = useRef<number | null>(null);
  const lastSteering = useRef<number | null>(null);
  const lastBrakeForce = useRef<number | null>(null);
  const lastDrivingState = useRef(playerState === 'driving');
  const cameraTransitionStart = useRef<number | null>(null);
  const lastDrivingCameraMode = useRef(drivingCameraMode);
  const drivingEnteredAt = useRef(playerState === 'driving' ? performance.now() : 0);
  const chassisPositionRef = useRef<[number, number, number]>([position[0], position[1], position[2]]);
  const chassisQuaternionRef = useRef<[number, number, number, number]>([0, 0, 0, 1]);
  // Keep a ref so useFrame always reads the live playerState without stale closures
  const playerStateRef = useRef(playerState);
  useEffect(() => { playerStateRef.current = playerState; }, [playerState]);
  useEffect(() => {
    if (playerState === 'driving') {
      drivingEnteredAt.current = performance.now();
    }
  }, [playerState]);

  useEffect(() => {
    return chassisApi.position.subscribe(([x, y, z]) => {
      chassisPositionRef.current = [x, y, z];
      syncSharedCarPosition(x, y, z);

      if (playerStateRef.current === 'driving') {
        activeGameplayFocusTarget.x = x;
        activeGameplayFocusTarget.y = y + Math.max(0.9, chassisHeight * 0.45);
        activeGameplayFocusTarget.z = z;
      }
    });
  }, [chassisApi, chassisHeight]);

  useEffect(() => {
    return chassisApi.quaternion.subscribe(([x, y, z, w]) => {
      chassisQuaternionRef.current = [x, y, z, w];
    });
  }, [chassisApi]);

  // Reusable objects for the car camera — allocated once
  const _localCamPos = useMemo(() => new THREE.Vector3(), []);
  const _localLookAt = useMemo(() => new THREE.Vector3(), []);
  const _worldPos = useMemo(() => new THREE.Vector3(), []);
  const _worldQuat = useMemo(() => new THREE.Quaternion(), []);
  const _camTargetPos = useMemo(() => new THREE.Vector3(), []);
  const _camLookAtPos = useMemo(() => new THREE.Vector3(), []);
  const _focusTargetPos = useMemo(() => new THREE.Vector3(), []);
  const _camMatrix = useMemo(() => new THREE.Matrix4(), []);
  const _camTargetQuat = useMemo(() => new THREE.Quaternion(), []);
  const _camUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const _handoffLookAt = useMemo(() => new THREE.Vector3(), []);

  const setPromptIfChanged = (prompt: string | null) => {
    if (lastPrompt.current !== prompt) {
      setInteractPrompt(prompt);
      lastPrompt.current = prompt;
    }
  };

  const setBrakeAll = (value: number) => {
    for (const index of WHEEL_INDICES) {
      vehicleApi.setBrake(value, index);
    }
  };

  const setEngineAll = (value: number) => {
    for (const index of WHEEL_INDICES) {
      vehicleApi.applyEngineForce(value, index);
    }
  };

  const setSteeringFront = (value: number) => {
    for (const index of FRONT_WHEEL_INDICES) {
      vehicleApi.setSteeringValue(value, index);
    }
  };
  const damageRatio = carDamage.total / 100;
  const frontDamage = carDamage.regions.front / 100;
  const rearDamage = carDamage.regions.rear / 100;
  const leftDamage = carDamage.regions.left / 100;
  const rightDamage = carDamage.regions.right / 100;
  const roofDamage = carDamage.regions.roof / 100;
  const baseBodyColor = useMemo(() => {
    if (vehicleType === 'truck') return new THREE.Color('#cc3333');
    if (vehicleType === 'van') return new THREE.Color('#ffffff');
    return new THREE.Color('#88929b');
  }, [vehicleType]);
  const damagedBodyColor = useMemo(() => {
    if (vehicleType === 'truck') return new THREE.Color('#5a1f1f');
    if (vehicleType === 'van') return new THREE.Color('#7d7165');
    return new THREE.Color('#584641');
  }, [vehicleType]);
  const bodyColor = useMemo(
    () => baseBodyColor.clone().lerp(damagedBodyColor, damageRatio).getStyle(),
    [baseBodyColor, damagedBodyColor, damageRatio]
  );
  const scarColor = useMemo(
    () => baseBodyColor.clone().lerp(new THREE.Color('#161616'), Math.min(1, 0.3 + damageRatio * 0.7)).getStyle(),
    [baseBodyColor, damageRatio]
  );
  const shellPosition: [number, number, number] = [
    (rearDamage - frontDamage) * 0.08,
    -roofDamage * 0.06,
    (rightDamage - leftDamage) * 0.06,
  ];
  const shellScale: [number, number, number] = [
    1 - (frontDamage + rearDamage) * 0.04,
    1 - roofDamage * 0.08,
    1 - (leftDamage + rightDamage) * 0.05,
  ];
  const frontLightIntensity = THREE.MathUtils.lerp(5, 1.4, frontDamage);
  const tailLightIntensity = controls.brake ? THREE.MathUtils.lerp(3, 1.5, rearDamage) : 0;

  useFrame((state) => {
    const pos = chassisRef.current?.position;
    if (pos) {
      // The active gameplay focus target is the shared world-space point that
      // non-owning cameras can follow. While driving, keep it near the body of
      // the vehicle instead of at wheel height so camera handoffs have a more
      // sensible focal point.
      if (playerStateRef.current === 'driving') {
        _focusTargetPos.set(pos.x, pos.y + Math.max(0.9, chassisHeight * 0.45), pos.z);
        activeGameplayFocusTarget.x = _focusTargetPos.x;
        activeGameplayFocusTarget.y = _focusTargetPos.y;
        activeGameplayFocusTarget.z = _focusTargetPos.z;
      }
    }

    const isDriving = playerStateRef.current === 'driving';

    if (controls.cameraCyclePressId !== lastCameraCyclePressId.current) {
      lastCameraCyclePressId.current = controls.cameraCyclePressId;
      cycleDrivingCameraMode();
    }

    if (isDriving) {
      const cameraMode = drivingCameraMode;
      const enteredDriving = !wasDriving.current;
      const cameraModeChanged = cameraMode !== lastDrivingCameraMode.current;

      // Restart the easing window both when the player re-enters the vehicle and
      // when they switch driving camera modes. That keeps every mode transition
      // coherent instead of only smoothing the initial handoff into driving.
      if (enteredDriving || cameraModeChanged) {
        cameraTransitionStart.current = performance.now();
        wasDriving.current = true;
        lastDrivingCameraMode.current = cameraMode;
      }

      setPromptIfChanged('Press E to exit vehicle');

      // Camera logic for driving — read the guarded mode from the store so
      // on-foot input cannot silently cycle the vehicle view.
      if (!settings.satelliteView && !settings.freeCamera && chassisRef.current) {
        const chassis = chassisRef.current;

        const modePreset = CAMERA_PRESETS[cameraMode];
        _localCamPos.set(...modePreset.camera);
        _localLookAt.set(...modePreset.lookAt);

        chassis.getWorldPosition(_worldPos);
        chassis.getWorldQuaternion(_worldQuat);

        _camTargetPos.copy(_localCamPos).applyQuaternion(_worldQuat).add(_worldPos);
        _camLookAtPos.copy(_localLookAt).applyQuaternion(_worldQuat).add(_worldPos);

        const now = performance.now();
        const transitionElapsed = cameraTransitionStart.current === null
          ? CAMERA_TRANSITION_DURATION_MS
          : now - cameraTransitionStart.current;
        const transitionAlpha = THREE.MathUtils.clamp(transitionElapsed / CAMERA_TRANSITION_DURATION_MS, 0, 1);
        const easedTransitionAlpha = THREE.MathUtils.smoothstep(transitionAlpha, 0, 1);

        if (isCameraHandoffActive('driving', now)) {
          _handoffLookAt.lerpVectors(cameraHandoffState.focusFrom, _camLookAtPos, easedTransitionAlpha);
          _camMatrix.lookAt(_camTargetPos, _handoffLookAt, _camUp);
          if (transitionAlpha >= 1) {
            clearCameraHandoffMode('driving');
          }
        } else {
          clearCameraHandoffMode('driving');
          _camMatrix.lookAt(_camTargetPos, _camLookAtPos, _camUp);
        }
        _camTargetQuat.setFromRotationMatrix(_camMatrix);

        const entryLerpFactor = cameraMode === 3 ? 0.08 : 0.03;
        const steadyLerpFactor = cameraMode === 3 ? 0.24 : 0.15;
        const lerpFactor = THREE.MathUtils.lerp(entryLerpFactor, steadyLerpFactor, easedTransitionAlpha);

        state.camera.position.lerp(_camTargetPos, lerpFactor);
        state.camera.quaternion.slerp(_camTargetQuat, lerpFactor);
      }
    } else {
      wasDriving.current = false;
      setPromptIfChanged(null);
    }
  });

  useFrame(() => {
    const { forward, backward, left, right, brake, reset } = controls;

    if (controls.interactPressId !== lastInteractPressId.current) {
      lastInteractPressId.current = controls.interactPressId;

      if (playerStateRef.current === 'driving') {
        const now = performance.now();
        if (
          now - drivingEnteredAt.current < EXIT_INTERACT_COOLDOWN_MS ||
          now < interactionHandoffState.lockUntil
        ) {
          return;
        }

        const [carX, carY, carZ] = chassisPositionRef.current;
        const [qx, qy, qz, qw] = chassisQuaternionRef.current;
        if (Number.isFinite(carX) && Number.isFinite(carY) && Number.isFinite(carZ)) {
          _worldPos.set(carX, carY, carZ);
          _worldQuat.set(qx, qy, qz, qw);

          _exitRight.set(1, 0, 0).applyQuaternion(_worldQuat);
          _exitRight.y = 0;
          if (_exitRight.lengthSq() < 0.0001) {
            _exitRight.set(1, 0, 0);
          } else {
            _exitRight.normalize();
          }

          _exitForward.set(0, 0, -1).applyQuaternion(_worldQuat);
          _exitForward.y = 0;
          if (_exitForward.lengthSq() < 0.0001) {
            _exitForward.set(0, 0, -1);
          } else {
            _exitForward.normalize();
          }

          const lateralExitDistance = chassisWidth / 2 + wheelWidth + 1.05;
          _exitLeftCandidate.copy(_worldPos)
            .addScaledVector(_exitRight, -lateralExitDistance)
            .addScaledVector(_exitForward, 0.45);
          _exitRightCandidate.copy(_worldPos)
            .addScaledVector(_exitRight, lateralExitDistance)
            .addScaledVector(_exitForward, 0.45);

          _exitSpawnPosition.copy(_exitLeftCandidate);
          const groundY = carY + wheelY - wheelRadius;
          const spawnY = Math.max(groundY + 0.55, 0.55);
          const exitFacingYaw = Math.atan2(_exitForward.x, _exitForward.z);

          interactionHandoffState.lockUntil = now + INTERACT_HANDOFF_COOLDOWN_MS;
          interactionHandoffState.exitFacingYaw = exitFacingYaw;
          cameraHandoffState.active = true;
          cameraHandoffState.mode = 'walking';
          cameraHandoffState.expiresAt = now + CAMERA_HANDOFF_TIMEOUT_MS;
          cameraHandoffState.focusFrom.set(
            activeGameplayFocusTarget.x,
            activeGameplayFocusTarget.y,
            activeGameplayFocusTarget.z,
          );
          activeGameplayFocusTarget.x = _exitSpawnPosition.x;
          activeGameplayFocusTarget.y = spawnY + 1.1;
          activeGameplayFocusTarget.z = _exitSpawnPosition.z;
          useGameStore.getState().exitVehicleTo([_exitSpawnPosition.x, spawnY, _exitSpawnPosition.z]);
          setPromptIfChanged(null);
        }
      }
    }

    if (playerStateRef.current !== 'driving') {
      if (lastDrivingState.current) {
        setBrakeAll(maxBrake);
        setEngineAll(0);
        setSteeringFront(0);
        lastEngineForce.current = 0;
        lastSteering.current = 0;
        lastBrakeForce.current = maxBrake;
        lastDrivingState.current = false;
      }
      return;
    }
    lastDrivingState.current = true;

    if (reset) {
      chassisApi.position.set(...CAR_SPAWN_POSITION);
      chassisApi.velocity?.set(0, 0, 0);
      chassisApi.angularVelocity?.set(0, 0, 0);
      chassisApi.rotation.set(0, 0, 0);
      syncSharedCarPosition(...CAR_SPAWN_POSITION);
      activeGameplayFocusTarget.x = CAR_SPAWN_POSITION[0];
      activeGameplayFocusTarget.y = CAR_SPAWN_POSITION[1] + Math.max(0.9, chassisHeight * 0.45);
      activeGameplayFocusTarget.z = CAR_SPAWN_POSITION[2];
    }

    const force = forward ? engineForce * engineMultiplier : backward ? -engineForce * engineMultiplier : 0;
    if (force !== lastEngineForce.current) {
      setEngineAll(force);
      lastEngineForce.current = force;
    }

    const steering = left ? steeringValue : right ? -steeringValue : 0;
    if (steering !== lastSteering.current) {
      setSteeringFront(steering);
      lastSteering.current = steering;
    }

    const brakeForce = brake ? maxBrake : 0;
    if (brakeForce !== lastBrakeForce.current) {
      setBrakeAll(brakeForce);
      lastBrakeForce.current = brakeForce;
    }
  });

  // Vehicle Geometries
  const { bodyGeom, frontRearWindowGeom, sideWindowGeom } = useMemo(() => {
    const extrudeSettings = { depth: chassisWidth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };
    
    const bodyShape = new THREE.Shape();
    const frWindowShape = new THREE.Shape();
    const sideWindowShape = new THREE.Shape();

    if (vehicleType === 'car') {
      // Main Body Profile (Positive X is Front)
      bodyShape.moveTo(-2.2, -0.2); // Rear bottom
      bodyShape.lineTo(-2.2, 0.0); // Rear bumper top
      bodyShape.lineTo(-2.1, 0.1); // Rear lip
      bodyShape.lineTo(-1.8, 0.15); // Base of fastback
      bodyShape.lineTo(-0.6, 0.5); // Rear of roof
      bodyShape.lineTo(0.2, 0.5); // Top of windshield
      bodyShape.lineTo(0.8, 0.15); // Base of windshield
      bodyShape.lineTo(2.1, 0.1); // Hood nose
      bodyShape.lineTo(2.2, 0.0); // Front bumper top
      bodyShape.lineTo(2.2, -0.2); // Front bottom
      bodyShape.lineTo(-2.2, -0.2); // Back to rear bottom

      // Front/Rear Windows
      frWindowShape.moveTo(-1.85, 0.15); 
      frWindowShape.lineTo(-0.55, 0.52); 
      frWindowShape.lineTo(0.15, 0.52); 
      frWindowShape.lineTo(0.9, 0.15); 
      frWindowShape.lineTo(-1.85, 0.15);
      
      // Side Windows
      sideWindowShape.moveTo(-1.6, 0.18);
      sideWindowShape.lineTo(-0.5, 0.45);
      sideWindowShape.lineTo(0.1, 0.45);
      sideWindowShape.lineTo(0.7, 0.18);
      sideWindowShape.lineTo(-1.6, 0.18);
    } else if (vehicleType === 'van') {
      // Van Profile
      bodyShape.moveTo(-2.2, -0.2);
      bodyShape.lineTo(-2.2, 1.2); // Flat back
      bodyShape.lineTo(0.5, 1.2); // Flat roof
      bodyShape.lineTo(1.2, 0.4); // Windshield slope
      bodyShape.lineTo(2.2, 0.2); // Hood
      bodyShape.lineTo(2.2, -0.2);
      bodyShape.lineTo(-2.2, -0.2);

      frWindowShape.moveTo(0.55, 1.15);
      frWindowShape.lineTo(1.15, 0.45);
      frWindowShape.lineTo(1.2, 0.45);
      frWindowShape.lineTo(0.6, 1.15);
      frWindowShape.lineTo(0.55, 1.15);

      sideWindowShape.moveTo(-2.0, 0.4);
      sideWindowShape.lineTo(-2.0, 1.0);
      sideWindowShape.lineTo(0.4, 1.0);
      sideWindowShape.lineTo(1.0, 0.4);
      sideWindowShape.lineTo(-2.0, 0.4);
    } else if (vehicleType === 'truck') {
      // Truck Profile
      bodyShape.moveTo(-2.2, -0.2);
      bodyShape.lineTo(-2.2, 1.5); // Box back
      bodyShape.lineTo(0.0, 1.5); // Box roof
      bodyShape.lineTo(0.0, 0.0); // Box front
      bodyShape.lineTo(0.2, 0.0); // Cab gap
      bodyShape.lineTo(0.2, 1.0); // Cab back
      bodyShape.lineTo(1.0, 1.0); // Cab roof
      bodyShape.lineTo(1.5, 0.4); // Windshield
      bodyShape.lineTo(2.2, 0.4); // Hood
      bodyShape.lineTo(2.2, -0.2);
      bodyShape.lineTo(-2.2, -0.2);

      frWindowShape.moveTo(1.05, 0.95);
      frWindowShape.lineTo(1.45, 0.45);
      frWindowShape.lineTo(1.5, 0.45);
      frWindowShape.lineTo(1.1, 0.95);
      frWindowShape.lineTo(1.05, 0.95);

      sideWindowShape.moveTo(0.3, 0.4);
      sideWindowShape.lineTo(0.3, 0.9);
      sideWindowShape.lineTo(0.9, 0.9);
      sideWindowShape.lineTo(1.4, 0.4);
      sideWindowShape.lineTo(0.3, 0.4);
    }

    const bGeom = new THREE.ExtrudeGeometry(bodyShape, extrudeSettings);
    bGeom.center();

    const frGeom = new THREE.ExtrudeGeometry(frWindowShape, { ...extrudeSettings, depth: chassisWidth - 0.1, bevelEnabled: false });
    frGeom.center();

    const sideGeom = new THREE.ExtrudeGeometry(sideWindowShape, { ...extrudeSettings, depth: chassisWidth + 0.05, bevelEnabled: false });
    sideGeom.center();

    return { bodyGeom: bGeom, frontRearWindowGeom: frGeom, sideWindowGeom: sideGeom };
  }, [chassisWidth, vehicleType]);

  const headlightTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(10, 0.05, 0);
    return o;
  }, []);

  return (
    <group ref={vehicle}>
      <group ref={chassisRef}>
        {/* Saab 900 Body Group - Rotated so Positive X (Front) points to Negative Z */}
        <group rotation={[0, Math.PI / 2, 0]} position={[0, vehicleType === 'truck' ? -0.65 : vehicleType === 'van' ? -0.5 : -0.15, 0]}>
          <group position={shellPosition} scale={shellScale}>
            {/* Main Silver Body */}
            <mesh geometry={bodyGeom} castShadow receiveShadow>
              <meshStandardMaterial
                color={bodyColor}
                roughness={THREE.MathUtils.lerp(0.3, 0.7, damageRatio)}
                metalness={THREE.MathUtils.lerp(0.7, 0.35, damageRatio)}
              />
            </mesh>

            {/* Front and Rear Windows */}
            <mesh geometry={frontRearWindowGeom}>
              <meshStandardMaterial color="#0a0a0a" roughness={0.1} metalness={0.9} />
            </mesh>

            {/* Side Windows */}
            <mesh geometry={sideWindowGeom}>
              <meshStandardMaterial color="#0a0a0a" roughness={0.1} metalness={0.9} />
            </mesh>
          </group>

          {/* Front Bumper (Black Plastic) */}
          <mesh
            position={[2.15 - frontDamage * 0.18, -0.1 - frontDamage * 0.04, 0]}
            scale={[1 - frontDamage * 0.55, 1 - frontDamage * 0.2, 1 + frontDamage * 0.08]}
            rotation={[0, 0, frontDamage * 0.08]}
          >
            <boxGeometry args={[0.2, 0.2, chassisWidth]} />
            <meshStandardMaterial color="#111111" roughness={0.8} />
          </mesh>

          {/* Rear Bumper (Black Plastic) */}
          <mesh
            position={[-2.15 + rearDamage * 0.18, -0.1 - rearDamage * 0.04, 0]}
            scale={[1 - rearDamage * 0.55, 1 - rearDamage * 0.2, 1 + rearDamage * 0.08]}
            rotation={[0, 0, -rearDamage * 0.08]}
          >
            <boxGeometry args={[0.2, 0.2, chassisWidth]} />
            <meshStandardMaterial color="#111111" roughness={0.8} />
          </mesh>

          {/* Grille */}
          <mesh
            position={[2.22 - frontDamage * 0.16, 0.05 - frontDamage * 0.05, 0]}
            scale={[1 - frontDamage * 0.5, 1, 1 + (leftDamage + rightDamage) * 0.05]}
          >
            <boxGeometry args={[0.05, 0.15, 0.6]} />
            <meshStandardMaterial color="#111111" roughness={0.5} />
          </mesh>

          {/* Headlights */}
          <mesh
            position={[2.21 - frontDamage * 0.18, 0.05 - frontDamage * 0.04, 0.5 + rightDamage * 0.06]}
            scale={[1 - frontDamage * 0.45, 1, 1]}
            rotation={[0, 0, rightDamage * 0.12]}
          >
            <boxGeometry args={[0.05, 0.15, 0.3]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={frontLightIntensity * (1 - rightDamage * 0.35)}
              transparent
              opacity={1 - frontDamage * 0.3}
            />
          </mesh>
          <mesh
            position={[2.21 - frontDamage * 0.18, 0.05 - frontDamage * 0.04, -0.5 - leftDamage * 0.06]}
            scale={[1 - frontDamage * 0.45, 1, 1]}
            rotation={[0, 0, -leftDamage * 0.12]}
          >
            <boxGeometry args={[0.05, 0.15, 0.3]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={frontLightIntensity * (1 - leftDamage * 0.35)}
              transparent
              opacity={1 - frontDamage * 0.3}
            />
          </mesh>

          {/* Headlights always on */}
          <primitive object={headlightTarget} />
          <spotLight
            position={[2.3, 0.05, 0.5]}
            angle={0.5}
            penumbra={0.5}
            intensity={100}
            distance={50}
            castShadow
            target={headlightTarget}
          />
          <spotLight
            position={[2.3, 0.05, -0.5]}
            angle={0.5}
            penumbra={0.5}
            intensity={100}
            distance={50}
            castShadow
            target={headlightTarget}
          />

          {/* Taillights */}
          <mesh
            position={[-2.21 + rearDamage * 0.18, 0.05 - rearDamage * 0.04, 0.6 + rightDamage * 0.05]}
            scale={[1 - rearDamage * 0.4, 1, 1]}
            rotation={[0, 0, rightDamage * 0.08]}
          >
            <boxGeometry args={[0.05, 0.15, 0.3]} />
            <meshStandardMaterial
              color="#ff0000"
              emissive="#ff0000"
              emissiveIntensity={tailLightIntensity * (1 - rightDamage * 0.25)}
              transparent
              opacity={1 - rearDamage * 0.25}
            />
          </mesh>
          <mesh
            position={[-2.21 + rearDamage * 0.18, 0.05 - rearDamage * 0.04, -0.6 - leftDamage * 0.05]}
            scale={[1 - rearDamage * 0.4, 1, 1]}
            rotation={[0, 0, -leftDamage * 0.08]}
          >
            <boxGeometry args={[0.05, 0.15, 0.3]} />
            <meshStandardMaterial
              color="#ff0000"
              emissive="#ff0000"
              emissiveIntensity={tailLightIntensity * (1 - leftDamage * 0.25)}
              transparent
              opacity={1 - rearDamage * 0.25}
            />
          </mesh>

          {/* Brake lights - on when braking */}
          {controls.brake && (
            <>
              <pointLight position={[-2.3, 0.05, 0.6]} intensity={5} distance={3} color="#ff0000" />
              <pointLight position={[-2.3, 0.05, -0.6]} intensity={5} distance={3} color="#ff0000" />
            </>
          )}

          <mesh position={[1.55 - frontDamage * 0.18, 0.2 - frontDamage * 0.02, 0]} rotation={[0, 0, frontDamage * 0.06]}>
            <boxGeometry args={[0.8 + frontDamage * 0.25, 0.28 + frontDamage * 0.15, chassisWidth * 0.65]} />
            <meshStandardMaterial color={scarColor} transparent opacity={frontDamage * 0.55} roughness={0.95} />
          </mesh>

          <mesh position={[-1.55 + rearDamage * 0.18, 0.2 - rearDamage * 0.02, 0]} rotation={[0, 0, -rearDamage * 0.06]}>
            <boxGeometry args={[0.8 + rearDamage * 0.25, 0.28 + rearDamage * 0.15, chassisWidth * 0.65]} />
            <meshStandardMaterial color={scarColor} transparent opacity={rearDamage * 0.5} roughness={0.95} />
          </mesh>

          <mesh position={[0, 0.15, chassisWidth / 2 + 0.02]} rotation={[0.1, 0, -rightDamage * 0.08]}>
            <boxGeometry args={[2.4, 0.5 + rightDamage * 0.2, 0.04]} />
            <meshStandardMaterial color={scarColor} transparent opacity={rightDamage * 0.45} roughness={1} />
          </mesh>

          <mesh position={[0, 0.15, -chassisWidth / 2 - 0.02]} rotation={[-0.1, 0, leftDamage * 0.08]}>
            <boxGeometry args={[2.4, 0.5 + leftDamage * 0.2, 0.04]} />
            <meshStandardMaterial color={scarColor} transparent opacity={leftDamage * 0.45} roughness={1} />
          </mesh>

          <mesh position={[0, 0.75, 0]} rotation={[roofDamage * 0.08, 0, 0]}>
            <boxGeometry args={[1.8, 0.04, chassisWidth * 0.8]} />
            <meshStandardMaterial color={scarColor} transparent opacity={roofDamage * 0.4} roughness={1} />
          </mesh>
         </group>
      </group>
      {wheelRefs.map((ref, index) => (
        <Wheel
          key={index}
          ref={ref}
          radius={wheelRadius}
          width={wheelWidth}
          leftSide={index % 2 === 0}
          position={wheelPositions[index]}
        />
      ))}
    </group>
  );
}

const Wheel = React.forwardRef(({ radius, width, leftSide, ...props }: any, ref: any) => {
  useSphere(() => ({
    mass: 1,
    type: 'Kinematic',
    collisionFilterGroup: 0,
    args: [radius],
    ...props,
  }), ref);

  return (
    <group ref={ref}>
      <group rotation={[0, 0, leftSide ? Math.PI / 2 : -Math.PI / 2]}>
        {/* Tire */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius, width, 16]} />
          <meshStandardMaterial color="#111111" roughness={0.9} metalness={0.1} />
        </mesh>
        {/* Saab Aero-style 3-spoke Rim approximation */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[radius * 0.65, radius * 0.65, width * 1.05, 8]} />
          <meshStandardMaterial color="#dddddd" roughness={0.2} metalness={0.9} />
        </mesh>
        {/* Hubcap center */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[radius * 0.2, radius * 0.2, width * 1.1, 8]} />
          <meshStandardMaterial color="#111111" roughness={0.5} metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
});

// Reusable scratch vectors — allocated once, reused every frame.
const _arrowWorldPos = new THREE.Vector3();


