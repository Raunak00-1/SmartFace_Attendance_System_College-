import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CheckCircle2, ShieldCheck, AlertTriangle, X } from 'lucide-react';

/* ─── Three.js Biometric Ring ─────────────────────────────────────────────── */
function BiometricRing({ type }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const COLOR_MAP = {
      recognized: { ring: 0x10b981, particles: 0x34d399 },
      already_marked: { ring: 0x06b6d4, particles: 0x67e8f9 },
      unknown: { ring: 0xef4444, particles: 0xfca5a5 },
    };
    const colors = COLOR_MAP[type] || { ring: 0x6366f1, particles: 0x818cf8 };

    const W = 80, H = 80;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 100);
    camera.position.z = 14;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const torusGeo = new THREE.TorusGeometry(4.2, 0.18, 16, 80);
    const torusMat = new THREE.MeshBasicMaterial({ color: colors.ring, transparent: true, opacity: 0.9 });
    const torus = new THREE.Mesh(torusGeo, torusMat);
    scene.add(torus);

    const innerGeo = new THREE.TorusGeometry(3.0, 0.08, 12, 48);
    const innerMat = new THREE.MeshBasicMaterial({ color: colors.ring, transparent: true, opacity: 0.45 });
    const innerRing = new THREE.Mesh(innerGeo, innerMat);
    scene.add(innerRing);

    const pCount = 14;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const angle = (i / pCount) * Math.PI * 2;
      pPos[i * 3] = Math.cos(angle) * 5.4;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 1.4;
      pPos[i * 3 + 2] = Math.sin(angle) * 5.4;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: colors.particles, size: 0.28, transparent: true, opacity: 0.85 });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    let animId;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      torus.rotation.y = t * 0.9;
      torus.rotation.x = Math.sin(t * 0.5) * 0.3;
      innerRing.rotation.y = -t * 1.4;
      innerRing.rotation.z = t * 0.6;
      particles.rotation.y = t * 0.55;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      torusGeo.dispose(); torusMat.dispose();
      innerGeo.dispose(); innerMat.dispose();
      pGeo.dispose(); pMat.dispose();
      renderer.dispose();
    };
  }, [type]);

  return <div ref={mountRef} style={{ width: 80, height: 80, flexShrink: 0 }} aria-hidden="true" />;
}

/* ─── Popup configs ───────────────────────────────────────────────────────── */
const POPUP_CONFIGS = {
  recognized: {
    icon: <CheckCircle2 size={20} />,
    accent: 'rp-accent--success',
    badge: 'rp-badge--success',
    badgeText: '✓ Attendance Marked',
    nameColor: '#34d399',
  },
  already_marked: {
    icon: <ShieldCheck size={20} />,
    accent: 'rp-accent--cyan',
    badge: 'rp-badge--cyan',
    badgeText: '● Already Marked',
    nameColor: '#67e8f9',
  },
  unknown: {
    icon: <AlertTriangle size={20} />,
    accent: 'rp-accent--danger',
    badge: 'rp-badge--danger',
    badgeText: '✕ Unknown Face',
    nameColor: '#fca5a5',
  },
};

const ENTER_MS = 30;      // brief delay so browser paints the 'enter' state first
const VISIBLE_MS = 4000;  // exactly 4 seconds of display
const EXIT_MS = 400;      // exit animation duration

/* ─── Main Popup Component ────────────────────────────────────────────────── 
 *
 *  Lifecycle per popup:
 *    mount → phase='enter' (opacity 0, scaled down)
 *    +30ms → phase='visible' (opacity 1, scale 1, timer bar starts)
 *    +4000ms → phase='exit' (fade out)
 *    +400ms → onDismiss() called → parent sets popupData=null → unmount
 *
 *  This component is keyed by popup.key, so each new event fully remounts it.
 *  All timers are cleaned up on unmount — no leaks.
 */
export default function RecognitionPopup({ popup, onDismiss }) {
  const [phase, setPhase] = useState('enter');
  // Use a ref for onDismiss so we never have stale closures
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  // Track whether this instance has already started its exit
  const hasExitedRef = useRef(false);

  useEffect(() => {
    // Phase 1: enter → visible
    const enterTimer = setTimeout(() => {
      setPhase('visible');
    }, ENTER_MS);

    // Phase 2: visible → exit (3 seconds after visible)
    const autoExitTimer = setTimeout(() => {
      if (!hasExitedRef.current) {
        hasExitedRef.current = true;
        setPhase('exit');
      }
    }, ENTER_MS + VISIBLE_MS);

    // Phase 3: exit → unmount (call parent dismiss)
    const unmountTimer = setTimeout(() => {
      onDismissRef.current?.();
    }, ENTER_MS + VISIBLE_MS + EXIT_MS);

    return () => {
      clearTimeout(enterTimer);
      clearTimeout(autoExitTimer);
      clearTimeout(unmountTimer);
    };
  }, []); // empty deps: runs once on mount, cleanup on unmount

  // Manual close handler
  const handleClose = () => {
    if (hasExitedRef.current) return;
    hasExitedRef.current = true;
    setPhase('exit');
    setTimeout(() => {
      onDismissRef.current?.();
    }, EXIT_MS);
  };

  if (!popup) return null;

  const { type, name, rollNumber, confidence, statusLabel } = popup;
  const cfg = POPUP_CONFIGS[type] || POPUP_CONFIGS.recognized;
  const confPct = confidence != null ? Math.round(confidence * 100) : null;

  return (
    <div className={`rp-popup ${cfg.accent} rp-phase--${phase}`} role="alert" aria-live="assertive">
      {/* Three.js Biometric Ring + Icon Overlay */}
      <div className="rp-ring-wrap">
        <BiometricRing type={type} />
        <div className={`rp-ring-icon ${cfg.accent}`}>{cfg.icon}</div>
      </div>

      {/* Text Content */}
      <div className="rp-content">
        <span className={`rp-badge ${cfg.badge}`}>{cfg.badgeText}</span>
        <div className="rp-name" style={{ color: cfg.nameColor }}>{name || 'Unknown'}</div>

        <div className="rp-data-grid">
          {rollNumber && (
            <div className="rp-data-row">
              <span className="rp-data-label">Roll No.</span>
              <span className="rp-data-value">{rollNumber}</span>
            </div>
          )}
          {confPct != null && confPct > 0 && (
            <div className="rp-data-row">
              <span className="rp-data-label">Match</span>
              <span className="rp-data-value rp-conf">
                {confPct}%
                <span className="rp-conf-bar-track">
                  <span className="rp-conf-bar-fill" style={{ width: `${confPct}%` }} />
                </span>
              </span>
            </div>
          )}
          <div className="rp-data-row">
            <span className="rp-data-label">Status</span>
            <span className="rp-data-value">{statusLabel || '—'}</span>
          </div>
        </div>
      </div>

      {/* Close Button */}
      <button className="rp-close" onClick={handleClose} aria-label="Dismiss" title="Dismiss">
        <X size={14} />
      </button>

      {/* 3-second countdown progress bar — runs only during 'visible' phase */}
      <div className={`rp-timer-bar ${phase === 'visible' ? 'rp-timer-bar--running' : ''}`} />
    </div>
  );
}
