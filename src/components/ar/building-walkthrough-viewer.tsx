'use client';

import { type MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import * as THREE from 'three';
import styles from './building-walkthrough-viewer.module.css';

type MoveState = {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
};

type WalkthroughViewerProps = {
  objUrl?: string | null;
  buildingName: string;
};

const PREVIEW_TARGET_Y = 8;
const PREVIEW_CAMERA_DISTANCE = 22;

function LoadedObj({ objUrl }: { objUrl: string }) {
  const source = useLoader(OBJLoader, objUrl);

  const normalized = useMemo(() => {
    const model = source.clone();
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const maxAxis = Math.max(size.x, size.y, size.z, 1);
    const scale = 16 / maxAxis;

    model.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(model);
    const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

    model.position.set(-scaledCenter.x, 2 - scaledCenter.y, -scaledCenter.z);
    return model;
  }, [source]);

  return <primitive object={normalized} />;
}

function MovementRig({ movement }: { movement: MutableRefObject<MoveState> }) {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(PREVIEW_CAMERA_DISTANCE * 0.65, PREVIEW_TARGET_Y + 2, PREVIEW_CAMERA_DISTANCE * 0.65);
    camera.lookAt(0, PREVIEW_TARGET_Y, 0);
  }, [camera]);

  useFrame((_, delta) => {
    const speed = 6;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    forward.y = 0;
    right.y = 0;
    forward.normalize();
    right.normalize();

    if (movement.current.forward) {
      camera.position.addScaledVector(forward, speed * delta);
    }
    if (movement.current.back) {
      camera.position.addScaledVector(forward, -speed * delta);
    }
    if (movement.current.left) {
      camera.position.addScaledVector(right, -speed * delta);
    }
    if (movement.current.right) {
      camera.position.addScaledVector(right, speed * delta);
    }
  });

  return null;
}

export function BuildingWalkthroughViewer({ objUrl, buildingName }: WalkthroughViewerProps) {
  const movement = useRef<MoveState>({ forward: false, back: false, left: false, right: false });
  const [activeControl, setActiveControl] = useState<keyof MoveState | null>(null);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') movement.current.forward = true;
      if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') movement.current.back = true;
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') movement.current.left = true;
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') movement.current.right = true;
    };

    const up = (event: KeyboardEvent) => {
      if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') movement.current.forward = false;
      if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') movement.current.back = false;
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') movement.current.left = false;
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') movement.current.right = false;
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const begin = (direction: keyof MoveState) => {
    movement.current[direction] = true;
    setActiveControl(direction);
  };

  const end = (direction: keyof MoveState) => {
    movement.current[direction] = false;
    setActiveControl((prev) => (prev === direction ? null : prev));
  };

  if (!objUrl) {
    return (
      <div className={styles.viewerWrap}>
        <div className={styles.placeholder}>
          No scanned 3D model is available for this building yet. Upload and publish an OBJ scan from admin.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.viewerWrap}>
      <div className={styles.overlayInfo}>
        <strong>{buildingName}</strong>
        <div>Use arrow keys or the on-screen pad for walkthrough.</div>
      </div>

      <Canvas className={styles.canvas} camera={{ position: [PREVIEW_CAMERA_DISTANCE * 0.65, PREVIEW_TARGET_Y + 2, PREVIEW_CAMERA_DISTANCE * 0.65], fov: 52 }}>
        <color attach="background" args={['#f8f8f4']} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[12, 18, 10]} intensity={1.1} />
        <Grid args={[120, 120]} cellSize={1.4} cellThickness={0.5} sectionColor="#556b2f" cellColor="#b8beab" fadeDistance={120} fadeStrength={1.2} />
        <LoadedObj objUrl={objUrl} />
        <MovementRig movement={movement} />
        <OrbitControls
          target={[0, PREVIEW_TARGET_Y, 0]}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          maxPolarAngle={Math.PI / 2.05}
          minDistance={6}
          maxDistance={70}
        />
      </Canvas>

      <div className={styles.controlPad}>
        <button
          type="button"
          className={`${styles.controlButton} ${styles.up} ${activeControl === 'forward' ? styles.controlButtonActive : ''}`}
          onMouseDown={() => begin('forward')}
          onMouseUp={() => end('forward')}
          onMouseLeave={() => end('forward')}
          onTouchStart={() => begin('forward')}
          onTouchEnd={() => end('forward')}
          aria-label="Move Forward"
        >
          ↑
        </button>
        <button
          type="button"
          className={`${styles.controlButton} ${styles.left} ${activeControl === 'left' ? styles.controlButtonActive : ''}`}
          onMouseDown={() => begin('left')}
          onMouseUp={() => end('left')}
          onMouseLeave={() => end('left')}
          onTouchStart={() => begin('left')}
          onTouchEnd={() => end('left')}
          aria-label="Move Left"
        >
          ←
        </button>
        <button
          type="button"
          className={`${styles.controlButton} ${styles.right} ${activeControl === 'right' ? styles.controlButtonActive : ''}`}
          onMouseDown={() => begin('right')}
          onMouseUp={() => end('right')}
          onMouseLeave={() => end('right')}
          onTouchStart={() => begin('right')}
          onTouchEnd={() => end('right')}
          aria-label="Move Right"
        >
          →
        </button>
        <button
          type="button"
          className={`${styles.controlButton} ${styles.down} ${activeControl === 'back' ? styles.controlButtonActive : ''}`}
          onMouseDown={() => begin('back')}
          onMouseUp={() => end('back')}
          onMouseLeave={() => end('back')}
          onTouchStart={() => begin('back')}
          onTouchEnd={() => end('back')}
          aria-label="Move Backward"
        >
          ↓
        </button>
      </div>
    </div>
  );
}
