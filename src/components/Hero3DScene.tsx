'use client';

import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ScrollControls, Scroll, Float, Float as FloatDrei, MeshDistortMaterial, MeshWobbleMaterial, Environment } from '@react-three/drei';
import * as THREE from 'three';

function FloatingModules() {
  const modules = useMemo(() => {
    return Array.from({ length: 8 }).map((_, i) => ({
      position: [
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 15 - i * 3,
        (Math.random() - 0.5) * 5
      ] as [number, number, number],
      rotation: [Math.random() * Math.PI, Math.random() * Math.PI, 0] as [number, number, number],
      size: 0.5 + Math.random() * 1.5,
      speed: 0.2 + Math.random() * 0.5
    }));
  }, []);

  return (
    <group>
      {modules.map((mod, i) => (
        <Float key={i} speed={mod.speed} rotationIntensity={1} floatIntensity={1}>
          <mesh position={mod.position} rotation={mod.rotation}>
            <boxGeometry args={[mod.size, mod.size, mod.size]} />
            <meshPhysicalMaterial
              color={i % 2 === 0 ? "#556b2f" : "#ffffff"}
              transparent
              opacity={0.4}
              transmission={0.8}
              thickness={0.5}
              roughness={0.2}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function NavigationNodes() {
  const group = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (group.current) {
      group.current.rotation.y = state.clock.getElapsedTime() * 0.1;
    }
  });

  return (
    <group ref={group}>
      {Array.from({ length: 20 }).map((_, i) => (
        <mesh
          key={i}
          position={[
            Math.sin(i * 0.5) * 6,
            (i - 10) * 1.5,
            Math.cos(i * 0.5) * 6
          ]}
        >
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshStandardMaterial color="#6b8e23" emissive="#6b8e23" emissiveIntensity={2} />
        </mesh>
      ))}
    </group>
  );
}

export function Hero3DScene() {
  return (
    <div className="absolute inset-0 z-0">
      <Canvas shadows camera={{ position: [0, 0, 15], fov: 35 }}>
        <color attach="background" args={['#ffffff']} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1.5} />
        <spotLight position={[-10, 20, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />

        <ScrollControls pages={3} damping={0.25}>
          <Scroll>
            <FloatingModules />
            <NavigationNodes />
            <mesh position={[0, -15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[100, 100]} />
              <meshStandardMaterial color="#f4f7ed" />
            </mesh>
          </Scroll>
        </ScrollControls>

        <Environment preset="apartment" />
      </Canvas>
    </div>
  );
}
