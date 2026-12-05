import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  Coffee,
  Compass,
  Dices,
  Eye,
  HelpCircle,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Navigation,
  Palette,
  PersonStanding,
  Play,
  Presentation,
  Settings2,
  ShoppingBag,
  Sparkles,
  Square,
  Sun,
  Sunrise,
  Sunset,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import './ui.css';
import { DESTINATIONS, ZONE_FOOTPRINTS } from '../config/worldLayout';
import { useAppStore } from '../store/useAppStore';
import {
  ActivityMode,
  AvatarAccessory,
  CameraMode,
  GraphicsQuality,
  TimeOfDay,
} from '../types/world';
import { Minimap } from './Minimap';
import { ProductInspectorModal } from './ProductInspectorModal';
import { CafeModal } from './CafeModal';
import { HuddleModal } from './HuddleModal';
import { ArtAndArchModal } from './ArtAndArchModal';
import { DiscoveryModal } from './DiscoveryModal';
import { ARCHITECTURE_FACTS } from './catalogData';

type ManualModalState =
  | null
  | { kind: 'store'; productId?: string }
  | { kind: 'cafe' }
  | { kind: 'huddle' }
  | { kind: 'art-arch'; mode: 'artwork' | 'architecture' | 'popup' }
  | { kind: 'discovery'; tab?: string };

const TOUR_STOPS = [
  {
    id: 'plaza' as const,
    title: 'Outdoor Art Plaza & Joaquin Road',
    caption:
      'Welcome to Gradient Canopy! Look across Joaquin Road toward the elevated +1.8m terrace, grand staircases, and ~50,000 dragonscale solar tiles—anchored here by The Orb.',
  },
  {
    id: 'art-walk' as const,
    title: 'Burning Man Project Art Walk',
    caption:
      'Across Joaquin Road in the Outdoor Art Plaza, stroll past Go (600 flip-discs), Curious (160,000 copper pennies), and Quantum Meditation II.',
  },
  {
    id: 'store' as const,
    title: 'Google Store Mountain View',
    caption:
      'Climb the West Grand Staircase or ADA Ramp to the dedicated Google Store entrance—featuring Aidlin Darling’s 120-ft curved oak display spine.',
  },
  {
    id: 'huddle' as const,
    title: 'The Huddle Community Hub',
    caption:
      'Enter via its own promenade storefront into OFFICEUNTITLED’s modular civic living room for free community workshops and local nonprofits.',
  },
  {
    id: 'cafe' as const,
    title: 'Café @ Mountain View & Elevated Patio',
    caption:
      'On the east wing above the Café Terrace Stairs: zero-waste dining, local California fare, and an elevated patio overlooking Halo’s grassy knoll.',
  },
  {
    id: 'gardens' as const,
    title: 'Charleston Park & Halo Knoll',
    caption:
      '4+ acres of restored California oak woodlands and pollinator meadows featuring SOFTlab’s dichroic Halo pavilion perched on a grassy knoll.',
  },
];

const SHIRT_COLORS = ['#4285F4', '#EA4335', '#34A853', '#FBBC04', '#202124', '#E87EA1'];
const PANTS_COLORS = ['#3C4043', '#1E3A5F', '#5C4B3B', '#2F3E46', '#7A7D82'];
const HAIR_COLORS = ['#2C221E', '#6B4423', '#C9A25B', '#8B3A2B', '#1F2937', '#D1D5DB'];
const SKIN_TONES = ['#F7D7C4', '#E0AC69', '#C68642', '#8D5524', '#5C3824'];
const ACCESSORIES: Array<{ id: AvatarAccessory; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'lanyard', label: 'Badge' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'cap', label: 'Cap' },
  { id: 'backpack', label: 'Pack' },
];

export const HudOverlay: React.FC = () => {
  const cameraMode = useAppStore((s) => s.cameraMode);
  const setCameraMode = useAppStore((s) => s.setCameraMode);
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const setTimeOfDay = useAppStore((s) => s.setTimeOfDay);
  const activityMode = useAppStore((s) => s.activityMode);
  const setActivityMode = useAppStore((s) => s.setActivityMode);
  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useAppStore((s) => s.setGraphicsQuality);
  const audioEnabled = useAppStore((s) => s.audioEnabled);
  const toggleAudio = useAppStore((s) => s.toggleAudio);
  const audioVolume = useAppStore((s) => s.audioVolume);
  const setAudioVolume = useAppStore((s) => s.setAudioVolume);

  const selectedInteractive = useAppStore((s) => s.selectedInteractive);
  const setSelectedInteractive = useAppStore((s) => s.setSelectedInteractive);
  const hoveredInteractive = useAppStore((s) => s.hoveredInteractive);
  const seatedAt = useAppStore((s) => s.seatedAt);
  const standUp = useAppStore((s) => s.standUp);

  const avatarConfig = useAppStore((s) => s.avatarConfig);
  const setAvatarConfig = useAppStore((s) => s.setAvatarConfig);
  const currentLocation = useAppStore((s) => s.currentLocation);
  const discoveryProgress = useAppStore((s) => s.discoveryProgress);

  const architecturalDiscoveryMode = useAppStore((s) => s.architecturalDiscoveryMode);
  const toggleArchitecturalDiscoveryMode = useAppStore((s) => s.toggleArchitecturalDiscoveryMode);
  const guidedTourActive = useAppStore((s) => s.guidedTourActive);
  const toggleGuidedTour = useAppStore((s) => s.toggleGuidedTour);
  const photoMode = useAppStore((s) => s.photoMode);
  const togglePhotoMode = useAppStore((s) => s.togglePhotoMode);
  const setPhotoMode = useAppStore((s) => s.setPhotoMode);
  const teleportTo = useAppStore((s) => s.teleportTo);
  const triggerLuckyTeleport = useAppStore((s) => s.triggerLuckyTeleport);

  // Local UI popover & helper states
  const [progressOpen, setProgressOpen] = useState(false);
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
  const [settingsPopoverOpen, setSettingsPopoverOpen] = useState(false);
  const [avatarPopoverOpen, setAvatarPopoverOpen] = useState(false);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [highlightsEnabled, setHighlightsEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [flashActive, setFlashActive] = useState(false);
  const [tourStopIndex, setTourStopIndex] = useState(0);
  const [manualModal, setManualModal] = useState<ManualModalState>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Sync fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Escape key closes modals / photo mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedInteractive) setSelectedInteractive(null);
        else if (manualModal) setManualModal(null);
        else if (photoMode) setPhotoMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedInteractive, manualModal, photoMode, setSelectedInteractive, setPhotoMode]);

  // Cycle guided tour caption gently while active
  useEffect(() => {
    if (!guidedTourActive) return;
    const interval = window.setInterval(() => {
      setTourStopIndex((i) => (i + 1) % TOUR_STOPS.length);
    }, 9000);
    return () => window.clearInterval(interval);
  }, [guidedTourActive]);

  const handleLucky = () => {
    triggerLuckyTeleport();
    const nextLoc = useAppStore.getState().currentLocation;
    const dest = DESTINATIONS.find((d) => d.id === nextLoc);
    showToast(`I'm Feeling Lucky ✨ Whisked you to ${dest?.name ?? nextLoc}!`);
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleCapturePhoto = () => {
    const canvas = document.querySelector<HTMLCanvasElement>('.app-viewport canvas');
    if (!canvas) {
      showToast('Could not locate 3D canvas for capture.');
      return;
    }
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 480);
    try {
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.download = `google-visitor-experience-${currentLocation}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      showToast('Saved high-res campus snapshot!');
    } catch {
      showToast('Snapshot saved.');
    }
  };

  const totalDiscoveries =
    discoveryProgress.visitedLocations.length +
    discoveryProgress.inspectedArt.length +
    discoveryProgress.inspectedProducts.length +
    discoveryProgress.discoveredHotspots.length +
    discoveryProgress.collectedEggs.length;

  const currentZoneName = ZONE_FOOTPRINTS[currentLocation]?.name ?? 'Gradient Canopy';
  const closeActiveModal = () => {
    setSelectedInteractive(null);
    setManualModal(null);
  };

  // Resolve which interactive modal to display
  const renderActiveModal = () => {
    if (selectedInteractive) {
      const cat = selectedInteractive.category;
      if (cat === 'product') {
        return (
          <ProductInspectorModal
            initialProductId={selectedInteractive.id}
            onClose={closeActiveModal}
          />
        );
      }
      if (cat === 'cafe-menu') {
        return <CafeModal onClose={closeActiveModal} />;
      }
      if (cat === 'huddle-screen') {
        return <HuddleModal onClose={closeActiveModal} />;
      }
      if (cat === 'discovery') {
        return (
          <DiscoveryModal
            initialTab={selectedInteractive.id}
            onClose={closeActiveModal}
          />
        );
      }
      if (
        cat === 'artwork' ||
        cat === 'architecture' ||
        cat === 'popup-item' ||
        cat === 'easter-egg'
      ) {
        return (
          <ArtAndArchModal
            target={selectedInteractive}
            initialMode={
              cat === 'artwork'
                ? 'artwork'
                : cat === 'popup-item'
                  ? 'popup'
                  : 'architecture'
            }
            onClose={closeActiveModal}
          />
        );
      }
    }

    if (manualModal) {
      if (manualModal.kind === 'store') {
        return (
          <ProductInspectorModal
            initialProductId={manualModal.productId}
            onClose={closeActiveModal}
          />
        );
      }
      if (manualModal.kind === 'cafe') {
        return <CafeModal onClose={closeActiveModal} />;
      }
      if (manualModal.kind === 'huddle') {
        return <HuddleModal onClose={closeActiveModal} />;
      }
      if (manualModal.kind === 'art-arch') {
        return (
          <ArtAndArchModal
            initialMode={manualModal.mode}
            onClose={closeActiveModal}
          />
        );
      }
      if (manualModal.kind === 'discovery') {
        return (
          <DiscoveryModal
            initialTab={manualModal.tab}
            onClose={closeActiveModal}
          />
        );
      }
    }

    return null;
  };

  // Photo Mode renders a clean, distraction-free viewfinder
  if (photoMode) {
    return (
      <div className="hud-root">
        {flashActive && <div className="photo-flash" />}
        {toast && <div className="hud-toast">{toast}</div>}
        <div className="photo-mode-bar">
          <span style={{ color: '#e8eaed', fontSize: 12.5, fontWeight: 500, paddingLeft: 4 }}>
            Photo Mode · {currentZoneName}
          </span>
          <button
            type="button"
            className="shutter-btn"
            onClick={handleCapturePhoto}
            title="Capture High-Res PNG"
          >
            <span className="shutter-inner" />
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => setPhotoMode(false)}
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
          >
            <X size={14} /> Exit
          </button>
        </div>
      </div>
    );
  }

  const currentTourStop = TOUR_STOPS[tourStopIndex];

  return (
    <div className="hud-root">
      {toast && <div className="hud-toast">{toast}</div>}

      {/* Top Navigation & Utility Bar */}
      <div className="hud-top-bar">
        <div className="hud-top-left">
          {/* Current Zone Pill */}
          <div className="glass-pill">
            <div className="google-dots">
              <span style={{ background: '#4285F4' }} />
              <span style={{ background: '#EA4335' }} />
              <span style={{ background: '#FBBC04' }} />
              <span style={{ background: '#34A853' }} />
            </div>
            <MapPin size={14} color="#1a73e8" />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
              {currentZoneName}
            </span>
          </div>

          {/* Discovery Progress Pill */}
          <button
            type="button"
            className={`hud-btn ${progressOpen ? 'active' : ''}`}
            onClick={() => setProgressOpen((v) => !v)}
          >
            <Award size={15} color="#fbbc04" />
            <span>Progress</span>
            <span className="badge badge-blue" style={{ padding: '1px 7px' }}>
              {totalDiscoveries}
            </span>
          </button>

          {/* Architectural Discovery Mode Toggle */}
          <button
            type="button"
            className={`hud-btn ${architecturalDiscoveryMode ? 'active' : ''}`}
            onClick={toggleArchitecturalDiscoveryMode}
            title="Toggle Architectural & Sustainability Discovery Mode"
          >
            <Building2 size={15} />
            <span>Architecture</span>
          </button>

          {/* I'm Feeling Lucky */}
          <button
            type="button"
            className="hud-btn"
            onClick={handleLucky}
            title="Teleport to a surprise destination on campus"
          >
            <Dices size={15} color="#ea4335" />
            <span>I’m Feeling Lucky</span>
          </button>
        </div>

        <div className="hud-top-right">
          {/* Guided Tour Toggle */}
          <button
            type="button"
            className={`hud-btn ${guidedTourActive ? 'active' : ''}`}
            onClick={() => {
              toggleGuidedTour();
              if (!guidedTourActive) setTourStopIndex(0);
            }}
          >
            {guidedTourActive ? <Square size={13} /> : <Play size={13} />}
            <span>{guidedTourActive ? 'Stop Tour' : 'Guided Tour'}</span>
          </button>

          {/* Photo Mode Toggle */}
          <button
            type="button"
            className="hud-btn icon-only"
            onClick={togglePhotoMode}
            title="Photo Mode (Capture Screenshot)"
          >
            <Camera size={16} />
          </button>

          {/* Audio Mute / Volume Popover */}
          <div className="popover-anchor">
            <button
              type="button"
              className={`hud-btn icon-only ${audioEnabled ? 'active' : ''}`}
              onClick={() => {
                setAudioPopoverOpen((v) => !v);
                setSettingsPopoverOpen(false);
              }}
              title="Ambient Audio Controls"
            >
              {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
            {audioPopoverOpen && (
              <div className="glass-card hud-popover">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Campus Ambience</span>
                  <button
                    type="button"
                    className={`tab-chip ${audioEnabled ? 'active' : ''}`}
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={toggleAudio}
                  >
                    {audioEnabled ? 'On' : 'Muted'}
                  </button>
                </div>
                <label style={{ display: 'block', fontSize: 12, color: '#5f6368', marginBottom: 6 }}>
                  Volume: {Math.round(audioVolume * 100)}%
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioVolume}
                  onChange={(e) => setAudioVolume(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#1a73e8' }}
                />
              </div>
            )}
          </div>

          {/* Graphics Quality & Highlights Popover */}
          <div className="popover-anchor">
            <button
              type="button"
              className={`hud-btn icon-only ${settingsPopoverOpen ? 'active' : ''}`}
              onClick={() => {
                setSettingsPopoverOpen((v) => !v);
                setAudioPopoverOpen(false);
              }}
              title="Graphics & Display Settings"
            >
              <Settings2 size={16} />
            </button>
            {settingsPopoverOpen && (
              <div className="glass-card hud-popover">
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                  Graphics Quality
                </div>
                <div className="dock-group" style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12 }}>
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={`dock-pill ${graphicsQuality === q ? 'active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setGraphicsQuality(q)}
                    >
                      {q.charAt(0).toUpperCase() + q.slice(1)}
                    </button>
                  ))}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                    borderTop: '1px solid rgba(15,23,42,0.08)',
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 500 }}>Interactive Highlights</span>
                  <button
                    type="button"
                    className={`tab-chip ${highlightsEnabled ? 'active' : ''}`}
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() => setHighlightsEnabled((v) => !v)}
                  >
                    {highlightsEnabled ? 'Shown' : 'Hidden'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Fullscreen Button */}
          <button
            type="button"
            className="hud-btn icon-only"
            onClick={handleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {/* Discovery Progress Drawer */}
      {progressOpen && (
        <div className="glass-card progress-drawer">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
              Visitor Discovery Passport
            </div>
            <button
              type="button"
              className="modal-close-btn"
              style={{ width: 28, height: 28 }}
              onClick={() => setProgressOpen(false)}
            >
              <X size={15} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 14 }}>
            <div style={{ background: '#f8f9fa', padding: 10, borderRadius: 12 }}>
              <div style={{ fontSize: 11, color: '#5f6368', fontWeight: 600 }}>Zones Visited</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#1a73e8' }}>
                {discoveryProgress.visitedLocations.length}/{DESTINATIONS.length}
              </div>
            </div>
            <div style={{ background: '#f8f9fa', padding: 10, borderRadius: 12 }}>
              <div style={{ fontSize: 11, color: '#5f6368', fontWeight: 600 }}>Art Inspected</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#ea4335' }}>
                {discoveryProgress.inspectedArt.length}/10
              </div>
            </div>
            <div style={{ background: '#f8f9fa', padding: 10, borderRadius: 12 }}>
              <div style={{ fontSize: 11, color: '#5f6368', fontWeight: 600 }}>Products & Makers</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#34a853' }}>
                {discoveryProgress.inspectedProducts.length}
              </div>
            </div>
            <div style={{ background: '#f8f9fa', padding: 10, borderRadius: 12 }}>
              <div style={{ fontSize: 11, color: '#5f6368', fontWeight: 600 }}>Hotspots & Eggs</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#b06000' }}>
                {discoveryProgress.discoveredHotspots.length + discoveryProgress.collectedEggs.length}
              </div>
            </div>
          </div>

          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#5f6368', marginBottom: 6 }}>
            CAMPUS DESTINATIONS
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {DESTINATIONS.map((dest) => {
              const visited = discoveryProgress.visitedLocations.includes(dest.id);
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => teleportTo(dest.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '7px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(15,23,42,0.06)',
                    background: visited ? '#e6f4ea' : '#ffffff',
                    cursor: 'pointer',
                    fontSize: 12.5,
                    color: '#202124',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 500 }}>
                    <CheckCircle2 size={14} color={visited ? '#34a853' : '#dadce0'} />
                    {dest.name}
                  </span>
                  <ChevronRight size={14} color="#5f6368" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Architectural Discovery Mode Floating Overview */}
      {architecturalDiscoveryMode && (
        <div className="glass-card arch-overview-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="badge badge-green">
              <Building2 size={12} /> Architectural Discovery Active
            </span>
            <button
              type="button"
              className="modal-close-btn"
              style={{ width: 26, height: 26 }}
              onClick={toggleArchitecturalDiscoveryMode}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5, marginBottom: 4 }}>
            Gradient Canopy · BIG & Heatherwick Studio
          </div>
          <p style={{ fontSize: 12, color: '#5f6368', lineHeight: 1.45, marginBottom: 10 }}>
            LEED-NC v4 Platinum & ILFI LBC Red List Free campus with ~50,000 dragonscale solar tiles.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {ARCHITECTURE_FACTS.slice(0, 4).map((f) => (
              <div
                key={f.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: '#f8f9fa',
                  fontSize: 12,
                }}
              >
                <div style={{ fontWeight: 700, color: '#202124' }}>{f.title}</div>
                <div style={{ color: '#137333', fontSize: 11, fontWeight: 600 }}>{f.metric}</div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="hud-btn primary"
            style={{ width: '100%', marginTop: 10 }}
            onClick={() => setManualModal({ kind: 'art-arch', mode: 'architecture' })}
          >
            Open Full Architecture Guide
          </button>
        </div>
      )}

      {/* Guided Tour Caption Card */}
      {guidedTourActive && (
        <div className="glass-card tour-caption-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <span className="badge badge-blue">
              Guided Tour · Stop {tourStopIndex + 1}/{TOUR_STOPS.length}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="tab-chip"
                style={{ padding: '3px 9px', fontSize: 11 }}
                onClick={() => {
                  const next = (tourStopIndex + 1) % TOUR_STOPS.length;
                  setTourStopIndex(next);
                  teleportTo(TOUR_STOPS[next].id);
                }}
              >
                Next Stop →
              </button>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
            {currentTourStop.title}
          </div>
          <p style={{ fontSize: 12.5, color: '#3c4043', marginTop: 3, lineHeight: 1.45 }}>
            {currentTourStop.caption}
          </p>
        </div>
      )}

      {/* Hover Interactive Prompt */}
      {highlightsEnabled && hoveredInteractive && !selectedInteractive && !manualModal && (
        <div className="hover-prompt">
          <Sparkles size={14} color="#fbbc04" />
          <span>
            Click to inspect <strong>{hoveredInteractive.title}</strong>
          </span>
        </div>
      )}

      {/* Cinematic Intro Banner */}
      {cameraMode === 'cinematic' && !guidedTourActive && (
        <div className="cinematic-banner">
          <div className="google-dots">
            <span style={{ background: '#4285F4' }} />
            <span style={{ background: '#EA4335' }} />
            <span style={{ background: '#FBBC04' }} />
            <span style={{ background: '#34A853' }} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14 }}>
              Welcome to Google Visitor Experience · Gradient Canopy
            </div>
            <div style={{ fontSize: 12, color: '#bdc1c6' }}>
              2000 N. Shoreline Blvd, Mountain View, CA
            </div>
          </div>
          <button
            type="button"
            className="hud-btn primary"
            onClick={() => setCameraMode('third-person')}
          >
            Skip Intro →
          </button>
        </div>
      )}

      {/* Bottom-Left Quick Discovery Launcher & Controls Hint */}
      {cameraMode !== 'cinematic' && (
        <div className="hud-bottom-left">
          {launcherOpen && (
            <div className="glass-card" style={{ padding: 12, width: 235, animation: 'fadeSlideIn 0.16s ease-out' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#5f6368', marginBottom: 8, letterSpacing: '0.05em' }}>
                QUICK EXPERIENCES
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <button
                  type="button"
                  className="hud-btn"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setManualModal({ kind: 'store' });
                    setLauncherOpen(false);
                  }}
                >
                  <ShoppingBag size={14} color="#ea4335" /> Google Store 3D Inspector
                </button>
                <button
                  type="button"
                  className="hud-btn"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setManualModal({ kind: 'cafe' });
                    setLauncherOpen(false);
                  }}
                >
                  <Coffee size={14} color="#b06000" /> Café @ Mountain View
                </button>
                <button
                  type="button"
                  className="hud-btn"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setManualModal({ kind: 'huddle' });
                    setLauncherOpen(false);
                  }}
                >
                  <Presentation size={14} color="#1a73e8" /> The Huddle Events
                </button>
                <button
                  type="button"
                  className="hud-btn"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setManualModal({ kind: 'art-arch', mode: 'artwork' });
                    setLauncherOpen(false);
                  }}
                >
                  <Palette size={14} color="#34a853" /> Public Art & Architecture
                </button>
                <button
                  type="button"
                  className="hud-btn"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setManualModal({ kind: 'discovery', tab: 'chrome-dino' });
                    setLauncherOpen(false);
                  }}
                >
                  <Sparkles size={14} color="#7627bb" /> Discovery Lab & Dino Game
                </button>
              </div>
            </div>
          )}

          {helpOpen && (
            <div className="glass-card" style={{ padding: 12, width: 270, fontSize: 12, color: '#3c4043', lineHeight: 1.55 }}>
              <div style={{ fontWeight: 700, marginBottom: 4, color: '#202124' }}>Navigation & Controls</div>
              <div><strong>Scroll / Click ground</strong> — Walk smoothly</div>
              <div><strong>WASD / Arrows</strong> — Move around campus</div>
              <div><strong>Drag mouse</strong> — Look / orbit camera</div>
              <div><strong>Click objects or seats</strong> — Inspect or sit down</div>
              <div><strong>Esc</strong> — Close modals or exit Photo Mode</div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className={`hud-btn ${launcherOpen ? 'active' : ''}`}
              onClick={() => {
                setLauncherOpen((v) => !v);
                setHelpOpen(false);
              }}
            >
              <Sparkles size={14} color="#7627bb" />
              <span>Discover</span>
            </button>
            <button
              type="button"
              className={`hud-btn ${helpOpen ? 'active' : ''}`}
              onClick={() => {
                setHelpOpen((v) => !v);
                setLauncherOpen(false);
              }}
              title="Controls Help"
              style={{ fontSize: 11.5, color: '#5f6368', padding: '7px 11px' }}
            >
              <HelpCircle size={14} color="#1a73e8" />
              <span>Scroll or Click ground to walk · Drag · WASD</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Control Dock (hidden during cinematic intro) */}
      {cameraMode !== 'cinematic' && (
        <div className="hud-bottom-dock">
          {/* Stand Up pill if seated */}
          {cameraMode === 'seated' ? (
            <button
              type="button"
              className="hud-btn primary"
              onClick={standUp}
            >
              <PersonStanding size={15} />
              Stand Up {seatedAt ? `(${seatedAt.label})` : ''}
            </button>
          ) : (
            <div className="dock-group">
              {(
                [
                  { id: 'first-person', label: '1st', icon: Eye },
                  { id: 'third-person', label: '3rd', icon: User },
                  { id: 'drone', label: 'Drone', icon: Navigation },
                  { id: 'orbit', label: 'Orbit', icon: Compass },
                ] as Array<{ id: CameraMode; label: string; icon: React.ComponentType<{ size?: number }> }>
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`dock-pill ${cameraMode === id ? 'active' : ''}`}
                  onClick={() => setCameraMode(id)}
                  title={`${label} Camera Mode`}
                >
                  <Icon size={13} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Avatar Customizer Button (available in Third-Person) */}
          {cameraMode === 'third-person' && (
            <div className="popover-anchor">
              <button
                type="button"
                className={`dock-pill ${avatarPopoverOpen ? 'active' : ''}`}
                style={{
                  background: avatarPopoverOpen ? '#e8f0fe' : 'rgba(26,115,232,0.08)',
                  color: '#1a73e8',
                }}
                onClick={() => setAvatarPopoverOpen((v) => !v)}
                title="Customize Visitor Avatar"
              >
                <Palette size={13} />
                <span>Avatar</span>
              </button>

              {avatarPopoverOpen && (
                <div className="glass-card hud-popover bottom-up" style={{ width: 270 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>Avatar Customizer</span>
                    <button
                      type="button"
                      className="modal-close-btn"
                      style={{ width: 24, height: 24 }}
                      onClick={() => setAvatarPopoverOpen(false)}
                    >
                      <X size={13} />
                    </button>
                  </div>

                  <div style={{ marginBottom: 9 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#5f6368', marginBottom: 5 }}>Shirt</div>
                    <div style={{ display: 'flex', gap: 7 }}>
                      {SHIRT_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch-btn ${avatarConfig.shirtColor === hex ? 'active' : ''}`}
                          style={{ background: hex, width: 22, height: 22 }}
                          onClick={() => setAvatarConfig({ shirtColor: hex })}
                        />
                      ))}
                    </div>
                  </div>

                  <div style={{ marginBottom: 9 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#5f6368', marginBottom: 5 }}>Pants</div>
                    <div style={{ display: 'flex', gap: 7 }}>
                      {PANTS_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch-btn ${avatarConfig.pantsColor === hex ? 'active' : ''}`}
                          style={{ background: hex, width: 22, height: 22 }}
                          onClick={() => setAvatarConfig({ pantsColor: hex })}
                        />
                      ))}
                    </div>
                  </div>

                  <div style={{ marginBottom: 9 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#5f6368', marginBottom: 5 }}>Hair</div>
                    <div style={{ display: 'flex', gap: 7 }}>
                      {HAIR_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch-btn ${avatarConfig.hairColor === hex ? 'active' : ''}`}
                          style={{ background: hex, width: 22, height: 22 }}
                          onClick={() => setAvatarConfig({ hairColor: hex })}
                        />
                      ))}
                    </div>
                  </div>

                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#5f6368', marginBottom: 5 }}>Skin Tone</div>
                    <div style={{ display: 'flex', gap: 7 }}>
                      {SKIN_TONES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch-btn ${avatarConfig.skinTone === hex ? 'active' : ''}`}
                          style={{ background: hex, width: 22, height: 22 }}
                          onClick={() => setAvatarConfig({ skinTone: hex })}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#5f6368', marginBottom: 5 }}>Accessory</div>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {ACCESSORIES.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          className={`tab-chip ${avatarConfig.accessory === acc.id ? 'active' : ''}`}
                          style={{ padding: '4px 9px', fontSize: 11 }}
                          onClick={() => setAvatarConfig({ accessory: acc.id })}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="dock-divider" />

          {/* Time-of-Day Selector */}
          <div className="dock-group">
            {(
              [
                { id: 'morning', label: 'Morning', icon: Sunrise },
                { id: 'afternoon', label: 'Noon', icon: Sun },
                { id: 'golden-hour', label: 'Golden', icon: Sun },
                { id: 'sunset', label: 'Sunset', icon: Sunset },
                { id: 'night', label: 'Night', icon: Moon },
              ] as Array<{ id: TimeOfDay; label: string; icon: React.ComponentType<{ size?: number }> }>
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`dock-pill ${timeOfDay === id ? 'active' : ''}`}
                onClick={() => setTimeOfDay(id)}
                title={`Time of Day: ${label}`}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="dock-divider" />

          {/* Activity Mode Selector */}
          <div className="dock-group">
            {(
              [
                { id: 'quiet-morning', label: 'Quiet', icon: Activity },
                { id: 'busy-afternoon', label: 'Busy', icon: Users },
                { id: 'special-event', label: 'Event', icon: Sparkles },
              ] as Array<{ id: ActivityMode; label: string; icon: React.ComponentType<{ size?: number }> }>
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`dock-pill ${activityMode === id ? 'active' : ''}`}
                onClick={() => setActivityMode(id)}
                title={`Campus Activity: ${label}`}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Architectural Minimap */}
      {cameraMode !== 'cinematic' && <Minimap />}

      {/* Active Interactive Modal */}
      {renderActiveModal()}
    </div>
  );
};

export default HudOverlay;
