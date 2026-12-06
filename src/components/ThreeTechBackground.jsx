import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * ThreeTechBackground
 * ───────────────────
 * Ultra-smooth, lightweight 3D interactive AI Biometric particle constellation
 * and holographic cyber scanning field.
 *
 * Features:
 * - 3D Biometric point cloud with dynamic depth
 * - Rotating holographic cyber-rings with scanning nodes
 * - Smooth mouse parallax reaction (interpolated with lerp)
 * - Auto-pauses when browser tab is inactive (zero CPU waste)
 * - Zero pointer-events: never blocks buttons, inputs, or camera
 * - Full memory cleanup (disposes buffers, geometries, materials on unmount)
 */
export default function ThreeTechBackground() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Check WebGL availability
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return; // Fallback gracefully if WebGL not supported

    // ─── Scene, Camera, Renderer ─────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060913, 0.0018);

    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 120;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0); // fully transparent to let CSS gradients blend
    container.appendChild(renderer.domElement);

    // ─── 1. Biometric 3D Constellation / Particle Field ─────────────────────
    const particleCount = 280;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const cyanColor = new THREE.Color(0x06b6d4);
    const indigoColor = new THREE.Color(0x6366f1);
    const violetColor = new THREE.Color(0x8b5cf6);

    for (let i = 0; i < particleCount; i++) {
      // Distribute in a spherical/elliptical cloud
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = Math.cbrt(Math.random()) * 95;

      const sinPhi = Math.sin(phi);
      positions[i * 3] = r * sinPhi * Math.cos(theta);
      positions[i * 3 + 1] = r * sinPhi * Math.sin(theta) * 0.7; // slight vertical compression
      positions[i * 3 + 2] = r * Math.cos(phi) * 0.8;

      // Color variation across nodes
      const mixed = Math.random();
      const col = mixed < 0.45 ? cyanColor : mixed < 0.85 ? indigoColor : violetColor;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Circle texture for soft round particles
    const createCircleTexture = () => {
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 32;
      const ctx = c.getContext('2d');
      const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.35, 'rgba(100,200,255,0.8)');
      grad.addColorStop(0.85, 'rgba(99,102,241,0.25)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    };

    const particleTexture = createCircleTexture();
    const particleMaterial = new THREE.PointsMaterial({
      size: 2.8,
      vertexColors: true,
      map: particleTexture,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // ─── 2. Interconnecting Neural Synapse Lines ────────────────────────────
    const maxConnections = 140;
    const linePositions = new Float32Array(maxConnections * 2 * 3);
    const lineColors = new Float32Array(maxConnections * 2 * 3);

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

    const lineMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    // ─── 3. Holographic Biometric Ring (Face Scan Orbit) ───────────────────
    const ringRadius = 42;
    const ringSegments = 64;
    const ringGeom = new THREE.BufferGeometry();
    const ringPos = new Float32Array((ringSegments + 1) * 3);

    for (let i = 0; i <= ringSegments; i++) {
      const theta = (i / ringSegments) * Math.PI * 2;
      ringPos[i * 3] = Math.cos(theta) * ringRadius;
      ringPos[i * 3 + 1] = Math.sin(theta) * ringRadius;
      ringPos[i * 3 + 2] = 0;
    }

    ringGeom.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));

    const ringMat = new THREE.LineBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });

    const biometricRing = new THREE.Line(ringGeom, ringMat);
    biometricRing.rotation.x = Math.PI * 0.38;
    biometricRing.position.set(45, 10, -20);
    scene.add(biometricRing);

    // Secondary concentric tilted orbit
    const ringGeom2 = new THREE.BufferGeometry();
    const ringPos2 = new Float32Array((ringSegments + 1) * 3);
    for (let i = 0; i <= ringSegments; i++) {
      const theta = (i / ringSegments) * Math.PI * 2;
      ringPos2[i * 3] = Math.cos(theta) * (ringRadius * 0.72);
      ringPos2[i * 3 + 1] = Math.sin(theta) * (ringRadius * 0.72);
      ringPos2[i * 3 + 2] = 0;
    }
    ringGeom2.setAttribute('position', new THREE.BufferAttribute(ringPos2, 3));
    const ringMat2 = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
    });
    const biometricRing2 = new THREE.Line(ringGeom2, ringMat2);
    biometricRing2.rotation.x = -Math.PI * 0.28;
    biometricRing2.position.set(-45, -15, -30);
    scene.add(biometricRing2);

    // ─── 4. Mouse Parallax Tracking ─────────────────────────────────────────
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const onMouseMove = (e) => {
      const halfW = window.innerWidth / 2;
      const halfH = window.innerHeight / 2;
      targetX = (e.clientX - halfW) * 0.035;
      targetY = (e.clientY - halfH) * 0.035;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    // ─── 5. Responsive Resize Handling ──────────────────────────────────────
    const onWindowResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onWindowResize, { passive: true });

    // ─── 6. Performance: Visibility API (pause when tab hidden) ─────────────
    let isTabVisible = true;
    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // ─── 7. Main Animation Loop ─────────────────────────────────────────────
    let animId;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);

      if (!isTabVisible) return; // Save GPU when user switches tabs

      const elapsed = clock.getElapsedTime();

      // Smooth mouse lerp
      mouseX += (targetX - mouseX) * 0.05;
      mouseY += (targetY - mouseY) * 0.05;

      camera.position.x = mouseX * 0.45;
      camera.position.y = -mouseY * 0.45;
      camera.lookAt(0, 0, 0);

      // Rotate particle cloud gently
      particles.rotation.y = elapsed * 0.045;
      particles.rotation.x = Math.sin(elapsed * 0.03) * 0.08;

      // Rotate biometric rings
      biometricRing.rotation.z = elapsed * 0.12;
      biometricRing.rotation.y = Math.sin(elapsed * 0.08) * 0.25;

      biometricRing2.rotation.z = -elapsed * 0.15;
      biometricRing2.rotation.x = Math.cos(elapsed * 0.09) * 0.35;

      // Dynamically connect near neighbor nodes
      let lineIndex = 0;
      const posAttr = particleGeometry.attributes.position.array;
      const distThresholdSq = 38 * 38;

      // Sample a subset for 60fps high performance
      const stride = 3;
      for (let i = 0; i < particleCount && lineIndex < maxConnections; i += stride) {
        const x1 = posAttr[i * 3];
        const y1 = posAttr[i * 3 + 1];
        const z1 = posAttr[i * 3 + 2];

        for (let j = i + 1; j < particleCount && lineIndex < maxConnections; j += stride) {
          const dx = x1 - posAttr[j * 3];
          const dy = y1 - posAttr[j * 3 + 1];
          const dz = z1 - posAttr[j * 3 + 2];
          const distSq = dx * dx + dy * dy + dz * dz;

          if (distSq < distThresholdSq) {
            const ptr = lineIndex * 6;
            linePositions[ptr] = x1;
            linePositions[ptr + 1] = y1;
            linePositions[ptr + 2] = z1;
            linePositions[ptr + 3] = posAttr[j * 3];
            linePositions[ptr + 4] = posAttr[j * 3 + 1];
            linePositions[ptr + 5] = posAttr[j * 3 + 2];

            // Cyan-to-indigo gradient line
            lineColors[ptr] = 0.02;
            lineColors[ptr + 1] = 0.71;
            lineColors[ptr + 2] = 0.83;
            lineColors[ptr + 3] = 0.39;
            lineColors[ptr + 4] = 0.40;
            lineColors[ptr + 5] = 0.95;

            lineIndex++;
          }
        }
      }

      lineGeometry.setDrawRange(0, lineIndex * 2);
      lineGeometry.attributes.position.needsUpdate = true;
      lineGeometry.attributes.color.needsUpdate = true;
      lines.rotation.copy(particles.rotation);

      renderer.render(scene, camera);
    };

    animate();

    // ─── Cleanup on Unmount ──────────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onWindowResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      // Dispose Three.js objects from memory
      particleGeometry.dispose();
      particleMaterial.dispose();
      particleTexture.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      ringGeom2.dispose();
      ringMat2.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="three-bg-canvas-container"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
      }}
    />
  );
}
