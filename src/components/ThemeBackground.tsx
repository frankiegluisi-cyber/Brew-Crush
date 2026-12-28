import { useEffect, useRef } from 'react';
import type { ThemeName } from '../types/game';

interface ThemeBackgroundProps {
  theme: ThemeName;
  /** When true, paints a subtle translucent atmospheric scrim + weather particles over the visible Café Studio */
  overlayMode?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  angle: number;
  vAngle: number;
  phase: number;
  color: string;
}

const THEME_GRADIENTS: Record<ThemeName, [string, string, string]> = {
  lobby: ['#21150F', '#160E0A', '#0F0906'],
  sunbeams: ['#4B2D17', '#2B190E', '#190E08'],
  rain: ['#1D2736', '#161D29', '#0E121B'],
  petals: ['#421D2D', '#291320', '#170B13'],
  leaves: ['#4D2411', '#2E1409', '#190B05'],
  snow: ['#182C3D', '#12202E', '#0A131C'],
  neon: ['#1B1028', '#120B1C', '#0A0610'],
  sunset: ['#542614', '#33140D', '#180907'],
};

const OVERLAY_SCRIMS: Record<ThemeName, [string, string]> = {
  lobby: ['rgba(18, 11, 7, 0.08)', 'rgba(18, 11, 7, 0.14)'],
  sunbeams: ['rgba(52, 28, 12, 0.05)', 'rgba(20, 11, 6, 0.14)'],
  rain: ['rgba(18, 30, 46, 0.10)', 'rgba(10, 16, 26, 0.18)'],
  petals: ['rgba(52, 18, 34, 0.07)', 'rgba(22, 10, 18, 0.15)'],
  leaves: ['rgba(56, 24, 10, 0.07)', 'rgba(22, 10, 5, 0.15)'],
  snow: ['rgba(18, 38, 56, 0.09)', 'rgba(10, 20, 30, 0.17)'],
  neon: ['rgba(26, 12, 42, 0.11)', 'rgba(12, 6, 22, 0.19)'],
  sunset: ['rgba(66, 26, 12, 0.07)', 'rgba(22, 9, 6, 0.15)'],
};

function createParticles(theme: ThemeName, w: number, h: number): Particle[] {
  const particles: Particle[] = [];
  const count =
    theme === 'rain'
      ? 90
      : theme === 'snow'
        ? 70
        : theme === 'leaves'
          ? 32
          : theme === 'petals'
            ? 42
            : theme === 'sunset'
              ? 60
              : 44;

  for (let i = 0; i < count; i++) {
    const p: Particle = {
      x: Math.random() * w,
      y: Math.random() * h,
      vx: 0,
      vy: 0,
      size: 4,
      alpha: 0.5,
      angle: Math.random() * Math.PI * 2,
      vAngle: (Math.random() - 0.5) * 0.02,
      phase: Math.random() * Math.PI * 2,
      color: '#F6BD60',
    };

    switch (theme) {
      case 'lobby':
        p.vx = (Math.random() - 0.5) * 0.22;
        p.vy = -0.15 - Math.random() * 0.35;
        p.size = 2 + Math.random() * 5;
        p.alpha = 0.14 + Math.random() * 0.26;
        p.color = Math.random() > 0.4 ? '#F6BD60' : '#E09A3E';
        break;
      case 'sunbeams':
        p.vx = (Math.random() - 0.5) * 0.3;
        p.vy = -0.45 - Math.random() * 0.7;
        p.size = 12 + Math.random() * 26;
        p.alpha = 0.06 + Math.random() * 0.12;
        p.color = Math.random() > 0.35 ? '#FFF3DC' : '#FFD384';
        break;
      case 'rain':
        p.vx = -0.55 - Math.random() * 0.35;
        p.vy = 4.2 + Math.random() * 5.2;
        p.size = 10 + Math.random() * 16;
        p.alpha = 0.22 + Math.random() * 0.32;
        p.color = '#AED9F7';
        break;
      case 'petals':
        p.vx = 0.35 + Math.random() * 0.65;
        p.vy = 0.45 + Math.random() * 0.65;
        p.size = 6 + Math.random() * 8;
        p.alpha = 0.38 + Math.random() * 0.4;
        p.color = ['#FF9BB5', '#FF6B93', '#FFD2DE', '#F6BD60'][i % 4]!;
        break;
      case 'leaves':
        p.vx = -0.4 + Math.random() * 1.1;
        p.vy = 0.75 + Math.random() * 0.95;
        p.size = 9 + Math.random() * 10;
        p.alpha = 0.48 + Math.random() * 0.38;
        p.vAngle = (Math.random() - 0.5) * 0.04;
        p.color = ['#F28C28', '#E05A1B', '#F6BD60', '#C43E1A'][i % 4]!;
        break;
      case 'snow':
        p.vx = (Math.random() - 0.5) * 0.5;
        p.vy = 0.65 + Math.random() * 1.25;
        p.size = 1.8 + Math.random() * 4.2;
        p.alpha = 0.3 + Math.random() * 0.55;
        p.color = Math.random() > 0.25 ? '#FFFFFF' : '#BCE8FF';
        break;
      case 'neon':
        p.vx = (Math.random() - 0.5) * 0.45;
        p.vy = -0.5 - Math.random() * 0.9;
        p.size = 2 + Math.random() * 4.5;
        p.alpha = 0.34 + Math.random() * 0.55;
        p.color = ['#FF55B8', '#FFAE42', '#64E9FF', '#C06CFF'][i % 4]!;
        break;
      case 'sunset':
        p.vx = 0.2 + Math.random() * 0.45;
        p.vy = -0.25 - Math.random() * 0.5;
        p.size = 2.5 + Math.random() * 5.2;
        p.alpha = 0.32 + Math.random() * 0.5;
        p.color = ['#FFE08A', '#F6AE3B', '#FF8E47', '#FFF3C7'][i % 4]!;
        break;
    }
    particles.push(p);
  }
  return particles;
}

export function ThemeBackground({ theme, overlayMode = false }: ThemeBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let particles: Particle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(theme, width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    let tick = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const step = dt * 60;
      tick += 0.014 * step;

      ctx.clearRect(0, 0, width, height);

      if (overlayMode) {
        // Subtle atmospheric scrim preserving clear visibility of the living Café Studio behind it
        const [topScrim, botScrim] = OVERLAY_SCRIMS[theme];
        const scrim = ctx.createLinearGradient(0, 0, 0, height);
        scrim.addColorStop(0, topScrim);
        scrim.addColorStop(1, botScrim);
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, width, height);
      } else {
        const [c0, c1, c2] = THEME_GRADIENTS[theme];
        const bg = ctx.createLinearGradient(0, 0, width * 0.35, height);
        bg.addColorStop(0, c0);
        bg.addColorStop(0.55, c1);
        bg.addColorStop(1, c2);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);
      }

      // Theme-specific atmospheric accents
      if (theme === 'sunbeams') {
        ctx.save();
        for (let i = 0; i < 4; i++) {
          const rayX = width * (0.12 + i * 0.25) + Math.sin(tick * 0.7 + i) * 35;
          const grad = ctx.createLinearGradient(rayX, 0, rayX + width * 0.2, height);
          grad.addColorStop(0, overlayMode ? 'rgba(255, 224, 150, 0.10)' : 'rgba(255, 224, 150, 0.14)');
          grad.addColorStop(0.6, 'rgba(246, 189, 96, 0.04)');
          grad.addColorStop(1, 'rgba(246, 189, 96, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(rayX - 60, 0);
          ctx.lineTo(rayX + 90, 0);
          ctx.lineTo(rayX + width * 0.26, height);
          ctx.lineTo(rayX + width * 0.08, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (theme === 'rain') {
        const lights = [
          { x: 0.14, y: 0.26, r: 90, col: 'rgba(245, 179, 86, 0.10)' },
          { x: 0.84, y: 0.24, r: 110, col: 'rgba(104, 172, 232, 0.11)' },
        ];
        lights.forEach((l, idx) => {
          const pulse = 1 + Math.sin(tick + idx * 1.7) * 0.08;
          const rg = ctx.createRadialGradient(
            width * l.x,
            height * l.y,
            0,
            width * l.x,
            height * l.y,
            l.r * pulse
          );
          rg.addColorStop(0, l.col);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(width * l.x, height * l.y, l.r * pulse, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (theme === 'snow') {
        const shimmer = ctx.createRadialGradient(
          width * 0.5 + Math.sin(tick * 0.5) * 120,
          height * 0.12,
          20,
          width * 0.5,
          height * 0.25,
          width * 0.55
        );
        shimmer.addColorStop(0, 'rgba(155, 224, 250, 0.12)');
        shimmer.addColorStop(1, 'rgba(155, 224, 250, 0)');
        ctx.fillStyle = shimmer;
        ctx.fillRect(0, 0, width, height);
      } else if (theme === 'neon') {
        const glows = [
          { x: 0.12, y: 0.26, r: 210, col: 'rgba(232, 72, 168, 0.14)' },
          { x: 0.88, y: 0.34, r: 230, col: 'rgba(84, 214, 255, 0.12)' },
        ];
        glows.forEach((g, idx) => {
          const flicker = 0.88 + Math.sin(tick * 2.1 + idx * 2.3) * 0.12;
          const rg = ctx.createRadialGradient(
            width * g.x,
            height * g.y,
            0,
            width * g.x,
            height * g.y,
            g.r
          );
          rg.addColorStop(0, g.col);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.globalAlpha = flicker;
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(width * g.x, height * g.y, g.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      } else if (theme === 'sunset') {
        const sun = ctx.createRadialGradient(
          width * 0.5,
          height * 0.18,
          10,
          width * 0.5,
          height * 0.35,
          Math.max(width, height) * 0.65
        );
        sun.addColorStop(0, 'rgba(255, 198, 92, 0.16)');
        sun.addColorStop(0.45, 'rgba(229, 103, 23, 0.08)');
        sun.addColorStop(1, 'rgba(24, 9, 7, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw & advance particles with clamped dt step
      for (const p of particles) {
        p.angle += p.vAngle * step;
        if (theme === 'petals' || theme === 'leaves') {
          p.x += (p.vx + Math.sin(tick * 1.4 + p.phase) * 0.6) * step;
          p.y += p.vy * step;
        } else if (theme === 'sunbeams') {
          p.x += (p.vx + Math.sin(tick + p.phase) * 0.35) * step;
          p.y += p.vy * step;
        } else {
          p.x += p.vx * step;
          p.y += p.vy * step;
        }

        if (p.y < -40) p.y = height + 35;
        if (p.y > height + 40) p.y = -35;
        if (p.x < -40) p.x = width + 35;
        if (p.x > width + 40) p.x = -35;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;

        if (theme === 'rain') {
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 2.2, p.y + p.size);
          ctx.stroke();
        } else if (theme === 'petals') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (theme === 'leaves') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size * 0.85, -p.size * 0.2, 0, p.size);
          ctx.quadraticCurveTo(-p.size * 0.85, -p.size * 0.2, 0, -p.size);
          ctx.fill();
        } else if (theme === 'sunbeams') {
          const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          rg.addColorStop(0, p.color);
          rg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (theme === 'sunset') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.65, p.size, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme, overlayMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={
        overlayMode
          ? 'fixed inset-0 z-0 pointer-events-none'
          : 'fixed inset-0 -z-10 pointer-events-none'
      }
    />
  );
}
