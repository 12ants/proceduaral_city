import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useSphere } from '@react-three/cannon';
import * as THREE from 'three';
import { useControls as useKeyboard } from '../hooks/useControls';
import { useGameStore, globalCarPosition } from '../store';
import {
  activeGameplayFocusTarget,
  cameraHandoffState,
  interactionHandoffState,
  clearCameraHandoffMode,
  INTERACT_HANDOFF_COOLDOWN_MS,
  CAMERA_HANDOFF_TIMEOUT_MS,
} from './Car';

// ---------------------------------------------------------------------------
// Module-level reusable objects — allocated once, mutated each frame
// ---------------------------------------------------------------------------
const _playerPos   = new THREE.Vector3();
const _carPos      = new THREE.Vector3();
const _moveInput   = new THREE.Vector3();
const _camOffset   = new THREE.Vector3();
const _camTarget   = new THREE.Vector3();
const _lookAt      = new THREE.Vector3();
const _lookMat     = new THREE.Matrix4();
const _targetQuat  = new THREE.Quaternion();
const _transitionLookAt = new THREE.Vector3();
const _up          = new THREE.Vector3(0, 1, 0);
const _playerQuat   = new THREE.Quaternion();
const _camYawEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _contactNormal = new THREE.Vector3();
const _cameraToPlayer = new THREE.Vector3();

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const WALK_SPEED        = 14;
const SPRINT_SPEED      = 24;
const AIR_CONTROL       = 0.6;
const CAMERA_DIST       = 6.5;  // default metres behind player
const CAMERA_MIN_DIST   = 4.5;
const CAMERA_MAX_DIST   = 22;
const CAMERA_HANDOFF_MAX_DIST = CAMERA_MAX_DIST;
const CAMERA_HEIGHT     = 1.8;  // metres above player centre
const CHASE_CAMERA_PITCH = 0.32;
const CHASE_CAMERA_YAW_SHARPNESS = 9;
const CHASE_CAMERA_PITCH_SHARPNESS = 10;
const CHASE_CAMERA_DISTANCE_SHARPNESS = 9;
const PLAYER_TURN_SPEED = 2.8;
const PLAYER_TURN_SPEED_IDLE = 2.2;
const PLAYER_REVERSE_SPEED_FACTOR = 0.58;
const INTERACT_RANGE    = 5;
const JUMP_VELOCITY     = 7;
const COYOTE_TIME_MS    = 140;
const WALK_CAMERA_TRANSITION_DURATION_MS = 550;
const ENTER_INTERACT_COOLDOWN_MS = 180;
const PLAYER_POSITION_SYNC_INTERVAL_MS = 220;
const PLAYER_POSITION_SYNC_EPSILON_SQ = 0.12;
type OnFootCameraMode = 0 | 1 | 2;
const ON_FOOT_CAMERA_DISTANCES = [CAMERA_DIST, 9.8, CAMERA_MAX_DIST] as const;
const ON_FOOT_CAMERA_PITCHES = [CHASE_CAMERA_PITCH, 0.42, 1.08] as const;
const ON_FOOT_CAMERA_HEIGHTS = [CAMERA_HEIGHT, 3.1, CAMERA_HEIGHT] as const;

const isWalkingHandoffActive = (now: number) => (
  cameraHandoffState.active &&
  cameraHandoffState.mode === 'walking' &&
  now <= cameraHandoffState.expiresAt
);

// ---------------------------------------------------------------------------
// CharacterModel
// Reads live values from refs so useFrame always gets up-to-date state
// without triggering React re-renders.
// ---------------------------------------------------------------------------
function CharacterModel({
  facingRef,   // world-space Y angle the character body should face
  speedRef,    // horizontal speed magnitude
  vyRef,       // vertical velocity (for jump detection)
}: {
  facingRef: React.RefObject<number>;
  speedRef:  React.RefObject<number>;
  vyRef:     React.RefObject<number>;
}) {
  const rootRef     = useRef<THREE.Group>(null);
  const torsoRef    = useRef<THREE.Group>(null);
  const headRef     = useRef<THREE.Mesh>(null);
  const leftLegRef  = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef  = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const animationTime = useRef(0);

  useFrame((_, delta) => {
    if (!rootRef.current || !torsoRef.current || !leftLegRef.current ||
        !rightLegRef.current || !leftArmRef.current || !rightArmRef.current) return;

    animationTime.current += delta;

    const facing = facingRef.current ?? 0;
    const speed  = speedRef.current  ?? 0;
    const vy     = vyRef.current     ?? 0;

    // ── Smooth body yaw (shortest-arc interpolation) ──────────────────────
    let dyaw = facing - rootRef.current.rotation.y;
    while (dyaw >  Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    rootRef.current.rotation.y += dyaw * 0.2;

    // ── Animation ─────────────────────────────────────────────────────────
    const t = animationTime.current;
    const isAirborne = vy > 1.5 || vy < -1.5;

    if (isAirborne) {
      // jump / fall pose
      leftLegRef.current.rotation.x  = THREE.MathUtils.lerp(leftLegRef.current.rotation.x,  -0.6, 0.2);
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x,  0.3, 0.2);
      leftArmRef.current.rotation.x  = THREE.MathUtils.lerp(leftArmRef.current.rotation.x,  -1.2, 0.2);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -1.2, 0.2);
      torsoRef.current.rotation.x    = THREE.MathUtils.lerp(torsoRef.current.rotation.x, 0.15, 0.15);
    } else if (speed > 0.5) {
      // walk / run cycle
      const cycleRate = speed > WALK_SPEED * 0.8 ? 14 : 9; // faster arms/legs when sprinting
      const swing     = Math.sin(t * cycleRate) * Math.min(speed / WALK_SPEED, 1.3) * 0.55;
      leftLegRef.current.rotation.x  = swing;
      rightLegRef.current.rotation.x = -swing;
      leftArmRef.current.rotation.x  = -swing * 0.7;
      rightArmRef.current.rotation.x =  swing * 0.7;
      // subtle body bob
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(
        torsoRef.current.rotation.x,
        Math.abs(Math.sin(t * cycleRate)) * 0.04,
        0.15,
      );
    } else {
      // idle breath
      const breathe = Math.sin(t * 1.8) * 0.02;
      leftLegRef.current.rotation.x  = THREE.MathUtils.lerp(leftLegRef.current.rotation.x,  0, 0.1);
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.1);
      leftArmRef.current.rotation.x  = THREE.MathUtils.lerp(leftArmRef.current.rotation.x,  0.1, 0.1);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.1, 0.1);
      torsoRef.current.rotation.x    = THREE.MathUtils.lerp(torsoRef.current.rotation.x, breathe, 0.1);
    }
  });

  // ── Geometry ──────────────────────────────────────────────────────────────
  // Cute, small, round character (chibi style)
  // Root sits at physics sphere centre (y=0 relative to mesh).
  // Scale down to match 0.5 physics radius (total height ~0.6m)
  const s = 0.55;
  return (
    <group ref={rootRef} position={[0, 0.1, 0]} scale={[s, s, s]}>
      {/* ── Legs (short and chunky) ────────────────────────────── */}
      <group ref={leftLegRef} position={[0.14, 0, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.32, 12]} />
          <meshStandardMaterial color="#1a237e" roughness={0.8} />
        </mesh>
        {/* shoe */}
        <mesh position={[0, -0.38, 0.04]} castShadow>
          <boxGeometry args={[0.18, 0.1, 0.24]} />
          <meshStandardMaterial color="#111" roughness={0.9} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[-0.14, 0, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.32, 12]} />
          <meshStandardMaterial color="#1a237e" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.38, 0.04]} castShadow>
          <boxGeometry args={[0.18, 0.1, 0.24]} />
          <meshStandardMaterial color="#111" roughness={0.9} />
        </mesh>
      </group>

      {/* ── Torso (round and small) ──────────────────────────────────── */}
      <group ref={torsoRef} position={[0, 0.08, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.24, 0.22, 0.36, 16]} />
          <meshStandardMaterial color="#e57373" roughness={0.7} metalness={0.05} />
        </mesh>

        {/* collar / neck */}
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.08, 12]} />
          <meshStandardMaterial color="#f5c5a3" roughness={0.8} />
        </mesh>

        {/* ── Head (big and round) ───────────────────────────────────── */}
        <mesh ref={headRef} position={[0, 0.48, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.32, 16]} />
          <meshStandardMaterial color="#f5c5a3" roughness={0.7} />
          {/* eyes (cute, wide apart) */}
          <mesh position={[ 0.12,  0.04, 0.18]}>
            <boxGeometry args={[0.07, 0.09, 0.03]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[-0.12,  0.04, 0.18]}>
            <boxGeometry args={[0.07, 0.09, 0.03]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          {/* blush marks */}
          <mesh position={[ 0.18, -0.02, 0.18]}>
            <boxGeometry args={[0.05, 0.03, 0.02]} />
            <meshStandardMaterial color="#ffb6c1" />
          </mesh>
          <mesh position={[-0.18, -0.02, 0.18]}>
            <boxGeometry args={[0.05, 0.03, 0.02]} />
            <meshStandardMaterial color="#ffb6c1" />
          </mesh>
          {/* hair (pompadour style) */}
          <mesh position={[0, 0.14, -0.04]}>
            <boxGeometry args={[0.32, 0.12, 0.28]} />
            <meshStandardMaterial color="#4a2c0a" roughness={1} />
          </mesh>
          {/* ears */}
          <mesh position={[ 0.26, 0, 0]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.06, 0.12, 0.05]} />
            <meshStandardMaterial color="#f5c5a3" roughness={0.8} />
          </mesh>
          <mesh position={[-0.26, 0, 0]} rotation={[0, 0, -0.3]}>
            <boxGeometry args={[0.06, 0.12, 0.05]} />
            <meshStandardMaterial color="#f5c5a3" roughness={0.8} />
          </mesh>
        </mesh>

        {/* ── Arms (short and stubby) ────────────────────────────────── */}
        <group ref={leftArmRef} position={[0.28, 0.1, 0]}>
          <mesh position={[0.04, -0.1, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.18, 10]} />
            <meshStandardMaterial color="#e57373" roughness={0.7} metalness={0.05} />
          </mesh>
          <mesh position={[0.04, -0.22, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.12, 10]} />
            <meshStandardMaterial color="#f5c5a3" roughness={0.8} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[-0.28, 0.1, 0]}>
          <mesh position={[-0.04, -0.1, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.18, 10]} />
            <meshStandardMaterial color="#e57373" roughness={0.7} metalness={0.05} />
          </mesh>
          <mesh position={[-0.04, -0.22, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.12, 10]} />
            <meshStandardMaterial color="#f5c5a3" roughness={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------
export function Player() {
  const playerState    = useGameStore(s => s.playerState);
  const enterVehicle = useGameStore(s => s.enterVehicle);
  const setPlayerPosition = useGameStore(s => s.setPlayerPosition);
  const setInteractPrompt = useGameStore(s => s.setInteractPrompt);
  const settings = useGameStore(s => s.settings);
  const initialPlayerPosition = useRef(useGameStore.getState().playerPosition);

  const lastGroundedAt = useRef(0);

  // ── Physics ───────────────────────────────────────────────────────────────
  const meshRef = useRef<THREE.Mesh>(null);
  const [, api] = useSphere(() => ({
    mass: 70,
    type: 'Dynamic',
    position: initialPlayerPosition.current,
    args: [0.35],
    fixedRotation: true,
    linearDamping: 0.2,
    angularDamping: 1,
    allowSleep: false,
    onCollide: (e) => {
      // Contact normals point away from the support surface. Recording the last
      // upward-facing contact gives us a much more reliable grounded signal than
      // checking |vy|, which fails on slopes, small bumps, and the landing frame.
      _contactNormal.fromArray(e.contact.contactNormal as [number, number, number]);
      const now = performance.now();
      if (_contactNormal.y > 0.35 && velocityRef.current[1] <= 1.5) {
        lastGroundedAt.current = now;
        if (now - lastJumpAt.current > 120) {
          jumpConsumed.current = false;
        }
      }
    },
  }), meshRef);

  // ── Live state refs (never cause re-renders, safe to read in useFrame) ────
  const controls              = useKeyboard();
  const velocityRef           = useRef<number[]>([0, 0, 0]);
  const playerStateRef        = useRef(playerState);
  const lastPrompt            = useRef<string | null>(null);
  const wasWalking            = useRef(false);
  const lastInteractPressId   = useRef(controls.interactPressId);
  const lastJumpPressId       = useRef(controls.jumpPressId);
  const lastCameraCyclePressId = useRef(controls.cameraCyclePressId);
  const jumpConsumed          = useRef(false);
  const lastJumpAt            = useRef(0);
  const cameraTransitionStart = useRef<number | null>(null);
  const walkingEnteredAt      = useRef(playerState === 'walking' ? performance.now() : 0);
  const lastPublishedAt       = useRef(0);
  const lastPublishedPos      = useRef<[number, number, number]>([
    initialPlayerPosition.current[0],
    initialPlayerPosition.current[1],
    initialPlayerPosition.current[2],
  ]);

  // Camera-specific refs
  const camYaw             = useRef(0);   // horizontal orbit angle around player
  const camPitch           = useRef(0.3); // vertical orbit angle (radians, clamped)
  const camDistance        = useRef(CAMERA_DIST);
  const onFootCameraMode   = useRef<OnFootCameraMode>(0);
  const handoffDistanceFrom = useRef<number | null>(null);
  // CharacterModel animation refs
  const facingRef = useRef(0);   // world Y angle the body should face
  const speedRef  = useRef(0);
  const vyRef     = useRef(0);

  const setPromptIfChanged = (prompt: string | null) => {
    if (lastPrompt.current !== prompt) {
      setInteractPrompt(prompt);
      lastPrompt.current = prompt;
    }
  };

  const publishPlayerPositionIfNeeded = (now: number) => {
    const px = lastPublishedPos.current[0];
    const py = lastPublishedPos.current[1];
    const pz = lastPublishedPos.current[2];
    const dx = _playerPos.x - px;
    const dy = _playerPos.y - py;
    const dz = _playerPos.z - pz;
    if (
      now - lastPublishedAt.current >= PLAYER_POSITION_SYNC_INTERVAL_MS ||
      dx * dx + dy * dy + dz * dz >= PLAYER_POSITION_SYNC_EPSILON_SQ
    ) {
      const syncedPosition: [number, number, number] = [_playerPos.x, _playerPos.y, _playerPos.z];
      setPlayerPosition(syncedPosition);
      lastPublishedPos.current = syncedPosition;
      lastPublishedAt.current = now;
    }
  };

  const handleInteractPress = (now: number, distToCar: number) => {
    const canEnterVehicle = (
      now - walkingEnteredAt.current >= ENTER_INTERACT_COOLDOWN_MS &&
      now >= interactionHandoffState.lockUntil
    );

    if (!canEnterVehicle || distToCar >= INTERACT_RANGE) {
      return;
    }

    interactionHandoffState.lockUntil = now + INTERACT_HANDOFF_COOLDOWN_MS;
    cameraHandoffState.active = true;
    cameraHandoffState.mode = 'driving';
    cameraHandoffState.expiresAt = now + CAMERA_HANDOFF_TIMEOUT_MS;
    cameraHandoffState.focusFrom.set(_playerPos.x, _playerPos.y + 1.0, _playerPos.z);
    enterVehicle();
    setPromptIfChanged(null);
  };

  // Sync playerState to ref so useFrame never reads stale React state
  useEffect(() => {
    playerStateRef.current = playerState;
    if (playerState === 'walking') {
      walkingEnteredAt.current = performance.now();
    }
  }, [playerState]);

  // ── Subscribe to physics velocity ─────────────────────────────────────────
  useEffect(() => {
    return api.velocity.subscribe(v => { velocityRef.current = v; });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Teleport body when state/spawn changes ────────────────────────────────
  useEffect(() => {
    if (playerState === 'walking') {
      const spawnPosition = useGameStore.getState().playerPosition;
      api.position.set(spawnPosition[0], spawnPosition[1], spawnPosition[2]);
      api.velocity.set(0, 0, 0);
      api.angularVelocity.set(0, 0, 0);
      meshRef.current?.position.set(spawnPosition[0], spawnPosition[1], spawnPosition[2]);
      lastGroundedAt.current = performance.now();
      jumpConsumed.current = false;
      lastJumpAt.current = 0;
      lastJumpPressId.current = controls.jumpPressId;
      lastInteractPressId.current = controls.interactPressId;
      lastCameraCyclePressId.current = controls.cameraCyclePressId;
      onFootCameraMode.current = 0;
      camPitch.current = CHASE_CAMERA_PITCH;
      camDistance.current = CAMERA_DIST;
      handoffDistanceFrom.current = null;
      const exitFacingYaw = interactionHandoffState.exitFacingYaw;
      if (exitFacingYaw !== null) {
        facingRef.current = exitFacingYaw;
        camYaw.current = exitFacingYaw - Math.PI;
        interactionHandoffState.exitFacingYaw = null;
      }
      activeGameplayFocusTarget.x = spawnPosition[0];
      activeGameplayFocusTarget.y = spawnPosition[1] + 1.1;
      activeGameplayFocusTarget.z = spawnPosition[2];
      lastPublishedPos.current = [spawnPosition[0], spawnPosition[1], spawnPosition[2]];
      lastPublishedAt.current = performance.now();
    } else {
      api.position.set(0, -500, 0); // park far below world
      api.velocity.set(0, 0, 0);
      api.angularVelocity.set(0, 0, 0);
      meshRef.current?.position.set(0, -500, 0);
      jumpConsumed.current = false;
      lastJumpAt.current = 0;
      setPromptIfChanged(null);
    }
  }, [playerState]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Per-frame update ──────────────────────────────────────────────────────
  useFrame((state, delta) => {
    const isWalking = playerStateRef.current === 'walking';

    if (!isWalking) {
      wasWalking.current = false;
      cameraTransitionStart.current = null;
      // Keep physics body frozen while in the car
      api.velocity.set(0, 0, 0);
      velocityRef.current = [0, 0, 0];
      speedRef.current    = 0;
      vyRef.current       = 0;
      return;
    }

    // Initialise camera orbit from the live render camera on the first walking
    // frame so exiting the vehicle preserves both horizontal aim and vertical
    // framing. The previous code only seeded yaw, which left pitch at its
    // default value and caused a visible vertical snap on exit.
    if (!wasWalking.current) {
      if (!meshRef.current) { wasWalking.current = true; }
      else {
        meshRef.current.getWorldPosition(_playerPos);
        _cameraToPlayer.set(
          state.camera.position.x - _playerPos.x,
          state.camera.position.y - _playerPos.y - CAMERA_HEIGHT,
          state.camera.position.z - _playerPos.z,
        );

        // Yaw comes from the horizontal orbit vector around the player.
        const horizontalDistance = Math.hypot(_cameraToPlayer.x, _cameraToPlayer.z);
        if (horizontalDistance > 0.1) {
          camYaw.current = Math.atan2(_cameraToPlayer.x, _cameraToPlayer.z);
        }

        facingRef.current = camYaw.current + Math.PI;
        camPitch.current = CHASE_CAMERA_PITCH;
        camDistance.current = CAMERA_DIST;
        handoffDistanceFrom.current = null;
        cameraTransitionStart.current = performance.now();
        wasWalking.current = true;
      }
    }

    const { forward, backward, left, right, sprint } = controls;

    if (!meshRef.current) return;
    meshRef.current.getWorldPosition(_playerPos);
    if (_playerPos.y < -50) return; // still teleporting

    // Update the shared gameplay focus target from the player's upper body while
    // walking so cameras outside this component, like satellite view, track the
    // active actor instead of staying locked to the parked vehicle.
    activeGameplayFocusTarget.x = _playerPos.x;
    activeGameplayFocusTarget.y = _playerPos.y + 1.1;
    activeGameplayFocusTarget.z = _playerPos.z;

    const now = performance.now();
    publishPlayerPositionIfNeeded(now);

    // ── Interaction ─────────────────────────────────────────────────────────
    _carPos.set(globalCarPosition.x, globalCarPosition.y, globalCarPosition.z);
    const distToCar = _playerPos.distanceTo(_carPos);
    setPromptIfChanged(distToCar < INTERACT_RANGE ? 'Press E to enter vehicle' : null);

    // One-shot actions use monotonic press ids instead of held booleans so a
    // single key press cannot fire repeatedly across multiple frames.
    if (controls.interactPressId !== lastInteractPressId.current) {
      lastInteractPressId.current = controls.interactPressId;
      handleInteractPress(now, distToCar);
    }

    if (controls.cameraCyclePressId !== lastCameraCyclePressId.current) {
      lastCameraCyclePressId.current = controls.cameraCyclePressId;
      onFootCameraMode.current = ((onFootCameraMode.current + 1) % 3) as OnFootCameraMode;
      cameraTransitionStart.current = performance.now();
    }

    // ── Car-like on-foot movement ────────────────────────────────────────────
    // Keep controls similar to driving: A/D steers heading, W/S moves along
    // that heading instead of strafing relative to free orbit yaw.
    const turnInput = Number(left) - Number(right);
    const throttleInput = Number(forward) - Number(backward);
    const turnSpeed = Math.abs(throttleInput) > 0 ? PLAYER_TURN_SPEED : PLAYER_TURN_SPEED_IDLE;
    facingRef.current += turnInput * turnSpeed * delta;

    if (facingRef.current > Math.PI) facingRef.current -= Math.PI * 2;
    if (facingRef.current < -Math.PI) facingRef.current += Math.PI * 2;

    _camYawEuler.set(0, facingRef.current, 0);
    _moveInput.set(0, 0, throttleInput).applyEuler(_camYawEuler);

    const targetSpeed = sprint ? SPRINT_SPEED : WALK_SPEED;
    const vx = velocityRef.current[0];
    const vy = velocityRef.current[1];
    const vz = velocityRef.current[2];

    const isGrounded = !jumpConsumed.current && (
      Math.abs(vy) <= 0.12 ||
      performance.now() - lastGroundedAt.current <= COYOTE_TIME_MS
    );
    const hasInput = throttleInput !== 0;
    const reverseFactor = throttleInput < 0 ? PLAYER_REVERSE_SPEED_FACTOR : 1;
    const desiredSpeed = (isGrounded ? targetSpeed : targetSpeed * AIR_CONTROL) * reverseFactor;
    const accelerationSharpness = hasInput ? (isGrounded ? 26 : 10) : (isGrounded ? 18 : 5);
    const velocityLerp = 1 - Math.exp(-accelerationSharpness * delta);

    let nextVx = THREE.MathUtils.lerp(vx, _moveInput.x * desiredSpeed, velocityLerp);
    let nextVz = THREE.MathUtils.lerp(vz, _moveInput.z * desiredSpeed, velocityLerp);

    if (!hasInput && isGrounded) {
      if (Math.abs(nextVx) < 0.02) nextVx = 0;
      if (Math.abs(nextVz) < 0.02) nextVz = 0;
    }

    let nextVy = vy;
    if (controls.jumpPressId !== lastJumpPressId.current) {
      lastJumpPressId.current = controls.jumpPressId;
      // Small coyote time keeps jumping responsive when the contact callback and
      // frame loop do not land on the exact same frame near ledges or steps.
      if (isGrounded) {
        nextVy = JUMP_VELOCITY;
        lastGroundedAt.current = 0;
        jumpConsumed.current = true;
        lastJumpAt.current = performance.now();
      }
    }

    api.velocity.set(nextVx, nextVy, nextVz);

    // Update animation refs
    const horizSpeed = Math.sqrt(nextVx * nextVx + nextVz * nextVz);
    speedRef.current = horizSpeed;
    vyRef.current    = velocityRef.current[1];

    // ── Third-person orbit camera ────────────────────────────────────────────
    if (!settings.satelliteView) {
      const transitionElapsed = cameraTransitionStart.current === null
        ? WALK_CAMERA_TRANSITION_DURATION_MS
        : now - cameraTransitionStart.current;
      const transitionAlpha = THREE.MathUtils.clamp(
        transitionElapsed / WALK_CAMERA_TRANSITION_DURATION_MS,
        0,
        1,
      );
      const easedTransitionAlpha = THREE.MathUtils.smoothstep(transitionAlpha, 0, 1);
      const cameraMode = onFootCameraMode.current;
      const targetCameraDistance = ON_FOOT_CAMERA_DISTANCES[cameraMode];
      const targetCameraPitch = ON_FOOT_CAMERA_PITCHES[cameraMode];
      const targetCameraHeight = ON_FOOT_CAMERA_HEIGHTS[cameraMode];
      const yawFollowLerp = 1 - Math.exp(-CHASE_CAMERA_YAW_SHARPNESS * delta);
      const pitchFollowLerp = 1 - Math.exp(-CHASE_CAMERA_PITCH_SHARPNESS * delta);
      const distanceFollowLerp = 1 - Math.exp(-CHASE_CAMERA_DISTANCE_SHARPNESS * delta);
      const shouldAutoFollowYaw = Math.abs(throttleInput) > 0;

      if (shouldAutoFollowYaw) {
        const desiredCamYaw = facingRef.current - Math.PI;
        camYaw.current = THREE.MathUtils.lerp(camYaw.current, desiredCamYaw, yawFollowLerp);
      }
      camPitch.current = THREE.MathUtils.lerp(camPitch.current, targetCameraPitch, pitchFollowLerp);
      camDistance.current = THREE.MathUtils.lerp(camDistance.current, targetCameraDistance, distanceFollowLerp);

      const clampedOrbitDistance = THREE.MathUtils.clamp(camDistance.current, CAMERA_MIN_DIST, CAMERA_MAX_DIST);
      const orbitDistance = handoffDistanceFrom.current === null
        ? clampedOrbitDistance
        : THREE.MathUtils.lerp(handoffDistanceFrom.current, clampedOrbitDistance, easedTransitionAlpha);

      if (transitionAlpha >= 1 && handoffDistanceFrom.current !== null) {
        handoffDistanceFrom.current = null;
      }

      // Spherical coords: yaw around Y, pitch down
      const sinYaw   = Math.sin(camYaw.current);
      const cosYaw   = Math.cos(camYaw.current);
      const sinPitch = Math.sin(camPitch.current);
      const cosPitch = Math.cos(camPitch.current);

      _camOffset.set(
        sinYaw * cosPitch * orbitDistance,
        sinPitch * orbitDistance + targetCameraHeight,
        cosYaw * cosPitch * orbitDistance,
      );

      _camTarget.copy(_playerPos).add(_camOffset);
      if (_camTarget.y < 0.4) _camTarget.y = 0.4;

      _lookAt.copy(_playerPos);
      _lookAt.y += 1.0; // look at chest height
      if (isWalkingHandoffActive(now)) {
        _transitionLookAt.lerpVectors(cameraHandoffState.focusFrom, _lookAt, easedTransitionAlpha);
        _lookMat.lookAt(_camTarget, _transitionLookAt, _up);
        if (transitionAlpha >= 1) {
          clearCameraHandoffMode('walking');
        }
      } else {
        clearCameraHandoffMode('walking');
        _lookMat.lookAt(_camTarget, _lookAt, _up);
      }
      _targetQuat.setFromRotationMatrix(_lookMat);

      if (!settings.satelliteView && !settings.freeCamera) {
        const positionSharpness = THREE.MathUtils.lerp(5.5, 11, easedTransitionAlpha);
        const rotationSharpness = THREE.MathUtils.lerp(7.5, 13, easedTransitionAlpha);
        const positionLerp = 1 - Math.exp(-positionSharpness * delta);
        const rotationLerp = 1 - Math.exp(-rotationSharpness * delta);

        state.camera.position.lerp(_camTarget, positionLerp);
        state.camera.quaternion.slerp(_targetQuat, rotationLerp);
      }
    }
  });

  return (
    <mesh ref={meshRef} visible={playerState === 'walking'}>
      <CharacterModel
        facingRef={facingRef}
        speedRef={speedRef}
        vyRef={vyRef}
      />
    </mesh>
  );
}
