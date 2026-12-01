
import React, {
  useMemo, useState, useEffect, useRef
} from 'react';

import {
  Globe, ShieldAlert, Terminal, Lock, MessageSquare, Skull, Database, Settings, HardDrive, LayoutGrid, FileDown, User, Film, Heart
} from 'lucide-react';
import { Card, PageFrame, PageHeader } from './ui/Common';
import { dbService } from '@/services/dbService';
import { exportElementPDF } from '../services/pdfExportService';
import { useAppSelector } from '../store/hooks';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// --- 1. SOPHISTICATED UTILS ---

/** Records in the local vault; null until known or when storage is unavailable. */
const useStoredRecordCount = (): number | null => {
    const [count, setCount] = useState<number | null>(null);
    useEffect(() => {
        dbService.getStorageStats().then(({ recordCounts: { analyses, media_analyses, chats, satires } }) => {
            setCount(analyses + media_analyses + chats + satires);
        }).catch(() => setCount(null));
    }, []);
    return count;
};

// Decryption Text Effect
const CipherText: React.FC<{ text: string, className?: string, reveal?: boolean }> = React.memo(({ text, className, reveal = true }) => {
    const [display, setDisplay] = useState(text.replace(/./g, '0')); 
    const chars = '0123456789ABCDEF!@#$%^&*';
    
    useEffect(() => {
        if(!reveal) return;
        let iter = 0;
        const interval = setInterval(() => {
            setDisplay(
                text.split('').map((char, index) => {
                    if (index < iter) return char;
                    return chars[Math.floor(Math.random() * chars.length)];
                }).join('')
            );
            if (iter >= text.length) clearInterval(interval);
            iter += 1/2; 
        }, 30);
        return () => clearInterval(interval);
    }, [text, reveal]);

    return <span className={className}>{display}</span>;
});

// --- 2. HIGH-FIDELITY VISUALIZERS ---

// WebGL-Style Canvas Globe (Performance Optimized)
const HoloGlobe: React.FC<{ active: boolean, markers: {id: string, color: string}[] }> = ({ active, markers }) => {
    const { t } = useTranslation();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const parentRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(true);

    // Pause animation when off-screen
    useEffect(() => {
        const el = parentRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.1 });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        const parent = parentRef.current;
        if (!canvas || !parent || !isVisible) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = 0, height = 0, cx = 0, cy = 0;
        let rotation = 0;
        let animationFrameId: number;

        // Generate Pseudo-3D Points
        const spherePoints: {x: number, y: number, z: number}[] = [];
        for (let i = 0; i < 400; i++) {
            const phi = Math.acos(-1 + (2 * i) / 400);
            const theta = Math.sqrt(400 * Math.PI) * phi;
            spherePoints.push({
                x: Math.cos(theta) * Math.sin(phi),
                y: Math.sin(theta) * Math.sin(phi),
                z: Math.cos(phi)
            });
        }

        const resize = () => {
            const rect = parent.getBoundingClientRect();
            width = rect.width;
            height = rect.height;
            const dpr = window.devicePixelRatio || 1;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.scale(dpr, dpr);
            cx = width / 2;
            cy = height / 2;
        };

        const render = () => {
            if (!active) return;
            ctx.clearRect(0, 0, width, height);
            
            const radius = Math.min(width, height) * 0.4;
            rotation += 0.003;

            // Draw Connection Arcs (Threat Vectors)
            if (Math.random() > 0.8) {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(6, 182, 212, ${Math.random() * 0.2})`;
                ctx.lineWidth = 1;
                ctx.moveTo(cx, cy);
                const rVec = Math.random() * Math.PI * 2;
                ctx.lineTo(cx + Math.cos(rVec) * radius * 1.2, cy + Math.sin(rVec) * radius * 1.2);
                ctx.stroke();
            }

            // Draw Sphere
            spherePoints.forEach(p => {
                // Rotate Y
                const x1 = p.x * Math.cos(rotation) - p.z * Math.sin(rotation);
                const z1 = p.z * Math.cos(rotation) + p.x * Math.sin(rotation);
                
                // 3D Projection
                const scale = 300 / (300 - z1 * radius); // Perspective
                const x2D = x1 * radius + cx;
                const y2D = p.y * radius + cy;
                const alpha = (z1 + 1) / 2; // Fade back points

                if (alpha > 0) {
                    ctx.beginPath();
                    ctx.fillStyle = `rgba(100, 116, 139, ${alpha * 0.5})`;
                    ctx.arc(x2D, y2D, 1.5 * scale, 0, Math.PI * 2);
                    ctx.fill();
                }
            });

            // Draw "Markers" (Fake hot zones)
            markers.slice(0, 5).forEach((m, i) => {
                const offset = (i * Math.PI / 2);
                const mx = Math.cos(rotation * 1.5 + offset) * radius;
                const mz = Math.sin(rotation * 1.5 + offset) * radius;
                
                if (mz < 0) { // Only draw if on front
                    const mx2D = mx + cx;
                    const my2D = cy + Math.sin(rotation + offset) * (radius * 0.5);
                    
                    ctx.beginPath();
                    ctx.fillStyle = m.color === 'red' ? '#ef4444' : '#06b6d4';
                    ctx.shadowColor = m.color === 'red' ? '#ef4444' : '#06b6d4';
                    ctx.shadowBlur = 10;
                    ctx.arc(mx2D, my2D, 4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0;

                    // Ping ring
                    ctx.beginPath();
                    ctx.strokeStyle = m.color === 'red' ? '#ef4444' : '#06b6d4';
                    ctx.globalAlpha = (Math.sin(Date.now() / 200) + 1) / 4;
                    ctx.arc(mx2D, my2D, 12, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.globalAlpha = 1;
                }
            });

            // HUD Elements
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx, cy, radius + 20, 0, Math.PI * 2);
            ctx.setLineDash([2, 10]);
            ctx.stroke();
            ctx.setLineDash([]);

            animationFrameId = requestAnimationFrame(render);
        };

        window.addEventListener('resize', resize);
        resize();
        render();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, [active, markers, isVisible]);

    return <div ref={parentRef} className="w-full h-full absolute inset-0"><canvas ref={canvasRef} className="block" role="img" aria-label={t('dashboard.situation.globeAria')} /></div>;
};

// SVG Threat Gauge
// --- 3. WIDGETS ---

const MetricTile: React.FC<{ 
    title: string, 
    value: string | number, 
    icon: React.ElementType, 
    color: string, 
    delay?: number 
}> = ({ title, value, icon: Icon, color, delay = 0 }) => {
    return (
        <Card variant="solid" className="p-4 flex flex-col h-32 relative overflow-hidden group border-slate-800 bg-slate-900/40 hover:bg-slate-900 transition-all hover-lift animate-fade-in-up opacity-0" style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}>
            {/* Header */}
            <div className="flex justify-between items-start z-10">
                <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded bg-slate-950 border border-slate-800 ${color}`}>
                        <Icon size={14} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{title}</span>
                </div>
            </div>

            {/* Value */}
            <div className="mt-2 z-10">
                <div className="text-2xl font-black text-white font-display tracking-tight"><CipherText text={String(value)} /></div>
            </div>

        </Card>
    );
};

const CommandDeck: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const commands = useMemo(() => [
        { id: 'scan', label: t('dashboard.commandDeck.scan.label'), sub: t('dashboard.commandDeck.scan.sub'), icon: ShieldAlert, path: '/dangerous', color: 'border-red-500/30 text-red-400 hover:bg-red-950/20' },
        { id: 'sim', label: t('dashboard.commandDeck.sim.label'), sub: t('dashboard.commandDeck.sim.sub'), icon: Globe, path: '/virality', color: 'border-orange-500/30 text-orange-400 hover:bg-orange-950/20' },
        { id: 'uplink', label: t('dashboard.commandDeck.uplink.label'), sub: t('dashboard.commandDeck.uplink.sub'), icon: MessageSquare, path: '/chat', color: 'border-purple-500/30 text-accent-purple hover:bg-purple-950/20' },
        { id: 'arch', label: t('dashboard.commandDeck.arch.label'), sub: t('dashboard.commandDeck.arch.sub'), icon: Database, path: '/archive', color: 'border-blue-500/30 text-blue-400 hover:bg-blue-950/20' },
        { id: 'authors', label: t('dashboard.commandDeck.authors.label'), sub: t('dashboard.commandDeck.authors.sub'), icon: User, path: '/authors', color: 'border-cyan-500/30 text-accent-cyan hover:bg-cyan-950/20' },
        { id: 'media', label: t('dashboard.commandDeck.media.label'), sub: t('dashboard.commandDeck.media.sub'), icon: Film, path: '/media', color: 'border-green-500/30 text-green-400 hover:bg-green-950/20' },
        { id: 'fab', label: t('dashboard.commandDeck.fab.label'), sub: t('dashboard.commandDeck.fab.sub'), icon: Skull, path: '/satire', color: 'border-pink-500/30 text-pink-400 hover:bg-pink-950/20' },
        { id: 'sys', label: t('dashboard.commandDeck.sys.label'), sub: t('dashboard.commandDeck.sys.sub'), icon: Settings, path: '/settings', color: 'border-slate-500/30 text-slate-400 hover:bg-slate-800' },
    ], [t]);

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
            {commands.map(cmd => (
                <button
                    key={cmd.id}
                    onClick={() => navigate(cmd.path)}
                    className={`
                        relative flex flex-col items-center justify-center p-4 rounded-xl border bg-slate-900/40 backdrop-blur-sm transition-all duration-300 group
                        ${cmd.color} hover:border-opacity-100 hover:scale-[1.02] active:scale-[0.98]
                    `}
                >
                    <div className="mb-2 p-2 rounded-full bg-slate-950 shadow-inner group-hover:scale-110 transition-transform">
                        <cmd.icon size={18} />
                    </div>
                    <div className="text-xs font-bold uppercase tracking-wider">{cmd.label}</div>
                    <div className="text-[9px] opacity-60 font-mono mt-0.5">{cmd.sub}</div>
                    
                    {/* Corner accents */}
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-current opacity-30 group-hover:opacity-100 transition-opacity"></div>
                    <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-current opacity-30 group-hover:opacity-100 transition-opacity"></div>
                </button>
            ))}
        </div>
    );
};

// --- 4. MAIN DASHBOARD ---

export const Dashboard: React.FC = () => {
    const { t } = useTranslation();
    const theories = useAppSelector(selectAllTheories);
    
    // Derived Stats
    const totalFiles = theories.length;
    const criticalThreats = useMemo(() => theories.filter(t => t.dangerLevel.includes('High') || t.dangerLevel.includes('Extreme')).length, [theories]);
    const favoriteCount = useAppSelector(state => state.theories.favorites.length);
    const storedRecords = useStoredRecordCount();
    
    // Map Markers
    const markers = useMemo(() => theories.map(t => ({
        id: t.id,
        color: t.dangerLevel.includes('High') ? 'red' : 'cyan'
    })), [theories]);

    return (
        <PageFrame>
            <PageHeader 
                title={t('dashboard.situation.headerTitle')}
                subtitle={t('dashboard.situation.headerSubtitle')}
                icon={LayoutGrid}
                status={t('common.online').toUpperCase()}
                visualizerState="BUSY"
                actions={
                    <button 
                        onClick={() => { const el = document.getElementById('main-content'); if (el) exportElementPDF(el, 'Dashboard-Situation-Report'); }}
                        className="text-slate-400 hover:text-accent-cyan transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-slate-900 rounded-lg"
                        aria-label={t('dashboard.situation.exportPdf')}
                    >
                        <FileDown size={18} />
                    </button>
                }
            >
                <div className="flex flex-wrap gap-4 text-[10px] font-mono text-slate-500 mt-2">
                    <span className="flex items-center gap-1"><Lock size={10} className="text-accent-cyan"/> {t('dashboard.situation.encryption')}</span>
                </div>
            </PageHeader>

            {/* --- BENTO GRID LAYOUT --- */}
            <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8 auto-rows-[minmax(140px,auto)]">
                
                {/* 1. Global Map (Large Hero) */}
                <Card className="col-span-1 md:col-span-4 lg:col-span-6 row-span-2 relative bg-slate-950 border-slate-800 p-0 overflow-hidden shadow-elevation-2 group animate-fade-in-up opacity-0" style={{ animationDelay: '0ms', animationFillMode: 'forwards' }}>
                    <HoloGlobe active={true} markers={markers} />
                    {/* Overlay Grid */}
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none mix-blend-overlay"></div>
                    <div className="absolute bottom-4 left-4 z-10 text-[10px] font-mono text-slate-500">
                        <div>{t('dashboard.situation.activeNodes')}: {totalFiles}</div>
                    </div>
                </Card>

                {/* 4. Metrics Row */}
                <div className="col-span-1 md:col-span-4 lg:col-span-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                    <MetricTile 
                        title={t('dashboard.situation.metricArchived')} 
                        value={totalFiles} 
                        icon={HardDrive} 
                        color="text-slate-400" 
                        delay={0}
                    />
                    <MetricTile 
                        title={t('dashboard.situation.metricThreats')} 
                        value={criticalThreats} 
                        icon={ShieldAlert} 
                        color="text-red-500" 
                        delay={80}
                    />
                    <MetricTile 
                        title={t('dashboard.situation.metricStored')} 
                        value={storedRecords ?? '–'} 
                        icon={Database} 
                        color="text-accent-cyan" 
                        delay={160}
                    />
                    <MetricTile 
                        title={t('dashboard.situation.metricFavorites')} 
                        value={favoriteCount} 
                        icon={Heart} 
                        color="text-accent-purple" 
                        delay={240}
                    />
                </div>

                {/* 5. Command Deck */}
                <div className="col-span-1 md:col-span-4 lg:col-span-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Terminal size={16} className="text-accent-cyan" />
                        <h3 className="text-sm font-bold text-white uppercase tracking-widest">{t('dashboard.situation.commandInterface')}</h3>
                        <div className="h-px bg-slate-800 flex-1 ml-4"></div>
                    </div>
                    <CommandDeck />
                </div>

            </div>
            
        </PageFrame>
    );
};

export default Dashboard;
