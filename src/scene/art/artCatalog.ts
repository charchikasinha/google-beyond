import { ColliderBox, InteractiveTarget, LocationId, Vec3 } from '../../types/world';

export type ArtworkId =
  | 'the-orb'
  | 'halo'
  | 'go'
  | 'curious'
  | 'rockspinner'
  | 'quantum-meditation';

export interface ArtworkDefinition {
  id: ArtworkId;
  position: Vec3;
  rotationY?: number;
  plaqueOffset: Vec3;
  colliderHalfExtents: [number, number, number];
  target: InteractiveTarget;
}

export const OUTDOOR_ARTWORKS: ArtworkDefinition[] = [
  {
    id: 'the-orb',
    position: [-14, 0, 41],
    rotationY: 0.35,
    plaqueOffset: [5.4, 0, 3.6],
    colliderHalfExtents: [2.2, 4.5, 2.2],
    target: {
      id: 'the-orb',
      category: 'artwork',
      title: 'The Orb',
      subtitle: 'Outdoor Plaza Centerpiece · Burning Man Project',
      artist: 'Marc Fornes / THEVERYMANY',
      year: '2023',
      zone: 'plaza' as LocationId,
      position: [-14, 3.2, 41],
      accentColor: '#EA4335',
      cameraOffset: [10, 4.5, 11],
      description:
        'A monumental, self-supporting biomorphic aluminum shell crafted from 6,441 unique perforated panels joined by 217,847 rivets. Visitors can walk directly beneath its coral-inspired vaulted ribs and sky-facing oculus.',
      specs: {
        Artist: 'Marc Fornes / THEVERYMANY',
        Material: '3 mm perforated chromatic & matte-white aluminum',
        Dimensions: '10 m tall × 15 m span',
        Sustainability: 'ILFI Living Building Challenge Red List Free',
      },
      facts: [
        'Constructed from 6,441 unique flat aluminum panels hand-riveted into a doubly curved structural shell.',
        'Casts intricate dappled daylight geometry by day and glows with warm internal uplighting at dusk.',
        'Curated with the Burning Man Project following Mountain View community workshops.',
      ],
    },
  },
  {
    id: 'halo',
    position: [24, 0.35, 39],
    rotationY: -0.4,
    plaqueOffset: [-4.6, -0.35, 3.2],
    colliderHalfExtents: [3.2, 4.5, 3.2],
    target: {
      id: 'halo',
      category: 'artwork',
      title: 'Halo',
      subtitle: 'Dichroic Crystalline Pavilion · Burning Man Project',
      artist: 'SOFTlab',
      year: '2023',
      zone: 'plaza' as LocationId,
      position: [24, 3.4, 39],
      accentColor: '#FBBC04',
      cameraOffset: [-8, 3.8, 9],
      description:
        'A luminous cylindrical pavilion ringed with vertical anodized aluminum louvers enclosing a faceted crystalline dome of dichroic glass and acrylic panels that shift through sunset golds, greens, and violets as you move.',
      specs: {
        Artist: 'SOFTlab',
        Material: 'Anodized aluminum louvers, dichroic translucent panels, LEDs',
        Dimensions: '8.5 m tall × 7 m diameter',
        OpticalEffect: 'Thin-film optical interference & night LED wash',
      },
      facts: [
        'Thin-film dichroic surfaces split sunlight like soap bubbles into shifting warm and cool hues.',
        'Perched on a landscaped native-grass knoll framing views of Gradient Canopy and the sky.',
        'Transitions from sunlit amber-gold by day to cool emerald, cyan, and violet illumination at night.',
      ],
    },
  },
  {
    id: 'go',
    position: [-28, 0, 35],
    rotationY: 0.6,
    plaqueOffset: [3.4, 0, 2.8],
    colliderHalfExtents: [2.4, 2.8, 2.4],
    target: {
      id: 'go',
      category: 'artwork',
      title: 'Go',
      subtitle: 'Interactive Pavilion · Burning Man Project',
      artist: 'Hou de Sousa',
      year: '2023',
      zone: 'plaza' as LocationId,
      position: [-28, 1.8, 35],
      accentColor: '#4285F4',
      cameraOffset: [6.5, 2.6, 6.5],
      description:
        'An interlocking sculptural geometric archway and lattice dome studded with rotatable double-sided discs inspired by the 4,000-year-old board game Go. Click the pavilion to flip tiles and reshape its living mosaic.',
      specs: {
        Artist: 'Hou de Sousa',
        Material: 'Structural steel ribs, translucent chromatic panels, rotatable discs',
        Dimensions: '3.2 m tall × 5.4 m diameter',
        Interactivity: 'Click to flip inscribed mosaic discs',
      },
      facts: [
        'Features 600 double-sided discs contrasting charred dark wood with luminous marble white.',
        'Inscribed prompts celebrate human curiosity and the billions of daily questions asked on Search.',
        'Designed as an open social shelter inviting collaborative pattern-making on the plaza.',
      ],
    },
  },
  {
    id: 'curious',
    position: [-40, 0, 21],
    rotationY: 0.75,
    plaqueOffset: [2.2, 0, 2.2],
    colliderHalfExtents: [1.4, 2.8, 1.4],
    target: {
      id: 'curious',
      category: 'artwork',
      title: 'Curious',
      subtitle: 'Copper Penny Grizzly · Burning Man Project',
      artist: 'Mr & Mrs Ferguson Art',
      year: '2023',
      zone: 'art-walk' as LocationId,
      position: [-40, 1.9, 21],
      accentColor: '#B87333',
      cameraOffset: [4.8, 2.1, 4.8],
      description:
        'A life-sized inquisitive California grizzly bear standing alert along the Public Art Walk, clad in over 160,000 shimmering copper pennies with blown-glass eyes and a hammered dark steel nose.',
      specs: {
        Artist: 'Lisa & Kevin Ferguson (Mr & Mrs Ferguson Art)',
        Material: '160,000+ copper pennies over steel armature, blown-glass eyes',
        Dimensions: '2.7 m (9 ft) tall',
        Location: 'Public Art Walk, west garden edge',
      },
      facts: [
        'Over 160,000 individual copper coins create a rich, tactile metallic-patina fur coat.',
        'Celebrates the California state animal and the spirit of curiosity and discovery.',
        'Warm copper tones catch golden-hour light against the surrounding Coast Live Oaks.',
      ],
    },
  },
  {
    id: 'rockspinner',
    position: [14, 0, 43],
    rotationY: 0,
    plaqueOffset: [2.4, 0, 2.0],
    colliderHalfExtents: [1.5, 2.6, 1.5],
    target: {
      id: 'rockspinner',
      category: 'artwork',
      title: 'Rockspinner',
      subtitle: 'Kinetic Granite Sculpture · Burning Man Project',
      artist: 'Zachary Coffin',
      year: '2023',
      zone: 'plaza' as LocationId,
      position: [14, 1.6, 43],
      accentColor: '#34A853',
      cameraOffset: [-4.5, 2.2, 5.2],
      description:
        'A multi-ton natural Sierra granite boulder balanced effortlessly on a precision low-friction stainless-steel ball-bearing pivot. Click the boulder to give it a kinetic spin!',
      specs: {
        Artist: 'Zachary Coffin',
        Material: 'Speckled Sierra granite, precision stainless-steel bearing pivot',
        Dimensions: '2.5 m tall × 2.2 m wide',
        Interactivity: 'Click to accelerate kinetic rotation',
      },
      facts: [
        'Visitors can spin the multi-ton granite monolith with the touch of a single fingertip.',
        'Celebrates 19th-century ball-bearing engineering by turning immense geological mass into play.',
        'Red List Free natural stone and raw stainless steel require zero toxic coatings.',
      ],
    },
  },
  {
    id: 'quantum-meditation',
    position: [-42, 0, 37],
    rotationY: 0.45,
    plaqueOffset: [2.2, 0, 2.1],
    colliderHalfExtents: [1.35, 2.6, 1.35],
    target: {
      id: 'quantum-meditation',
      category: 'artwork',
      title: 'Quantum Meditation II',
      subtitle: 'Optical Sliced-Steel Figure · Burning Man Project',
      artist: 'Julian Voss-Andreae',
      year: '2023',
      zone: 'art-walk' as LocationId,
      position: [-42, 1.5, 37],
      accentColor: '#9AA0A6',
      cameraOffset: [4.6, 2.0, 4.6],
      description:
        'A serene cross-legged meditating figure sculpted from parallel slices of mirror-polished stainless steel. Walk around it to watch the figure shimmer and optically dissolve into the landscape behind it.',
      specs: {
        Artist: 'Julian Voss-Andreae',
        Material: 'Mirror-polished marine-grade stainless steel parallel planes',
        Dimensions: '2.5 m tall × 1.8 m wide',
        OpticalEffect: 'Angle-dependent visual transparency (wave-particle duality)',
      },
      facts: [
        'Created by a quantum physicist turned sculptor to embody wave-particle duality.',
        'From oblique angles the figure reads as solid chrome; straight-on between the slices it nearly vanishes.',
        'Reflects shifting sky colors, native oak foliage, and passersby throughout the day.',
      ],
    },
  },
];

export function getArtworkColliders(): ColliderBox[] {
  return OUTDOOR_ARTWORKS.map((art) => {
    const [x, y, z] = art.position;
    const [hx, hy, hz] = art.colliderHalfExtents;
    return {
      id: `art-collider-${art.id}`,
      min: [x - hx, Math.max(0, y), z - hz],
      max: [x + hx, Math.max(0, y) + hy, z + hz],
      tag: 'artwork',
    };
  });
}
