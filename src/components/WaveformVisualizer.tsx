import React, { useEffect, useRef } from "react";

interface WaveformVisualizerProps {
  visualState: "disconnected" | "connecting" | "listening" | "speaking";
  bossOverrideActive: boolean;
  activeProfile: "gagan" | "boss";
}

export function WaveformVisualizer({
  visualState,
  bossOverrideActive,
  activeProfile,
}: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(visualState);
  const isBossRef = useRef(bossOverrideActive || activeProfile === "boss");

  useEffect(() => {
    stateRef.current = visualState;
  }, [visualState]);

  useEffect(() => {
    isBossRef.current = bossOverrideActive || activeProfile === "boss";
  }, [bossOverrideActive, activeProfile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        // Support High DPI displays
        const dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);
      }
    });

    resizeObserver.observe(canvas);

    const draw = () => {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);

      ctx.clearRect(0, 0, w, h);

      if (w === 0 || h === 0) {
        animId = requestAnimationFrame(draw);
        return;
      }

      const state = stateRef.current;
      const isBoss = isBossRef.current;

      // Base target amplitude
      let targetAmp = 2; // default idle flat line ripple
      if (state === "speaking") {
        // Read real voice volume, amplify it
        const vol = (window as any).vivaanVolume || 0;
        targetAmp = 8 + vol * 30;
      } else if (state === "listening") {
        // Pulse mic input wave
        targetAmp = 12 + Math.sin(phase * 4) * 3;
      } else if (state === "connecting") {
        targetAmp = 5 + Math.sin(phase * 2) * 2;
      }

      phase += 0.05;

      // Multi-line sine waves like Siri / Gemini
      const waveCount = 3;
      const opacitySteps = [0.15, 0.4, 0.8];
      const frequencySteps = [0.008, 0.015, 0.025];
      const speedSteps = [0.03, -0.05, 0.08];

      // Glow config
      ctx.shadowBlur = 12;
      ctx.shadowColor = isBoss ? "rgba(239, 68, 68, 0.6)" : "rgba(198, 255, 0, 0.6)";

      for (let i = 0; i < waveCount; i++) {
        ctx.beginPath();
        ctx.lineWidth = i === waveCount - 1 ? 2.5 : 1.2;

        // Colors
        let strokeColor = "";
        if (isBoss) {
          // Orange/red neon
          strokeColor = i === waveCount - 1
            ? `rgba(239, 68, 68, ${opacitySteps[i]})`
            : `rgba(249, 115, 22, ${opacitySteps[i]})`;
        } else {
          // Purple/Lime neon
          strokeColor = i === waveCount - 1
            ? `rgba(198, 255, 0, ${opacitySteps[i]})`
            : `rgba(139, 92, 246, ${opacitySteps[i]})`;
        }

        ctx.strokeStyle = strokeColor;

        const amp = targetAmp * (0.4 + (i / waveCount) * 0.6);
        const freq = frequencySteps[i];
        const speed = phase * speedSteps[i];

        for (let x = 0; x < w; x++) {
          // Squeeze at edges (windowing function so the wave ends nicely at sides)
          const edgeSqueeze = Math.sin((x / w) * Math.PI);
          const y = (h / 2) + Math.sin(x * freq + speed) * amp * edgeSqueeze;

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div className="w-full h-16 relative flex items-center justify-center overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ maxWidth: "100%", maxHeight: "100%" }}
      />
      
      {/* Accent ambient backing shadows */}
      <div 
        className={`absolute w-36 h-3 rounded-full blur-xl pointer-events-none opacity-20 transition-colors duration-500 ${
          bossOverrideActive || activeProfile === "boss" ? "bg-red-500" : "bg-[#c6ff00]"
        }`}
      />
    </div>
  );
}
