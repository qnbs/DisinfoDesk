import React, { useRef, useEffect, useState } from 'react';
import { useAppSelector } from '../../../store/hooks';

interface VisualizerProps {
  state?: 'IDLE' | 'BUSY' | 'ALERT' | 'LISTENING';
}

// --- Visualizer Component (High Performance) ---
export const HeaderVisualizer: React.FC<VisualizerProps> = React.memo(({ state = 'IDLE' }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<number>(0);
    const reducedMotion = useAppSelector(state => state.settings.config.reducedMotion);
    const [isVisible, setIsVisible] = useState(false); // Default off until observed

    // 1. Performance: Intersection Observer to pause rendering when off-screen
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                setIsVisible(entry.isIntersecting);
            },
            { threshold: 0.01 } // Trigger as soon as 1% is visible
        );
        
        if (containerRef.current) {
            observer.observe(containerRef.current);
        }

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        // Immediate bailout: Reduced motion, Idle state, or Off-screen
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });

        if (state === 'IDLE' || reducedMotion || !isVisible) {
            if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
            if (frameRef.current) {
                cancelAnimationFrame(frameRef.current);
                frameRef.current = 0;
            }
            return;
        }

        if (!ctx) return;

        let t = 0;
        const dpr = window.devicePixelRatio || 1;
        let width = 0;
        let height = 0;

        const resize = () => {
            const parent = canvas.parentElement;
            if (parent) {
                const rect = parent.getBoundingClientRect();
                if (width !== rect.width || height !== rect.height) {
                    width = rect.width;
                    height = rect.height;
                    canvas.style.width = `${width}px`;
                    canvas.style.height = `${height}px`;
                    canvas.width = width * dpr;
                    canvas.height = height * dpr;
                    ctx.scale(dpr, dpr);
                }
            }
        };

        const render = () => {
            if (!canvas || !ctx) return;
            
            t += state === 'BUSY' ? 0.1 : 0.05;
            
            ctx.clearRect(0, 0, width, height);
            ctx.lineWidth = 1.5;
            const centerY = height / 2;

            let baseColorRgb = '6, 182, 212'; // Cyan
            let amplitude = 10;
            
            if (state === 'BUSY') { 
                baseColorRgb = '139, 92, 246'; // Purple
                amplitude = 25; 
            } else if (state === 'ALERT') { 
                baseColorRgb = '239, 68, 68'; // Red
                amplitude = 15; 
            } else if (state === 'LISTENING') { 
                baseColorRgb = '239, 68, 68'; 
                amplitude = 20 + Math.sin(t * 10) * 10; 
            }

            // Draw 3 overlapping sine waves with varied opacity
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(${baseColorRgb}, ${0.2 + i * 0.15})`;
                for (let x = 0; x < width; x += 5) { 
                    const y = centerY + Math.sin(x * 0.02 + (t * 1.5) + i) * amplitude * Math.sin(t * 0.2);
                    if (x === 0) ctx.moveTo(x, y); 
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
            frameRef.current = requestAnimationFrame(render);
        };

        resize();
        window.addEventListener('resize', resize, { passive: true });
        render();

        return () => {
            window.removeEventListener('resize', resize);
            if (frameRef.current) cancelAnimationFrame(frameRef.current);
        };
    }, [state, reducedMotion, isVisible]);

    return (
        <div ref={containerRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
            <canvas 
                ref={canvasRef} 
                className="w-full h-full object-cover opacity-80 mix-blend-screen"
                style={{ willChange: isVisible && state !== 'IDLE' ? 'contents' : 'auto' }}
            />
        </div>
    );
});