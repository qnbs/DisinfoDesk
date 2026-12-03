import React, { useEffect, useRef, useState } from 'react';
import { Fingerprint, StopCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../../store/hooks';
import { Button } from '../ui/Common';

type CoreMode = 'IDLE' | 'LISTENING' | 'SPEAKING' | 'THINKING';

const CORE_STYLE: Record<CoreMode, { rgb: string; speed: number; radius: number }> = {
  IDLE: { rgb: '100, 116, 139', speed: 1, radius: 60 },
  LISTENING: { rgb: '239, 68, 68', speed: 2, radius: 65 },
  SPEAKING: { rgb: '6, 182, 212', speed: 3, radius: 70 },
  THINKING: { rgb: '168, 85, 247', speed: 4, radius: 60 },
};

interface CoreDrawContext {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  radius: number;
  t: number;
  rgb: string;
}

interface ReactiveFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  mode: CoreMode;
  t: number;
  reducedMotion: boolean;
}

const drawWaveBars = ({ ctx, cx, cy, radius, t, rgb }: CoreDrawContext) => {
  const bars = 30;
  const angleStep = (Math.PI * 2) / bars;
  ctx.lineWidth = 3;
  for (let i = 0; i < bars; i++) {
    const angle = i * angleStep + t;
    const amp = Math.abs(Math.sin(t * 2 + i)) * 30 + 10;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * (radius + 40), cy + Math.sin(angle) * (radius + 40));
    ctx.lineTo(cx + Math.cos(angle) * (radius + 40 + amp), cy + Math.sin(angle) * (radius + 40 + amp));
    ctx.strokeStyle = `rgba(${rgb}, 0.75)`;
    ctx.stroke();
  }
};

const drawThinkingParticles = ({ ctx, cx, cy, radius, t }: CoreDrawContext) => {
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 8; i++) {
    const angle = t * 2 + i * (Math.PI / 4);
    const dist = radius + 50 - (t % 10);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 2, 0, Math.PI * 2);
    ctx.fill();
  }
};

const drawReactiveFrame = ({ ctx, width, height, mode, t, reducedMotion }: ReactiveFrameInput) => {
  const { rgb, speed, radius: radiusBase } = CORE_STYLE[mode];
  const cx = width / 2;
  const cy = height / 2;
  const radius = radiusBase + (reducedMotion ? 0 : Math.sin(t * speed) * 5);

  ctx.clearRect(0, 0, width, height);
  const gradient = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius);
  gradient.addColorStop(0, `rgba(${rgb}, 0.8)`);
  gradient.addColorStop(0.6, `rgba(${rgb}, 0.2)`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${rgb}, 0.5)`;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 20, t, t + Math.PI * 1.5);
  ctx.stroke();

  ctx.strokeStyle = `rgba(${rgb}, 0.3)`;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 35, -t * 0.5, -t * 0.5 + Math.PI);
  ctx.stroke();

  const drawCtx: CoreDrawContext = { ctx, cx, cy, radius, t, rgb };
  if (mode === 'SPEAKING' || mode === 'LISTENING') drawWaveBars(drawCtx);
  if (mode === 'THINKING') drawThinkingParticles(drawCtx);
};

const ReactiveCore: React.FC<{ active: boolean; mode: CoreMode }> = ({ active, mode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const reducedMotion = useAppSelector((s) => s.settings.config.reducedMotion);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isVisible) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame = 0;
    let t = 0;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const render = () => {
      if (!active) {
        ctx.clearRect(0, 0, rect.width, rect.height);
        return;
      }
      t += 0.05;
      drawReactiveFrame({ ctx, width: rect.width, height: rect.height, mode, t, reducedMotion });
      if (!reducedMotion) animationFrame = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrame);
  }, [active, mode, isVisible, reducedMotion]);

  return (
    <div ref={containerRef} className="w-full h-full" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
};

interface ChatLiveOverlayProps {
  liveStatus: 'IDLE' | 'CONNECTING' | 'CONNECTED';
  liveState: 'LISTENING' | 'SPEAKING' | 'IDLE';
  loading: boolean;
  onTerminate: () => void;
}

export const ChatLiveOverlay: React.FC<ChatLiveOverlayProps> = ({
  liveStatus,
  liveState,
  loading,
  onTerminate,
}) => {
  const { t } = useTranslation();
  const isConnecting = liveStatus === 'CONNECTING';
  const iconColor = liveState === 'SPEAKING' ? 'text-accent-cyan' : 'text-red-500';

  return (
    <div className="absolute inset-0 z-30 bg-slate-950 flex flex-col items-center justify-center p-8 overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 texture-weave opacity-20 pointer-events-none" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-transparent via-red-900/5 to-transparent animate-pulse motion-reduce:animate-none pointer-events-none"
      />

      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start text-xs font-mono text-red-400 pointer-events-none">
        <div />
        <div className="text-right">
          <div className="flex items-center justify-end gap-2">
            STATUS: <span className="animate-pulse motion-reduce:animate-none font-bold">{liveState}</span>
          </div>
        </div>
      </div>

      <div className="relative w-64 h-64 md:w-96 md:h-96 mb-12">
        <ReactiveCore active={liveStatus === 'CONNECTED'} mode={loading ? 'THINKING' : liveState} />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Fingerprint size={48} aria-hidden="true" className={`opacity-50 ${iconColor}`} />
        </div>
      </div>

      <h2 className="text-3xl font-black text-white mb-2 tracking-[0.2em] font-display uppercase drop-shadow-glow">
        {isConnecting ? t('chat.live.establishingUplink') : t('chat.live.neuralBridgeActive')}
      </h2>
      <p className="text-slate-400 font-mono text-sm mb-12 max-w-md text-center">
        {isConnecting ? t('chat.live.handshaking') : t('chat.live.voiceIntercept')}
      </p>

      <Button
        variant="danger"
        size="lg"
        onClick={onTerminate}
        icon={<StopCircle size={20} aria-hidden="true" />}
        className="px-10 py-5 text-base tracking-widest shadow-[0_0_30px_rgba(239,68,68,0.4)] border-red-500 hover:bg-red-600 hover:text-white"
      >
        {t('chat.live.terminateConnection')}
      </Button>
    </div>
  );
};
