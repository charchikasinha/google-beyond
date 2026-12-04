import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  Camera,
  Check,
  Headphones,
  Home,
  Minus,
  Plus,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Watch,
  X,
} from 'lucide-react';
import { GOOGLE_MERCH_ITEMS, STORE_PRODUCTS, StoreProduct } from './catalogData';

interface ProductInspectorModalProps {
  initialProductId?: string;
  onClose: () => void;
}

function resolveInitialTab(id?: string): StoreProduct['id'] | 'google-merch' {
  if (!id) return 'pixel-9-pro';
  const low = id.toLowerCase();
  if (low.includes('merch') || low.includes('tote') || low.includes('tee')) return 'google-merch';
  if (low.includes('watch')) return 'pixel-watch-3';
  if (low.includes('buds')) return 'pixel-buds-pro-2';
  if (low.includes('thermostat')) return 'nest-thermostat';
  if (low.includes('hub')) return 'nest-hub';
  if (low === 'pixel-9' || (low.includes('pixel') && !low.includes('pro'))) return 'pixel-9';
  return 'pixel-9-pro';
}

const ProductMesh: React.FC<{
  productId: StoreProduct['id'];
  color: string;
  accentColor: string;
  autoSpin: boolean;
}> = ({ productId, color, accentColor, autoSpin }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current && autoSpin) {
      groupRef.current.rotation.y += delta * 0.55;
    }
  });

  if (productId === 'pixel-9-pro' || productId === 'pixel-9') {
    const isPro = productId === 'pixel-9-pro';
    return (
      <group ref={groupRef} rotation={[0.08, -0.5, 0]}>
        {/* Phone chassis */}
        <RoundedBox args={[1.15, 2.35, 0.14]} radius={0.1} smoothness={4}>
          <meshStandardMaterial color={color} roughness={0.25} metalness={0.35} />
        </RoundedBox>
        {/* Front OLED Display */}
        <RoundedBox args={[1.05, 2.22, 0.02]} radius={0.07} smoothness={3} position={[0, 0, 0.07]}>
          <meshStandardMaterial color="#111827" roughness={0.08} metalness={0.2} emissive="#1a2744" emissiveIntensity={0.4} />
        </RoundedBox>
        {/* Iconic Pixel Camera Bar on Rear */}
        <RoundedBox args={[0.96, 0.34, 0.09]} radius={0.14} smoothness={4} position={[0, 0.68, -0.09]}>
          <meshStandardMaterial color={accentColor} roughness={0.18} metalness={0.75} />
        </RoundedBox>
        {/* Camera Pill Glass */}
        <RoundedBox args={[0.82, 0.22, 0.03]} radius={0.09} smoothness={4} position={[0, 0.68, -0.13]}>
          <meshStandardMaterial color="#0f1115" roughness={0.05} metalness={0.6} />
        </RoundedBox>
        {/* Lenses */}
        {(isPro ? [-0.24, -0.02, 0.2] : [-0.16, 0.12]).map((lx, idx) => (
          <mesh key={idx} position={[lx, 0.68, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.02, 24]} />
            <meshStandardMaterial color="#1f2937" roughness={0.05} metalness={0.9} />
          </mesh>
        ))}
        {/* Subtle G logo */}
        <mesh position={[0, -0.05, -0.075]}>
          <ringGeometry args={[0.08, 0.12, 28]} />
          <meshStandardMaterial color={accentColor} roughness={0.2} metalness={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>
    );
  }

  if (productId === 'pixel-watch-3') {
    return (
      <group ref={groupRef} rotation={[0.25, -0.4, 0]}>
        {/* Watch Band Top & Bottom */}
        <RoundedBox args={[0.56, 1.05, 0.1]} radius={0.05} smoothness={3} position={[0, 0.95, -0.04]} rotation={[0.18, 0, 0]}>
          <meshStandardMaterial color={accentColor} roughness={0.65} metalness={0.05} />
        </RoundedBox>
        <RoundedBox args={[0.56, 1.05, 0.1]} radius={0.05} smoothness={3} position={[0, -0.95, -0.04]} rotation={[-0.18, 0, 0]}>
          <meshStandardMaterial color={accentColor} roughness={0.65} metalness={0.05} />
        </RoundedBox>
        {/* Pebble Metal Case */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.66, 0.62, 0.24, 48]} />
          <meshStandardMaterial color={color} roughness={0.18} metalness={0.82} />
        </mesh>
        {/* Domed Glass Display */}
        <mesh position={[0, 0, 0.1]} scale={[1, 1, 0.35]}>
          <sphereGeometry args={[0.62, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#0b101b" roughness={0.05} metalness={0.4} emissive="#1b3b6f" emissiveIntensity={0.35} />
        </mesh>
        {/* Tactile Crown */}
        <mesh position={[0.68, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.14, 20]} />
          <meshStandardMaterial color={color} roughness={0.2} metalness={0.85} />
        </mesh>
      </group>
    );
  }

  if (productId === 'pixel-buds-pro-2') {
    return (
      <group ref={groupRef} rotation={[0.15, -0.35, 0]}>
        {/* Pebble Charging Case */}
        <mesh scale={[1.1, 1.32, 0.62]} position={[-0.42, 0, 0]}>
          <sphereGeometry args={[0.72, 40, 32]} />
          <meshStandardMaterial color="#f6f4ef" roughness={0.35} metalness={0.05} />
        </mesh>
        {/* Left & Right Earbuds */}
        {[
          [0.58, 0.25, 0.15],
          [0.98, -0.22, -0.1],
        ].map(([x, y, z], i) => (
          <group key={i} position={[x, y, z]} rotation={[0.2, i === 0 ? -0.4 : 0.4, 0]}>
            <mesh>
              <sphereGeometry args={[0.26, 28, 24]} />
              <meshStandardMaterial color={color} roughness={0.32} metalness={0.12} />
            </mesh>
            {/* Outer Touch Cap */}
            <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.18, 0.2, 0.08, 24]} />
              <meshStandardMaterial color={accentColor} roughness={0.25} metalness={0.2} />
            </mesh>
            {/* Silicone Tip */}
            <mesh position={[0, -0.16, -0.18]} rotation={[0.8, 0, 0]}>
              <cylinderGeometry args={[0.09, 0.14, 0.2, 20]} />
              <meshStandardMaterial color="#d8dce0" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (productId === 'nest-thermostat') {
    return (
      <group ref={groupRef} rotation={[0.15, -0.3, 0]}>
        {/* Outer Stainless / Polished Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.05, 0.98, 0.38, 48]} />
          <meshStandardMaterial color={color} roughness={0.14} metalness={0.9} />
        </mesh>
        {/* Domed Borderless Crystal Display */}
        <mesh position={[0, 0, 0.17]} scale={[1, 1, 0.22]}>
          <sphereGeometry args={[0.98, 44, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#11161f" roughness={0.05} metalness={0.35} emissive="#0d3b66" emissiveIntensity={0.45} />
        </mesh>
        {/* Back Mounting Plate */}
        <mesh position={[0, 0, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.82, 0.82, 0.08, 36]} />
          <meshStandardMaterial color={accentColor} roughness={0.5} metalness={0.2} />
        </mesh>
      </group>
    );
  }

  // Nest Hub (2nd Gen)
  return (
    <group ref={groupRef} rotation={[0.12, -0.4, 0]}>
      {/* Fabric Speaker Base */}
      <RoundedBox args={[1.55, 0.52, 0.72]} radius={0.2} smoothness={4} position={[0, -0.45, -0.22]}>
        <meshStandardMaterial color={color} roughness={0.82} metalness={0.02} />
      </RoundedBox>
      {/* Floating 7-inch Display */}
      <group position={[0, 0.18, 0.14]} rotation={[-0.22, 0, 0]}>
        <RoundedBox args={[2.25, 1.38, 0.1]} radius={0.08} smoothness={4}>
          <meshStandardMaterial color="#f5f5f5" roughness={0.25} metalness={0.1} />
        </RoundedBox>
        <RoundedBox args={[2.06, 1.18, 0.02]} radius={0.05} smoothness={3} position={[0, 0, 0.05]}>
          <meshStandardMaterial color="#121826" roughness={0.08} metalness={0.25} emissive="#1d3557" emissiveIntensity={0.4} />
        </RoundedBox>
      </group>
    </group>
  );
};

export const ProductInspectorModal: React.FC<ProductInspectorModalProps> = ({
  initialProductId,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<StoreProduct['id'] | 'google-merch'>(() =>
    resolveInitialTab(initialProductId)
  );
  const [swatchIndexByProduct, setSwatchIndexByProduct] = useState<Record<string, number>>({});
  const [autoSpin, setAutoSpin] = useState(true);

  // Interactive simulated feature states
  const [cameraZoom, setCameraZoom] = useState<'0.5×' | '1×' | '5×'>('1×');
  const [geminiLiveOn, setGeminiLiveOn] = useState(false);
  const [watchMode, setWatchMode] = useState<'Cardio Load' | 'Readiness' | 'Steps'>('Cardio Load');
  const [ancMode, setAncMode] = useState<'Silent Seal 2.0 ANC' | 'Transparency' | 'Off'>('Silent Seal 2.0 ANC');
  const [nestTemp, setNestTemp] = useState(70);
  const [hubScene, setHubScene] = useState<'Morning' | 'Focus' | 'Evening'>('Morning');
  const [merchBag, setMerchBag] = useState<Record<string, number>>({});

  const activeProduct = useMemo(
    () => STORE_PRODUCTS.find((p) => p.id === activeTab) ?? STORE_PRODUCTS[0],
    [activeTab]
  );

  const activeSwatchIndex = swatchIndexByProduct[activeProduct.id] ?? 0;
  const activeSwatch = activeProduct.swatches[activeSwatchIndex] ?? activeProduct.swatches[0];

  const totalMerchCount = Object.values(merchBag).reduce((a, b) => a + b, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-shell" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="google-dots">
              <span style={{ background: '#4285F4' }} />
              <span style={{ background: '#EA4335' }} />
              <span style={{ background: '#FBBC04' }} />
              <span style={{ background: '#34A853' }} />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                Google Store Mountain View · Interactive Hands-On
              </div>
              <div style={{ fontSize: 12, color: '#5f6368' }}>
                360° 3D Hardware Inspector · Color Finishes · Live Feature Demos
              </div>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Product Switcher Strip */}
        <div style={{ padding: '12px 22px 6px', borderBottom: '1px solid rgba(15,23,42,0.06)' }}>
          <div className="tab-strip">
            {STORE_PRODUCTS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`tab-chip ${activeTab === p.id ? 'active' : ''}`}
                onClick={() => setActiveTab(p.id)}
              >
                {p.name.replace(' (4th Gen)', '').replace(' (2nd Gen)', '')}
              </button>
            ))}
            <button
              type="button"
              className={`tab-chip ${activeTab === 'google-merch' ? 'active' : ''}`}
              onClick={() => setActiveTab('google-merch')}
            >
              Google Merch {totalMerchCount > 0 ? `(${totalMerchCount})` : ''}
            </button>
          </div>
        </div>

        <div className="modal-body">
          {activeTab === 'google-merch' ? (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 14,
                }}
              >
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700 }}>
                    Exclusive Mountain View Google Merch
                  </h3>
                  <p style={{ fontSize: 13, color: '#5f6368' }}>
                    Available on the oak display spine inside Google Store at Gradient Canopy.
                  </p>
                </div>
                {totalMerchCount > 0 && (
                  <span className="badge badge-blue">
                    <ShoppingBag size={12} />
                    {totalMerchCount} in virtual bag
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                  gap: 14,
                }}
              >
                {GOOGLE_MERCH_ITEMS.map((item) => {
                  const qty = merchBag[item.id] ?? 0;
                  return (
                    <div
                      key={item.id}
                      style={{
                        border: '1px solid rgba(15,23,42,0.09)',
                        borderRadius: 16,
                        padding: 16,
                        background: '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            height: 72,
                            borderRadius: 12,
                            background: `${item.color}18`,
                            border: `1px solid ${item.color}33`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0 16px',
                            marginBottom: 12,
                          }}
                        >
                          <ShoppingBag size={28} color={item.color} />
                          <span className="badge badge-neutral">{item.tag}</span>
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 14.5, marginBottom: 4 }}>
                          {item.name}
                        </div>
                        <p style={{ fontSize: 12.5, color: '#5f6368', lineHeight: 1.45 }}>
                          {item.description}
                        </p>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginTop: 6,
                        }}
                      >
                        <span style={{ fontWeight: 700, fontSize: 15 }}>${item.price}</span>
                        <button
                          type="button"
                          className={`hud-btn ${qty > 0 ? 'active' : ''}`}
                          onClick={() =>
                            setMerchBag((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }))
                          }
                        >
                          {qty > 0 ? (
                            <>
                              <Check size={14} /> Added ({qty})
                            </>
                          ) : (
                            <>
                              <Plus size={14} /> Add to Bag
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(290px, 1.05fr) minmax(300px, 1fr)',
                gap: 22,
                alignItems: 'start',
              }}
            >
              {/* Left: 3D Turntable Viewer + Swatches */}
              <div>
                <div
                  style={{
                    position: 'relative',
                    height: 310,
                    borderRadius: 18,
                    background: 'radial-gradient(circle at 50% 35%, #f8fafc 0%, #e6edf5 100%)',
                    border: '1px solid rgba(15, 23, 42, 0.08)',
                    overflow: 'hidden',
                  }}
                >
                  <Canvas camera={{ position: [0, 0.35, 3.8], fov: 40 }}>
                    <ambientLight intensity={0.9} />
                    <directionalLight position={[4, 5, 5]} intensity={1.4} />
                    <directionalLight position={[-4, -2, -4]} intensity={0.5} color="#dbeafe" />
                    <ProductMesh
                      productId={activeProduct.id}
                      color={activeSwatch.hex}
                      accentColor={activeSwatch.accentHex ?? activeSwatch.hex}
                      autoSpin={autoSpin}
                    />
                    <OrbitControls enablePan={false} minDistance={2.2} maxDistance={6.2} />
                  </Canvas>

                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      display: 'flex',
                      gap: 6,
                    }}
                  >
                    <span className="badge badge-neutral" style={{ background: 'rgba(255,255,255,0.85)' }}>
                      Drag to rotate · Scroll to zoom
                    </span>
                  </div>

                  <button
                    type="button"
                    className={`hud-btn ${autoSpin ? 'active' : ''}`}
                    style={{ position: 'absolute', bottom: 10, right: 10, padding: '5px 10px' }}
                    onClick={() => setAutoSpin((v) => !v)}
                  >
                    <RotateCw size={13} />
                    {autoSpin ? 'Spinning' : 'Paused'}
                  </button>
                </div>

                {/* Color Swatches */}
                <div
                  style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: 14,
                    background: '#f8f9fa',
                    border: '1px solid rgba(15,23,42,0.06)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 10,
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#5f6368' }}>
                      Finish Color
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#202124' }}>
                      {activeSwatch.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    {activeProduct.swatches.map((sw, idx) => (
                      <button
                        key={sw.name}
                        type="button"
                        className={`swatch-btn ${idx === activeSwatchIndex ? 'active' : ''}`}
                        style={{ background: sw.hex }}
                        title={sw.name}
                        onClick={() =>
                          setSwatchIndexByProduct((prev) => ({
                            ...prev,
                            [activeProduct.id]: idx,
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>

                {/* Interactive Simulated Feature Demo */}
                <div
                  style={{
                    marginTop: 12,
                    padding: 14,
                    borderRadius: 14,
                    background: '#181c24',
                    color: '#ffffff',
                  }}
                >
                  {activeProduct.demoType === 'pixel-camera' && (
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Camera size={14} color="#8ab4f8" /> Simulated Pixel Camera & Gemini Live
                        </span>
                        <button
                          type="button"
                          onClick={() => setGeminiLiveOn((v) => !v)}
                          style={{
                            border: 'none',
                            borderRadius: 999,
                            padding: '4px 10px',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                            background: geminiLiveOn ? '#4285F4' : 'rgba(255,255,255,0.14)',
                            color: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Sparkles size={11} /> {geminiLiveOn ? 'Gemini Live On' : 'Try Gemini Live'}
                        </button>
                      </div>
                      <div
                        style={{
                          height: 76,
                          borderRadius: 10,
                          background:
                            cameraZoom === '5×'
                              ? 'linear-gradient(135deg, #2b4c7e, #698254)'
                              : cameraZoom === '0.5×'
                                ? 'linear-gradient(135deg, #8ab4f8, #d4b48c)'
                                : 'linear-gradient(135deg, #4285F4, #34A853)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 10,
                          textAlign: 'center',
                          fontSize: 12,
                        }}
                      >
                        {geminiLiveOn
                          ? '“That’s Marc Fornes’ The Orb — 6,441 aluminum panels joined with 217,847 rivets!”'
                          : `Gradient Canopy Viewfinder (${cameraZoom} Optical · Super Actua HDR)`}
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 8, justifyContent: 'center' }}>
                        {(['0.5×', '1×', '5×'] as const).map((z) => (
                          <button
                            key={z}
                            type="button"
                            onClick={() => setCameraZoom(z)}
                            style={{
                              border: 'none',
                              borderRadius: 999,
                              padding: '4px 12px',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              background: cameraZoom === z ? '#ffffff' : 'rgba(255,255,255,0.14)',
                              color: cameraZoom === z ? '#202124' : '#e8eaed',
                            }}
                          >
                            {z}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeProduct.demoType === 'watch-fitness' && (
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Watch size={14} color="#34A853" /> Simulated Fitbit Live Tile
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <div>
                          <div style={{ fontSize: 22, fontWeight: 700, color: '#81c995' }}>
                            {watchMode === 'Cardio Load' ? '84 · Optimal' : watchMode === 'Readiness' ? '92 / 100' : '8,420 steps'}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#9aa0a6' }}>
                            {watchMode === 'Cardio Load'
                              ? 'Target zone reached on North Bayshore Green Loop'
                              : watchMode === 'Readiness'
                                ? 'Great recovery · Ready for peak performance'
                                : '3.8 miles walked around Gradient Canopy'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {(['Cardio Load', 'Readiness', 'Steps'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setWatchMode(m)}
                              style={{
                                border: 'none',
                                borderRadius: 8,
                                padding: '4px 8px',
                                fontSize: 11,
                                cursor: 'pointer',
                                background: watchMode === m ? '#34A853' : 'rgba(255,255,255,0.12)',
                                color: '#fff',
                              }}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeProduct.demoType === 'buds-anc' && (
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Headphones size={14} color="#8ab4f8" /> Tensor A1 Sound Mode Demo
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {(['Silent Seal 2.0 ANC', 'Transparency', 'Off'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setAncMode(mode)}
                            style={{
                              border: 'none',
                              borderRadius: 999,
                              padding: '6px 12px',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              background: ancMode === mode ? '#4285F4' : 'rgba(255,255,255,0.12)',
                              color: '#fff',
                            }}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                      <div style={{ marginTop: 8, fontSize: 11.5, color: '#bdc1c6' }}>
                        {ancMode === 'Silent Seal 2.0 ANC'
                          ? 'Adapting 3 million times/sec to silence plaza bustle.'
                          : ancMode === 'Transparency'
                            ? 'Natural café ambiance & barista conversation audible.'
                            : 'Passive acoustic seal · Up to 12h listening.'}
                      </div>
                    </div>
                  )}

                  {activeProduct.demoType === 'nest-dial' && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Thermometer size={14} color="#fbbc04" /> Nest Interactive Dial
                        </div>
                        <div style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}>
                          {nestTemp}°F{' '}
                          <span style={{ fontSize: 12, color: '#81c995', fontWeight: 500 }}>
                            {nestTemp <= 69 ? '· Eco Leaf Active' : '· Comfort Heating'}
                          </span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => setNestTemp((t) => Math.max(60, t - 1))}
                          className="modal-close-btn"
                          style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
                        >
                          <Minus size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setNestTemp((t) => Math.min(78, t + 1))}
                          className="modal-close-btn"
                          style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>
                  )}

                  {activeProduct.demoType === 'nest-hub' && (
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Home size={14} color="#8ab4f8" /> Matter Smart Home Scene
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {(['Morning', 'Focus', 'Evening'] as const).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => setHubScene(sc)}
                            style={{
                              border: 'none',
                              borderRadius: 999,
                              padding: '5px 12px',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              background: hubScene === sc ? '#4285F4' : 'rgba(255,255,255,0.12)',
                              color: '#fff',
                            }}
                          >
                            {sc}
                          </button>
                        ))}
                      </div>
                      <div style={{ marginTop: 8, fontSize: 11.5, color: '#bdc1c6' }}>
                        {hubScene === 'Morning'
                          ? 'Blinds 100% open · Espresso machine warming · Mountain View 68°F'
                          : hubScene === 'Focus'
                            ? 'Do Not Disturb on · Ambient oak playlist · Desk lamp warm'
                            : 'Soft golden dimming · Sleep Sensing armed via Soli radar'}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Product Info & Real Specifications */}
              <div>
                <span className="badge badge-blue">{activeProduct.category}</span>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 24,
                    fontWeight: 700,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  {activeProduct.name}
                </h2>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a73e8', marginBottom: 8 }}>
                  {activeProduct.price}
                </div>
                <p style={{ fontSize: 13.5, color: '#3c4043', lineHeight: 1.55, marginBottom: 16 }}>
                  {activeProduct.description}
                </p>

                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#5f6368',
                    marginBottom: 8,
                  }}
                >
                  Key Specifications
                </div>
                <div
                  style={{
                    border: '1px solid rgba(15,23,42,0.08)',
                    borderRadius: 14,
                    overflow: 'hidden',
                  }}
                >
                  {activeProduct.specs.map((sp, i) => (
                    <div
                      key={sp.label}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '115px 1fr',
                        gap: 10,
                        padding: '10px 14px',
                        fontSize: 12.5,
                        background: i % 2 === 0 ? '#ffffff' : '#f8f9fa',
                        borderBottom:
                          i < activeProduct.specs.length - 1
                            ? '1px solid rgba(15,23,42,0.06)'
                            : 'none',
                      }}
                    >
                      <span style={{ fontWeight: 600, color: '#5f6368' }}>{sp.label}</span>
                      <span style={{ color: '#202124' }}>{sp.value}</span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: 14,
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: '#e6f4ea',
                    color: '#137333',
                    fontSize: 12,
                    lineHeight: 1.45,
                  }}
                >
                  <strong>Google Store Mountain View:</strong> All curved oak display fixtures by
                  Aidlin Darling Design are FSC-certified & LBC Red List Free.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
