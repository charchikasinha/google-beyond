import React, { useEffect, useState } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { InteractiveTarget, SeatPoint, Vec3 } from '../../types/world';
import { useAppStore } from '../../store/useAppStore';

interface InteractiveTriggerProps {
  target: InteractiveTarget;
  position?: Vec3;
  rotation?: Vec3;
  highlightRadius?: number;
  showRing?: boolean;
  children: React.ReactNode;
}

/**
 * Wraps any 3D interior prop to provide consistent pointer cursor feedback,
 * hover highlight ring, and click-to-inspect wiring into `useAppStore`.
 */
export const InteractiveTrigger: React.FC<InteractiveTriggerProps> = ({
  target,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  highlightRadius = 0.55,
  showRing = true,
  children,
}) => {
  const [hovered, setHovered] = useState(false);
  const setSelectedInteractive = useAppStore((s) => s.setSelectedInteractive);
  const setHoveredInteractive = useAppStore((s) => s.setHoveredInteractive);

  useEffect(() => {
    return () => {
      if (hovered) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hovered]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    setHoveredInteractive(target);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    setHoveredInteractive(null);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setSelectedInteractive(target);
  };

  const accent = target.accentColor ?? '#4285F4';

  return (
    <group
      position={position}
      rotation={rotation}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children}
      {showRing && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[highlightRadius * 0.82, highlightRadius, 32]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={hovered ? 1.4 : 0.35}
            transparent
            opacity={hovered ? 0.85 : 0.25}
          />
        </mesh>
      )}
    </group>
  );
};

interface ClickableSeatProps {
  seat: SeatPoint;
  position?: Vec3;
  rotation?: Vec3;
  children: React.ReactNode;
}

/**
 * Makes a chair, bench, or booth clickable to sit via `useAppStore.sitAt`.
 */
export const ClickableSeat: React.FC<ClickableSeatProps> = ({
  seat,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  children,
}) => {
  const [hovered, setHovered] = useState(false);
  const sitAt = useAppStore((s) => s.sitAt);
  const setHoveredInteractive = useAppStore((s) => s.setHoveredInteractive);

  useEffect(() => {
    return () => {
      if (hovered) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hovered]);

  const seatTarget: InteractiveTarget = {
    id: seat.id,
    category: 'seat',
    title: `Sit: ${seat.label}`,
    subtitle: 'Click to take a seat',
    description: 'Relax and take in the view from this seating spot.',
    zone: seat.zone,
    position: seat.position,
    accentColor: '#34A853',
  };

  return (
    <group
      position={position}
      rotation={rotation}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        setHoveredInteractive(seatTarget);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        setHoveredInteractive(null);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        sitAt(seat);
      }}
    >
      {children}
      {hovered && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[0.38, 0.5, 24]} />
          <meshStandardMaterial
            color="#34A853"
            emissive="#34A853"
            emissiveIntensity={1.2}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}
    </group>
  );
};
