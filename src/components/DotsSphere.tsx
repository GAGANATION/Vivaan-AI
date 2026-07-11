import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";

interface DotsSphereProps {
  visualState: "disconnected" | "connecting" | "listening" | "thinking" | "speaking";
  bossOverrideActive: boolean;
  activeProfile: string;
  emotion: "neutral" | "happy" | "sad" | "excited" | "flirty" | "thinking";
  onClick: () => void;
}

export function DotsSphere({
  visualState,
  bossOverrideActive,
  activeProfile,
  emotion,
  onClick,
}: DotsSphereProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(visualState);
  const activeProfileRef = useRef(activeProfile);
  const bossOverrideRef = useRef(bossOverrideActive);
  const emotionRef = useRef(emotion);
  const particlesRef = useRef<{ x: number; y: number; size: number; speed: number; angle: number; seed: number }[]>([]);
  const animFrameRef = useRef<number | null>(null);

  // Synchronize state refs to avoid running the draw loop with stale values
  useEffect(() => {
    stateRef.current = visualState;
  }, [visualState]);

  useEffect(() => {
    activeProfileRef.current = activeProfile;
  }, [activeProfile]);

  useEffect(() => {
    bossOverrideRef.current = bossOverrideActive;
  }, [bossOverrideActive]);

  useEffect(() => {
    emotionRef.current = emotion;
  }, [emotion]);

  // Generate particles (dots) once
  useEffect(() => {
    const pts = [];
    const PARTICLE_COUNT = 350; // Perfect count for beautiful density and 60fps performance
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pts.push({
        x: (Math.random() - 0.5) * 260, // Span horizontal
        y: (Math.random() - 0.5) * 60,  // Span vertical
        size: Math.random() * 2 + 1,
        speed: Math.random() * 0.8 + 0.4,
        angle: Math.random() * Math.PI * 2,
        seed: Math.random() * 100,
      });
    }
    particlesRef.current = pts;
  }, []);

  // Main drawing / animation loop using high-DPI Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let voiceAmp = 0;
    let targetAmp = 0;
    let lastTime = performance.now();

    const draw = (time: number) => {
      const delta = time - lastTime;
      lastTime = time;

      const state = stateRef.current;
      const activeEmotion = emotionRef.current;
      const isGagan = activeProfileRef.current === "gagan" || bossOverrideRef.current;

      // Adjust animation speed based on state & emotion
      let speedMultiplier = 1.0;
      if (activeEmotion === "excited") speedMultiplier = 2.2;
      else if (activeEmotion === "sad") speedMultiplier = 0.4;
      else if (activeEmotion === "thinking") speedMultiplier = 0.7;
      else if (activeEmotion === "happy") speedMultiplier = 1.4;

      // Track voice amplitude
      const baseAmp = state === "speaking" ? 0.4 : state === "listening" ? 0.12 : 0.02;
      const dynamicAmp = state === "speaking" ? ((window as any).vivaanVolume || 0) : 0;
      targetAmp = baseAmp + dynamicAmp * 1.8;

      // Slowly decay volume
      if ((window as any).vivaanVolume) {
        (window as any).vivaanVolume *= 0.85;
      }
      voiceAmp = voiceAmp + (targetAmp - voiceAmp) * 0.25;

      // Canvas dimensions (configured for 340x140 CSS space)
      const CSS_W = 340;
      const CSS_H = 140;
      const CX = CSS_W / 2;
      const CY = CSS_H / 2;

      // High-DPI support
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== CSS_W * dpr || canvas.height !== CSS_H * dpr) {
        canvas.width = CSS_W * dpr;
        canvas.height = CSS_H * dpr;
        ctx.scale(dpr, dpr);
      }

      ctx.clearRect(0, 0, CSS_W, CSS_H);

      // Define color configurations based on visualState and activeEmotion
      let colorGlow = "rgba(168, 85, 247, "; // Violet default
      let colorDotFront = "rgb(236, 72, 153)"; // Pink
      let colorDotBack = "rgb(139, 92, 246)"; // Violet
      let statusText = "STANDBY";
      let statusColor = "#a855f7";

      if (state === "disconnected") {
        colorGlow = "rgba(115, 115, 115, ";
        colorDotFront = "rgb(163, 163, 163)";
        colorDotBack = "rgb(82, 82, 82)";
        statusText = "OFFLINE";
        statusColor = "#737373";
      } else if (state === "connecting") {
        colorGlow = "rgba(6, 182, 212, "; // Cyan
        colorDotFront = "rgb(34, 211, 238)";
        colorDotBack = "rgb(6, 182, 212)";
        statusText = "SYNCING";
        statusColor = "#22d3ee";
      } else if (state === "thinking") {
        colorGlow = "rgba(6, 182, 212, "; // Cyan
        colorDotFront = "rgb(45, 212, 191)"; 
        colorDotBack = "rgb(15, 118, 110)"; 
        statusText = "THINKING";
        statusColor = "#06b6d4";
      } else {
        if (activeEmotion === "happy") {
          colorGlow = "rgba(16, 185, 129, "; // Emerald
          colorDotFront = "rgb(52, 211, 153)"; 
          colorDotBack = "rgb(14, 165, 233)"; 
          statusText = "HAPPY";
          statusColor = "#10b981";
        } else if (activeEmotion === "sad") {
          colorGlow = "rgba(59, 130, 246, "; // Blue
          colorDotFront = "rgb(147, 197, 253)"; 
          colorDotBack = "rgb(30, 58, 138)"; 
          statusText = "SAD";
          statusColor = "#3b82f6";
        } else if (activeEmotion === "excited") {
          colorGlow = "rgba(245, 158, 11, "; // Amber/Gold
          colorDotFront = "rgb(249, 115, 22)"; 
          colorDotBack = "rgb(234, 179, 8)"; 
          statusText = "EXCITED";
          statusColor = "#f59e0b";
        } else if (activeEmotion === "flirty") {
          colorGlow = "rgba(236, 72, 153, "; // Rose Pink
          colorDotFront = "rgb(244, 63, 94)"; 
          colorDotBack = "rgb(220, 38, 38)"; 
          statusText = "FLIRTY";
          statusColor = "#f43f5e";
        } else if (activeEmotion === "thinking") {
          colorGlow = "rgba(6, 182, 212, "; // Cyan
          colorDotFront = "rgb(45, 212, 191)"; 
          colorDotBack = "rgb(15, 118, 110)"; 
          statusText = "THINKING";
          statusColor = "#06b6d4";
        } else {
          // Neutral State
          if (isGagan) {
            colorGlow = "rgba(198, 255, 0, "; // Lime green for Gagan
            colorDotFront = "#c6ff00";
            colorDotBack = "rgb(16, 185, 129)";
            statusText = "LISTENING 👑";
            statusColor = "#c6ff00";
          } else {
            colorGlow = "rgba(139, 92, 246, "; 
            colorDotFront = "rgb(236, 72, 153)"; 
            colorDotBack = "rgb(139, 92, 246)"; 
            statusText = "LISTENING";
            statusColor = "#a855f7";
          }
        }
      }

      // 1. Draw the glassy Pill border & outline glow
      const pillWidth = 260 + voiceAmp * 18;
      const pillHeight = 64 + voiceAmp * 6;
      const pillX = CX - pillWidth / 2;
      const pillY = CY - pillHeight / 2;
      const cornerRadius = pillHeight / 2;

      ctx.save();
      
      // Draw outer glowing halo around the pill shape
      ctx.shadowBlur = state !== "disconnected" ? 18 + voiceAmp * 12 : 0;
      ctx.shadowColor = statusColor;
      ctx.strokeStyle = statusColor;
      ctx.lineWidth = 2.5;
      
      // Capsule Path
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillWidth, pillHeight, cornerRadius);
      ctx.stroke();
      ctx.shadowBlur = 0; // reset shadow for contents

      // Create a clipping path so that all particles and internal liquid flows are locked perfectly inside the pill!
      ctx.beginPath();
      ctx.roundRect(pillX + 1.5, pillY + 1.5, pillWidth - 3, pillHeight - 3, cornerRadius - 1.5);
      ctx.clip();

      // Draw glass dark background inside the capsule
      ctx.fillStyle = "rgba(9, 6, 15, 0.88)";
      ctx.fillRect(0, 0, CSS_W, CSS_H);

      // Draw rich fluid background glow inside the pill
      const fluidGrad = ctx.createRadialGradient(CX, CY, 0, CX, CY, pillWidth / 1.5);
      fluidGrad.addColorStop(0, colorGlow + (0.2 + voiceAmp * 0.25).toFixed(2) + ")");
      fluidGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fluidGrad;
      ctx.fillRect(0, 0, CSS_W, CSS_H);

      // 2. Draw emotional dot movements inside the capsule
      const particles = particlesRef.current;
      particles.forEach((p, idx) => {
        // Compute base flow physics
        p.angle += 0.015 * speedMultiplier;
        
        let dx = 0;
        let dy = 0;

        if (state !== "disconnected" && state !== "connecting") {
          if (activeEmotion === "happy") {
            // High-frequency bubbly vertical bounce waves
            dy = Math.sin(p.x * 0.08 + time * 0.008 + p.seed) * 12;
            dx = Math.cos(time * 0.002 + p.seed) * 4;
          } else if (activeEmotion === "sad") {
            // Heavy vertical gravity slide (teardrop drooping sliding slowly downward)
            p.y += p.speed * 0.35;
            if (p.y > pillHeight / 2) {
              p.y = -pillHeight / 2; // wrap back up
            }
            dy = p.y;
            dx = Math.sin(p.y * 0.1 + p.seed) * 2;
          } else if (activeEmotion === "excited") {
            // Energetic horizontal sparks rushing left & right at high speed
            p.x += p.speed * 3.5 * (idx % 2 === 0 ? 1 : -1);
            if (p.x > pillWidth / 2) p.x = -pillWidth / 2;
            if (p.x < -pillWidth / 2) p.x = pillWidth / 2;
            dx = p.x;
            dy = (Math.sin(p.x * 0.15 + time * 0.02) * (8 + voiceAmp * 12));
          } else if (activeEmotion === "flirty") {
            // Concentric heartbeat pulses that expand & contract organic heartbeats
            const beat = Math.pow(Math.sin(time * 0.004), 6) * 14 + Math.pow(Math.sin(time * 0.004 + 0.4), 6) * 8;
            const dist = Math.sqrt(p.x * p.x + p.y * p.y);
            const factor = dist > 0 ? (1 + beat / dist) : 1;
            dx = p.x * factor * 0.85;
            dy = p.y * factor * 0.85;
          } else if (activeEmotion === "thinking" || state === "thinking") {
            // Computer-like straight horizontal rows of datalines scanning
            const rowHeight = 12;
            const bandY = Math.round(p.y / rowHeight) * rowHeight;
            dy = bandY;
            // Sweep left-to-right continuously
            p.x += p.speed * 1.5;
            if (p.x > pillWidth / 2) p.x = -pillWidth / 2;
            dx = p.x;
          } else {
            // Neutral State: Beautiful organic sine wave flow
            dy = Math.sin(p.x * 0.04 + time * 0.003) * (6 + voiceAmp * 8);
            dx = p.x;
          }
        } else {
          // Disconnected/Connecting flow
          dy = Math.sin(p.x * 0.03 + time * 0.002) * 2;
          dx = p.x;
        }

        // Project positions relative to center of the capsule
        const finalX = CX + dx;
        const finalY = CY + dy + (activeEmotion === "sad" ? 4 : 0);

        // Draw particle dot
        const size = p.size + (state === "speaking" ? voiceAmp * 1.2 : 0);
        const alpha = 0.25 + (Math.sin(time * 0.003 + p.seed) * 0.15) + (state === "speaking" ? voiceAmp * 0.4 : 0);

        ctx.beginPath();
        ctx.arc(finalX, finalY, size, 0, Math.PI * 2);
        ctx.fillStyle = idx % 2 === 0 ? colorDotFront : colorDotBack;
        ctx.globalAlpha = alpha;
        ctx.fill();
      });

      // 3. Draw a sleek, high-tech center text overlay inside the capsule
      ctx.globalAlpha = 1.0;
      ctx.globalCompositeOperation = "source-over";

      // VIVAAN
      ctx.font = "900 13px 'Orbitron', 'Space Grotesk', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowBlur = state !== "disconnected" ? 4 : 0;
      ctx.shadowColor = "#ffffff";
      ctx.fillText("VIVAAN", CX, CY - 4);

      // Emotion status
      ctx.shadowBlur = 0;
      ctx.font = "900 7.5px 'JetBrains Mono', 'Fira Code', monospace";
      ctx.fillStyle = statusColor;
      ctx.fillText(statusText, CX, CY + 11);

      ctx.restore();

      animFrameRef.current = requestAnimationFrame(draw);
    };

    animFrameRef.current = requestAnimationFrame(draw);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const isGagan = activeProfile === "gagan" || bossOverrideActive;

  return (
    <div
      onClick={onClick}
      className="w-[340px] h-[140px] relative flex items-center justify-center cursor-pointer select-none group"
    >
      {/* Background soft layout glow */}
      <motion.div
        animate={{
          scale: visualState === "speaking" ? [0.95, 1.06, 0.95] : visualState === "thinking" ? [0.97, 1.04, 0.97] : [0.98, 1.02, 0.98],
          opacity: visualState === "disconnected" ? 0.05 : [0.12, 0.22, 0.12],
        }}
        transition={{
          repeat: Infinity,
          duration: visualState === "speaking" ? 1.0 : visualState === "thinking" ? 1.5 : 3.0,
          ease: "easeInOut",
        }}
        className={`absolute inset-4 rounded-[40px] blur-xl transition-all duration-700 ${
          visualState === "disconnected"
            ? "bg-white/5"
            : emotion === "happy"
            ? "bg-emerald-500/20"
            : emotion === "sad"
            ? "bg-blue-500/20"
            : emotion === "excited"
            ? "bg-amber-500/20"
            : emotion === "flirty"
            ? "bg-rose-500/20"
            : emotion === "thinking" || visualState === "thinking"
            ? "bg-cyan-500/20"
            : isGagan
            ? "bg-[#c6ff00]/25"
            : "bg-pink-500/20"
        }`}
      />

      {/* Crisp Canvas Pill */}
      <canvas
        ref={canvasRef}
        style={{ width: "340px", height: "140px" }}
        className="relative z-10 block"
      />
    </div>
  );
}
