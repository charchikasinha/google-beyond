import React from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { World } from './scene/World';
import { HudOverlay } from './ui/HudOverlay';
import { useAppStore } from './store/useAppStore';
import { INITIAL_SPAWN } from './config/worldLayout';

export const App: React.FC = () => {
  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const dpr: [number, number] =
    graphicsQuality === 'low'
      ? [0.75, 1]
      : graphicsQuality === 'medium'
        ? [1, 1.5]
        : [1, 2];

  return (
    <div className="app-viewport">
      <Canvas
        shadows={graphicsQuality !== 'low'}
        dpr={dpr}
        camera={{
          position: INITIAL_SPAWN.position,
          fov: 55,
          near: 0.15,
          far: 400,
        }}
        gl={{
          antialias: graphicsQuality !== 'low',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          preserveDrawingBuffer: true,
        }}
      >
        <World />
      </Canvas>
      <HudOverlay />
    </div>
  );
};

export default App;
