import { useMemo } from 'react';

// CSS keyframe animations for each particle injected once
const STYLE = `
@keyframes float-a { 0%,100%{transform:translate(0,0) scale(1);opacity:.15} 33%{transform:translate(22px,-35px) scale(1.15);opacity:.35} 66%{transform:translate(-14px,18px) scale(.9);opacity:.2} }
@keyframes float-b { 0%,100%{transform:translate(0,0) scale(1);opacity:.2} 40%{transform:translate(-28px,-20px) scale(1.2);opacity:.4} 70%{transform:translate(18px,30px) scale(.85);opacity:.1} }
@keyframes float-c { 0%,100%{transform:translate(0,0);opacity:.1} 50%{transform:translate(15px,-28px);opacity:.3} }
@keyframes float-d { 0%,100%{transform:translate(0,0) scale(1);opacity:.25} 25%{transform:translate(-18px,-22px) scale(1.1);opacity:.4} 75%{transform:translate(20px,16px) scale(.9);opacity:.15} }
`;

const ANIMS = ['float-a','float-b','float-c','float-d'];

function CSSParticles() {
  const particles = useMemo(() =>
    Array.from({ length: 55 }, (_, i) => ({
      id: i,
      size: Math.random() * 4 + 1.5,
      x: Math.random() * 100,
      y: Math.random() * 100,
      delay: -(Math.random() * 12),
      duration: Math.random() * 8 + 8,
      anim: ANIMS[i % 4],
    })), []
  )

  return (
    <>
      <style>{STYLE}</style>
      <div className="absolute inset-0 overflow-hidden">
        {particles.map(p => (
          <div
            key={p.id}
            className="absolute rounded-full"
            style={{
              width: `${p.size}px`,
              height: `${p.size}px`,
              left: `${p.x}%`,
              top: `${p.y}%`,
              background: p.id % 5 === 0 ? '#C1121F' : '#C9A961',
              boxShadow: `0 0 ${p.size * 2}px ${p.id % 5 === 0 ? '#C1121F88' : '#C9A96188'}`,
              animation: `${p.anim} ${p.duration}s ${p.delay}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </>
  )
}

export default function Background3D() {
  return (
    <div
      className="absolute inset-0 z-0 overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0B1A12 0%, #1B3A2A 45%, #0B0F14 100%)' }}
    >
      {/* Animated particles */}
      <CSSParticles />

      {/* Radial glow blobs */}
      <div className="absolute top-1/4 left-1/3 w-80 h-80 rounded-full opacity-30 blur-[100px]"
        style={{ background: '#1B3A2A', animation: 'float-a 14s -2s ease-in-out infinite' }} />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full opacity-20 blur-[90px]"
        style={{ background: '#C9A961', animation: 'float-b 18s -5s ease-in-out infinite' }} />
      <div className="absolute top-3/4 left-1/2 w-56 h-56 rounded-full opacity-15 blur-[80px]"
        style={{ background: '#C1121F', animation: 'float-d 16s -8s ease-in-out infinite' }} />
    </div>
  );
}
