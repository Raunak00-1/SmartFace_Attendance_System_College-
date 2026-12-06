import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * ThreeHoloFace
 * ─────────────
 * A compact, futuristic 3D holographic biometric face-scanner widget.
 * Renders an animated wireframe biometric skull/mesh with an oscillating
 * laser scan-plane and orbiting detection nodes.
 */
export default function ThreeHoloFace({ size = 160, isScanning = true }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = size;
    const height = size;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 18;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // 1. Biometric Geodesic / Face Wireframe
    const geom = new THREE.IcosahedronGeometry(4.8, 2);
    const wireframeMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const faceMesh = new THREE.Mesh(geom, wireframeMat);
    scene.add(faceMesh);

    // 2. Vertex Nodes
    const pointsMat = new THREE.PointsMaterial({
      color: 0x6366f1,
      size: 0.35,
      transparent: true,
      opacity: 0.85,
    });
    const facePoints = new THREE.Points(geom, pointsMat);
    scene.add(facePoints);

    // 3. Oscillating Laser Scanning Ring
    const ringGeom = new THREE.RingGeometry(4.7, 5.1, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
    });
    const scanRing = new THREE.Mesh(ringGeom, ringMat);
    scanRing.rotation.x = Math.PI / 2;
    scene.add(scanRing);

    // 4. Orbiting Detection Particles
    const orbitCount = 12;
    const orbitGeom = new THREE.BufferGeometry();
    const orbitPos = new Float32Array(orbitCount * 3);
    for (let i = 0; i < orbitCount; i++) {
      const angle = (i / orbitCount) * Math.PI * 2;
      orbitPos[i * 3] = Math.cos(angle) * 6.5;
      orbitPos[i * 3 + 1] = (Math.random() - 0.5) * 4;
      orbitPos[i * 3 + 2] = Math.sin(angle) * 6.5;
    }
    orbitGeom.setAttribute('position', new THREE.BufferAttribute(orbitPos, 3));
    const orbitMat = new THREE.PointsMaterial({
      color: 0x10b981,
      size: 0.4,
      transparent: true,
      opacity: 0.8,
    });
    const orbitPoints = new THREE.Points(orbitGeom, orbitMat);
    scene.add(orbitPoints);

    let animId;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Rotate biometric mesh
      faceMesh.rotation.y = t * 0.4;
      faceMesh.rotation.x = Math.sin(t * 0.3) * 0.15;
      facePoints.rotation.copy(faceMesh.rotation);

      // Sweep scanning ring up & down across the mesh
      scanRing.position.y = Math.sin(t * 2.2) * 4.2;
      scanRing.rotation.z = t * 0.5;

      // Rotate orbit nodes
      orbitPoints.rotation.y = -t * 0.6;
      orbitPoints.rotation.x = Math.cos(t * 0.4) * 0.2;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      geom.dispose();
      wireframeMat.dispose();
      pointsMat.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      orbitGeom.dispose();
      orbitMat.dispose();
      renderer.dispose();
    };
  }, [size]);

  return (
    <div
      ref={mountRef}
      className="three-holo-face"
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
      aria-hidden="true"
    />
  );
}
