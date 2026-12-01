'use client';

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PISOS = 5;
const COLUMNAS = 4;
const AMBAR = new THREE.Color('#f2a541');

/** Ventanas: algunas encendidas (lofts disponibles) que titilan suavemente. */
function Ventanas({ cara }: { cara: 'frente' | 'lado' }) {
  const ventanas = useMemo(() => {
    const lista: { pos: [number, number, number]; base: number; fase: number }[] = [];
    for (let p = 0; p < PISOS; p++) {
      for (let c = 0; c < COLUMNAS; c++) {
        const x = -1.05 + c * 0.7;
        const y = -1.6 + p * 0.78;
        const encendida = Math.random() > 0.62;
        const base = encendida ? 0.45 + Math.random() * 0.35 : 0.04;
        lista.push({
          pos: cara === 'frente' ? [x, y, 1.26] : [1.26, y, x],
          base,
          fase: Math.random() * Math.PI * 2,
        });
      }
    }
    return lista;
  }, [cara]);

  const refs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    ventanas.forEach((v, i) => {
      const m = refs.current[i];
      if (m) m.emissiveIntensity = v.base > 0.3 ? v.base * (0.85 + 0.15 * Math.sin(t * 1.3 + v.fase)) : v.base;
    });
  });

  return (
    <>
      {ventanas.map((v, i) => (
        <mesh key={i} position={v.pos} rotation={cara === 'lado' ? [0, Math.PI / 2, 0] : [0, 0, 0]}>
          <planeGeometry args={[0.38, 0.5]} />
          <meshStandardMaterial
            ref={(m) => {
              refs.current[i] = m;
            }}
            color="#1a1206"
            emissive={AMBAR}
            emissiveIntensity={v.base}
          />
        </mesh>
      ))}
    </>
  );
}

function Edificio({ quieto }: { quieto: boolean }) {
  const grupo = useRef<THREE.Group>(null);

  useFrame(({ pointer, clock }, delta) => {
    const g = grupo.current;
    if (!g) return;
    const base = quieto ? -0.6 : -0.6 + Math.sin(clock.getElapsedTime() * 0.15) * 0.25;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, base + pointer.x * 0.35, 3, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.12 - pointer.y * 0.08, 3, delta);
  });

  return (
    <group ref={grupo} position={[0, -0.1, 0]}>
      <mesh>
        <boxGeometry args={[2.5, 4, 2.5]} />
        <meshStandardMaterial color="#1c1e26" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.06, 0]}>
        <boxGeometry args={[2.7, 0.12, 2.7]} />
        <meshStandardMaterial color="#2a2d38" roughness={0.7} />
      </mesh>
      <Ventanas cara="frente" />
      <Ventanas cara="lado" />
    </group>
  );
}

export default function Building3D() {
  const quieto = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <Canvas
      camera={{ position: [0, 0.4, 9.5], fov: 40 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <pointLight position={[3, 3, 5]} intensity={18} color="#ffd9a0" />
      <pointLight position={[-4, -2, 3]} intensity={8} color="#6a7bd6" />
      <Edificio quieto={quieto} />
    </Canvas>
  );
}
