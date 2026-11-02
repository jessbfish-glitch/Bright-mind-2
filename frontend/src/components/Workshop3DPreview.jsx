/**
 * Workshop3DPreview — Phase 1 of the Workshop "interactive 3D" roadmap.
 *
 * Cheap by design: no new AI/API calls, just the free three.js stack
 * rendering the SAME reference image already generated, projected onto a
 * plane in a real 3D scene you can click-drag to rotate, scroll to zoom,
 * and right-click/two-finger drag to pan (OrbitControls). This is the
 * stepping stone toward Phase 2 (simple box-per-board model from the cut
 * list) and Phase 3 (toggle parts on/off) — not full drag-to-reposition
 * CAD editing (that's the larger Phase 4, not attempted here).
 */
import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useTexture, Environment } from '@react-three/drei';
import { Loader2 } from 'lucide-react';

function TexturedPanel({ imageUrl }) {
  const texture = useTexture(imageUrl);
  const aspect = texture.image ? texture.image.width / texture.image.height : 1;
  const height = 3.2;
  const width = height * aspect;
  return (
    <mesh rotation={[0, 0, 0]}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial map={texture} side={2} />
    </mesh>
  );
}

function Loading() {
  return (
    <div className="absolute inset-0 flex items-center justify-center" data-testid="workshop-3d-loading">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

export default function Workshop3DPreview({ imageUrl, className }) {
  if (!imageUrl) return null;
  return (
    <div className={`relative rounded-xl overflow-hidden bg-secondary/40 ${className || ''}`} data-testid="workshop-3d-canvas">
      <Canvas camera={{ position: [0, 0, 4.2], fov: 45 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[3, 4, 5]} intensity={1.1} />
        <Suspense fallback={null}>
          <TexturedPanel imageUrl={imageUrl} />
          <Environment preset="apartment" />
        </Suspense>
        <OrbitControls
          enablePan
          enableZoom
          minDistance={2}
          maxDistance={8}
          makeDefault
        />
      </Canvas>
    </div>
  );
}
