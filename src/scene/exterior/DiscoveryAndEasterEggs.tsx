import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useAppStore } from '../../store/useAppStore';
import { InteractiveTarget } from '../../types/world';

const ARCHITECTURAL_HOTSPOTS: InteractiveTarget[] = [
  {
    id: 'arch-dragonscale-roof',
    category: 'architecture',
    title: 'Dragonscale Solar Roof',
    subtitle: 'SunStyle Prismatic BIPV Canopy · BIG + Heatherwick',
    description:
      'Gradient Canopy’s signature undulating roof is clad in ~50,000 custom interlocking silver-gray prismatic glass solar tiles co-developed with SunStyle, generating roughly 40% of the building’s annual electricity without glare.',
    zone: 'plaza',
    position: [0, 10.6, 24.5],
    accentColor: '#4285F4',
    specs: {
      'Solar Tiles': '~50,000 SunStyle BIPV Shingles',
      'Clean Energy': '~40% of annual campus electricity',
      'Architecture': 'Bjarke Ingels Group & Heatherwick Studio',
    },
    facts: [
      'Diamond-laid 870 mm × 870 mm textured glass traps low-angle sunlight.',
      'Matte silver-pewter finish eliminates glare for nearby Moffett Field pilots.',
    ],
  },
  {
    id: 'arch-clerestory-daylighting',
    category: 'architecture',
    title: 'Clerestory Daylighting',
    subtitle: '64 Smile-Shaped Skylights & FSC Blond Oak Soffits',
    description:
      'Curved crescent "smile-shaped" clerestory skylights carved between the sweeping catenary roof bays flood the interior with soft, diffused indirect daylight while warm FSC-certified oak soffits soften acoustics.',
    zone: 'entrance',
    position: [-14, 11.2, 16],
    accentColor: '#FBBC04',
    specs: {
      'Skylight Count': '64 crescent clerestory openings',
      'Soffit Timber': 'FSC-certified blond white oak',
      'Certification': 'LEED-NC v4 Platinum',
    },
    facts: [
      'Indirect northern daylight minimizes screen glare and artificial lighting load.',
      'Cruciform steel columns span wide column-free public bays.',
    ],
  },
  {
    id: 'arch-net-zero-water',
    category: 'architecture',
    title: 'Net-Zero Water Stewardship',
    subtitle: 'Rainwater Harvesting & On-Site Recycling',
    description:
      'Gradient Canopy captures, treats, and recycles millions of gallons of rainwater and on-site wastewater each year to supply cooling towers, native landscape irrigation, and non-potable plumbing.',
    zone: 'plaza',
    position: [26, 2.2, 24.5],
    accentColor: '#4285F4',
    specs: {
      'Water Goal': 'Net-Zero Non-Potable Water',
      'Bioswales': 'Permeable stormwater filtration basins',
      'Materials': 'ILFI Living Building Challenge Red List Free',
    },
    facts: [
      'Runoff from the sweeping dragonscale canopy is channeled to underground cisterns.',
    ],
  },
  {
    id: 'arch-geothermal-piles',
    category: 'architecture',
    title: 'Geothermal Energy Piles',
    subtitle: 'All-Electric Campus Heating & Cooling',
    description:
      'Beneath the plaza and building foundation lies North America’s largest geothermal pile system, exchanging thermal energy directly with the earth for an all-electric, fossil-fuel-free campus.',
    zone: 'plaza',
    position: [-24, 2.2, 24.5],
    accentColor: '#EA4335',
    specs: {
      'Natural Gas': 'Zero on-site fossil fuel combustion',
      'Thermal System': 'Closed-loop geothermal foundation piles',
      'Carbon Target': '24/7 Carbon-Free Energy campus',
    },
    facts: [
      'Geothermal exchange dramatically reduces cooling tower water consumption.',
    ],
  },
  {
    id: 'arch-pollinator-gardens',
    category: 'architecture',
    title: 'Native Pollinator Gardens',
    subtitle: '4+ Acres of Restored Silicon Valley Ecology',
    description:
      'Over 90% of the surrounding campus flora consists of native California species—including Coast Live Oaks, California Golden Poppies, coastal sagebrush, and bunchgrasses supporting native bees and butterflies.',
    zone: 'gardens',
    position: [44, 2.2, 34],
    accentColor: '#34A853',
    specs: {
      'Restored Habitat': '4+ acres of California oak woodland',
      'Native Flora': '>90% pollinator-supporting plant species',
      'Greenway': 'Linked to North Bayshore Green Loop',
    },
    facts: [
      'Designed with ecologists to reconnect local Bayshore wildlife corridors.',
    ],
  },
];

const EASTER_EGG_TARGETS: InteractiveTarget[] = [
  {
    id: 'egg-g-cube',
    category: 'easter-egg',
    title: 'Secret Found: Miniature Google Cube',
    subtitle: 'Hidden Campus Collectible (1 of 3)',
    description:
      'You spotted the spinning 4-color Google Cube tucked beside the GBike docking station! A playful nod to Mountain View campus whimsy.',
    zone: 'plaza',
    position: [-35.5, 0.55, 22.5],
    accentColor: '#4285F4',
  },
  {
    id: 'egg-rainbow-umbrella',
    category: 'easter-egg',
    title: 'Secret Found: Rainbow Canopy Umbrella',
    subtitle: 'Hidden Campus Collectible (2 of 3)',
    description:
      'You discovered the miniature Google-colored umbrella nestled along the native California poppy meadow near the Café Patio!',
    zone: 'gardens',
    position: [44.5, 0.65, 16.5],
    accentColor: '#34A853',
  },
  {
    id: 'egg-golden-dino',
    category: 'easter-egg',
    title: 'Secret Found: Golden Chrome Dino',
    subtitle: 'Hidden Campus Collectible (3 of 3)',
    description:
      'You found the legendary Golden Chrome Dino perched on a mossy boulder by the Art Walk oak grove! No Wi-Fi required.',
    zone: 'art-walk',
    position: [-48.5, 0.75, 11.5],
    accentColor: '#FBBC04',
  },
];

interface HotspotBeaconProps {
  target: InteractiveTarget;
  prominent: boolean;
  discovered: boolean;
}

const HotspotBeacon: React.FC<HotspotBeaconProps> = ({
  target,
  prominent,
  discovered,
}) => {
  const [hovered, setHovered] = useState(false);
  const orbRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (orbRef.current) {
      orbRef.current.position.y = Math.sin(t * 2.4 + target.position[0]) * 0.14;
      orbRef.current.rotation.y = t * 0.9;
    }
    if (ringRef.current) {
      const pulse = 1 + Math.sin(t * 3.0) * 0.18;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const baseScale = prominent ? 1.35 : hovered ? 1.15 : 0.72;
  const color = discovered ? '#34A853' : target.accentColor ?? '#4285F4';

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const store = useAppStore.getState();
    store.setSelectedInteractive(target);
    store.recordDiscoveredHotspot(target.id);
  };

  return (
    <group
      position={target.position}
      scale={baseScale}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Floating glowing architectural diamond */}
      <mesh ref={orbRef}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={prominent || hovered ? 1.5 : 0.75}
          roughness={0.2}
          metalness={0.3}
          transparent
          opacity={prominent || hovered ? 0.95 : 0.7}
        />
      </mesh>

      {/* Pulsing halo ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.52, 0.66, 24]} />
        <meshBasicMaterial
          color={color}
          side={THREE.DoubleSide}
          transparent
          opacity={prominent || hovered ? 0.85 : 0.35}
        />
      </mesh>
    </group>
  );
};

export const DiscoveryAndEasterEggs: React.FC = () => {
  const architecturalDiscoveryMode = useAppStore((s) => s.architecturalDiscoveryMode);
  const discoveredHotspots = useAppStore((s) => s.discoveryProgress.discoveredHotspots);
  const collectedEggs = useAppStore((s) => s.discoveryProgress.collectedEggs);

  const cubeRef = useRef<THREE.Group>(null);
  const umbrellaRef = useRef<THREE.Group>(null);
  const dinoRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (cubeRef.current) {
      cubeRef.current.rotation.y = t * 1.1;
      cubeRef.current.rotation.x = Math.sin(t * 0.9) * 0.25;
      cubeRef.current.position.y = 0.55 + Math.sin(t * 2.2) * 0.08;
    }
    if (umbrellaRef.current) {
      umbrellaRef.current.rotation.y = t * 0.8;
      umbrellaRef.current.position.y = 0.65 + Math.sin(t * 2.0 + 1.2) * 0.06;
    }
    if (dinoRef.current) {
      dinoRef.current.rotation.y = Math.sin(t * 1.2) * 0.35 + 0.5;
      dinoRef.current.position.y = 0.72 + Math.abs(Math.sin(t * 2.6)) * 0.1;
    }
  });

  const collectEgg = (target: InteractiveTarget) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const store = useAppStore.getState();
    store.setSelectedInteractive(target);
    store.recordCollectedEgg(target.id);
  };

  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FBBC04',
        emissive: '#b57f00',
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.85,
      }),
    []
  );

  const [eggCube, eggUmbrella, eggDino] = EASTER_EGG_TARGETS;
  const cubeFound = collectedEggs.includes(eggCube.id);
  const umbrellaFound = collectedEggs.includes(eggUmbrella.id);
  const dinoFound = collectedEggs.includes(eggDino.id);

  return (
    <group name="discovery-and-easter-eggs">
      {/* === 5 ARCHITECTURAL DISCOVERY HOTSPOTS === */}
      {ARCHITECTURAL_HOTSPOTS.map((spot) => (
        <HotspotBeacon
          key={spot.id}
          target={spot}
          prominent={architecturalDiscoveryMode}
          discovered={discoveredHotspots.includes(spot.id)}
        />
      ))}

      {/* === EASTER EGG 1: MINIATURE 4-COLOR GOOGLE CUBE === */}
      <group
        ref={cubeRef}
        position={eggCube.position}
        scale={cubeFound ? 0.75 : 1.0}
        onClick={collectEgg(eggCube)}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {[
          { pos: [-0.11, 0.11, 0.11] as [number, number, number], col: '#4285F4' },
          { pos: [0.11, 0.11, 0.11] as [number, number, number], col: '#EA4335' },
          { pos: [-0.11, -0.11, 0.11] as [number, number, number], col: '#FBBC04' },
          { pos: [0.11, -0.11, 0.11] as [number, number, number], col: '#34A853' },
          { pos: [-0.11, 0.11, -0.11] as [number, number, number], col: '#34A853' },
          { pos: [0.11, 0.11, -0.11] as [number, number, number], col: '#FBBC04' },
          { pos: [-0.11, -0.11, -0.11] as [number, number, number], col: '#EA4335' },
          { pos: [0.11, -0.11, -0.11] as [number, number, number], col: '#4285F4' },
        ].map((sub, i) => (
          <mesh key={i} position={sub.pos} castShadow>
            <boxGeometry args={[0.19, 0.19, 0.19]} />
            <meshStandardMaterial
              color={sub.col}
              emissive={sub.col}
              emissiveIntensity={cubeFound ? 0.15 : 0.4}
              roughness={0.25}
              metalness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* === EASTER EGG 2: MINIATURE RAINBOW CANOPY UMBRELLA === */}
      <group
        ref={umbrellaRef}
        position={eggUmbrella.position}
        scale={umbrellaFound ? 0.78 : 1.0}
        onClick={collectEgg(eggUmbrella)}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Pole */}
        <mesh position={[0, -0.12, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.75, 8]} />
          <meshStandardMaterial color="#e8eaed" metalness={0.7} roughness={0.25} />
        </mesh>
        {/* 4 Google-colored umbrella quarters */}
        {['#4285F4', '#EA4335', '#FBBC04', '#34A853'].map((col, i) => (
          <mesh
            key={col}
            position={[0, 0.25, 0]}
            rotation={[0, (i * Math.PI) / 2, 0]}
            castShadow
          >
            <coneGeometry args={[0.45, 0.26, 4, 1, false, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={umbrellaFound ? 0.12 : 0.35}
              roughness={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* === EASTER EGG 3: GOLDEN CHROME DINO FIGURINE === */}
      <group
        ref={dinoRef}
        position={eggDino.position}
        scale={dinoFound ? 0.8 : 1.0}
        onClick={collectEgg(eggDino)}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Pixelated T-Rex head */}
        <mesh position={[0.14, 0.36, 0]} material={goldMat} castShadow>
          <boxGeometry args={[0.28, 0.2, 0.16]} />
        </mesh>
        {/* Eye */}
        <mesh position={[0.18, 0.4, 0.085]}>
          <boxGeometry args={[0.04, 0.04, 0.02]} />
          <meshBasicMaterial color="#202124" />
        </mesh>
        {/* Torso */}
        <mesh position={[0, 0.16, 0]} material={goldMat} castShadow>
          <boxGeometry args={[0.24, 0.26, 0.16]} />
        </mesh>
        {/* Tail */}
        <mesh position={[-0.2, 0.18, 0]} rotation={[0, 0, 0.3]} material={goldMat} castShadow>
          <boxGeometry args={[0.22, 0.1, 0.12]} />
        </mesh>
        {/* Tiny arms */}
        <mesh position={[0.15, 0.18, 0]} material={goldMat}>
          <boxGeometry args={[0.1, 0.05, 0.18]} />
        </mesh>
        {/* Legs */}
        <mesh position={[-0.04, -0.04, 0.05]} material={goldMat} castShadow>
          <boxGeometry args={[0.07, 0.16, 0.06]} />
        </mesh>
        <mesh position={[0.05, -0.04, -0.05]} material={goldMat} castShadow>
          <boxGeometry args={[0.07, 0.16, 0.06]} />
        </mesh>
      </group>
    </group>
  );
};
