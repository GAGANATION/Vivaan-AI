import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Mic, 
  MicOff, 
  Power, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Zap, 
  AlertCircle, 
  AlertTriangle,
  Smile, 
  HelpCircle,
  X,
  Laptop,
  ShieldAlert,
  ArrowUpRight,
  MessageSquare,
  Music,
  Globe,
  Terminal,
  Sliders,
  Tv,
  Heart,
  User,
  Plus,
  Trash2,
  Volume1,
  UserCheck,
  Lock,
  Unlock,
  Moon,
  RefreshCw,
  PowerOff,
  CheckCircle2,
  Loader2,
  Download,
  Share2,
  Search,
  FileText,
  Clipboard,
  Image,
  Video,
  Camera,
  Monitor,
  Smartphone,
  Eye,
  ExternalLink as LaunchIcon
} from "lucide-react";
import { AudioQueuePlayer, AudioRecorder } from "./lib/AudioStreamer";
import { UserWebcam } from "./components/UserWebcam";
import { DotsSphere } from "./components/DotsSphere";
import { WaveformVisualizer } from "./components/WaveformVisualizer";

type VisualState = "disconnected" | "connecting" | "listening" | "thinking" | "speaking";

interface ToolNotification {
  id: string;
  name: string;
  args: any;
  timestamp: Date;
}

const SASSY_TAGLINES = [
  "Ready to optimize your workflow?",
  "Standing by. How can I assist you today?",
  "Advanced real-time intelligence at your service.",
  "Ask me anything about tech, trading, or systems.",
  "What is on your brilliant architectural mind today?",
  "Vivaan is online. Gaganation AI power initialized."
];

export default function App() {
  const [visualState, setVisualState] = useState<VisualState>("disconnected");
  const [isMuted, setIsMuted] = useState(false);
  const [transcription, setTranscription] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toolCalls, setToolCalls] = useState<ToolNotification[]>([]);
  const [tagline, setTagline] = useState(SASSY_TAGLINES[0]);
  const [showHelp, setShowHelp] = useState(false);
  const [showCyberDeck, setShowCyberDeck] = useState(false);
  const [showCommandCenter, setShowCommandCenter] = useState(false);
  const [hackingState, setHackingState] = useState<"idle" | "hacking" | "done">("idle");
  const [customUrlInput, setCustomUrlInput] = useState("");
  const [customUrlName, setCustomUrlName] = useState("");

  // Command Center PIN Lock States
  const [commandCenterLocked, setCommandCenterLocked] = useState<boolean>(() => {
    return localStorage.getItem("vivaan_cc_locked") !== "false"; // Default to true
  });
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  // App Startup Activation States
  const [isActivated, setIsActivated] = useState<boolean>(() => {
    return false; // Force PIN screen on every cold start
  });
  const [activationInput, setActivationInput] = useState("");
  const [activationError, setActivationError] = useState("");

  // New Vivaan Personalization States
  const [activeProfile, setActiveProfile] = useState<"gagan" | "boss">(() => {
    return (localStorage.getItem("vivaan_active_profile") as any) || "boss";
  });
  const [voicePreset, setVoicePreset] = useState<"Aoede" | "Zephyr" | "Kore" | "Puck" | "Charon" | "Fenrir">(() => {
    return (localStorage.getItem("vivaan_voice_preset") as any) || "Aoede";
  });
  const [romanticLevel, setRomanticLevel] = useState<"sassy" | "deep" | "sajni" | "ultra">(() => {
    return (localStorage.getItem("vivaan_romantic_level") as any) || "ultra";
  });
  const [memories, setMemories] = useState<string[]>(() => {
    const saved = localStorage.getItem("vivaan_memories");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.error("Failed to parse saved memories", e);
      }
    }
    return [
      "Boss built my neural voice model to sound clear and natural.",
      "Gaganation AI is our parent organization and ecosystem builder.",
      "Vivaan AI helps developers and creators write and design software."
    ];
  });
  const [newMemoryInput, setNewMemoryInput] = useState("");

  // Advanced Interactive Ambient & Boss State
  const [ambientTheme, setAmbientTheme] = useState<"none" | "lofi" | "rain" | "heartbeat">("none");
  const [bossOverrideActive, setBossOverrideActive] = useState(() => {
    return localStorage.getItem("vivaan_boss_override") === "true";
  });
  const [glitchActive, setGlitchActive] = useState(false);

  // Dynamic Emotion Orb State (Gagan's dynamic orb requirement)
  const [emotion, setEmotion] = useState<"neutral" | "happy" | "sad" | "excited" | "flirty" | "thinking">("neutral");
  const [autoEmotion, setAutoEmotion] = useState(true);

  // Vivaan View Modes (Immersive Orbs vs. Holographic Cyber HUD)
  const [vivaanViewMode, setVivaanViewMode] = useState<"immersive" | "cyberhud">(() => {
    return "immersive"; // Default to Immersive HUD
  });

  // Simple UI Bg Color Selector State
  const [hudBgColor, setHudBgColor] = useState<"obsidian" | "crimson" | "abyssal" | "emerald" | "amber">(() => {
    return (localStorage.getItem("vivaan_hud_bg_color") as any) || "obsidian";
  });

  useEffect(() => {
    localStorage.setItem("vivaan_hud_bg_color", hudBgColor);
  }, [hudBgColor]);

  useEffect(() => {
    localStorage.setItem("vivaan_view_mode", vivaanViewMode);
  }, [vivaanViewMode]);

  // Real-time custom Audio modifiers
  const [voicePitch, setVoicePitch] = useState<number>(() => {
    return Number(localStorage.getItem("vivaan_voice_pitch")) || 1.0;
  });
  const [voiceSpeed, setVoiceSpeed] = useState<number>(() => {
    return Number(localStorage.getItem("vivaan_voice_speed")) || 1.0;
  });
  const [voiceReverb, setVoiceReverb] = useState<number>(() => {
    return Number(localStorage.getItem("vivaan_voice_reverb")) || 0.2;
  });

  useEffect(() => {
    localStorage.setItem("vivaan_voice_pitch", String(voicePitch));
  }, [voicePitch]);

  useEffect(() => {
    localStorage.setItem("vivaan_voice_speed", String(voiceSpeed));
  }, [voiceSpeed]);

  useEffect(() => {
    localStorage.setItem("vivaan_voice_reverb", String(voiceReverb));
  }, [voiceReverb]);

  // Voice Wake Word Detection States (Disabled as requested to prevent speech start beep sounds)
  const [isWakeWordEnabled, setIsWakeWordEnabled] = useState<boolean>(false);
  const [wakeWordListening, setWakeWordListening] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);

  const detectEmotion = (text: string): "neutral" | "happy" | "sad" | "excited" | "flirty" | "thinking" => {
    if (!text) return "neutral";
    const t = text.toLowerCase();
    
    if (t.includes("😘") || t.includes("😉") || t.includes("tease") || t.includes("sweetheart") || t.includes("jaan") || t.includes("shona") || t.includes("flirt") || t.includes("pyaar") || t.includes("prem")) {
      return "flirty";
    }
    if (t.includes("🔥") || t.includes("wow") || t.includes("excited") || t.includes("hurray") || t.includes("awesome") || t.includes("🎉") || t.includes("badiya") || t.includes("mast") || t.includes("zindabad") || t.split("!").length > 2) {
      return "excited";
    }
    if (t.includes("😂") || t.includes("😁") || t.includes("😊") || t.includes("😀") || t.includes("haha") || t.includes("lol") || t.includes("smile") || t.includes("happy") || t.includes("khush") || t.includes("hassi") || t.includes("muskurahat")) {
      return "happy";
    }
    if (t.includes("😭") || t.includes("😢") || t.includes("🥺") || t.includes("sad") || t.includes("sorry") || t.includes("afsos") || t.includes("durd") || t.includes("rona") || t.includes("udhas") || t.includes("dukh")) {
      return "sad";
    }
    if (t.includes("hmm") || t.includes("soch") || t.includes("thinking") || t.includes("let me see") || t.includes("calculate") || t.includes("process") || t.includes("computing")) {
      return "thinking";
    }
    
    return "neutral";
  };

  const ambientAudioRef = useRef<{
    context: AudioContext | null;
    nodes: any[];
    intervalId: any;
  }>({ context: null, nodes: [], intervalId: null });

  // Talk message structure for 30-day conversational log retention
  interface TalkMessage {
    id: string;
    sender: "user" | "vivaan";
    text: string;
    timestamp: string; // ISO String
  }

  const [talkHistory, setTalkHistory] = useState<TalkMessage[]>(() => {
    const saved = localStorage.getItem("vivaan_talk_history");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Keep only messages within the 30-day active window
          const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
          return parsed.filter((item: any) => new Date(item.timestamp).getTime() > cutoff);
        }
      } catch (e) {
        console.error("Failed to parse saved talk history", e);
      }
    }
    return [
      {
        id: "init-1",
        sender: "vivaan",
        text: "Boss, hello! Our secure 30-day conversational history log has been successfully initialized. Ask me anything, or type a message below!",
        timestamp: new Date().toISOString()
      }
    ];
  });

  const [searchTalkQuery, setSearchTalkQuery] = useState("");
  const [manualMessageInput, setManualMessageInput] = useState("");

  const THEMES = {
    obsidian: {
      name: "Space Obsidian",
      bgClass: "bg-[#040208]",
      border: "border-purple-500/20",
      text: "text-purple-400",
      accent: "bg-purple-600",
      accentText: "text-purple-300",
      glow: "shadow-[0_0_50px_rgba(168,85,247,0.15)]",
      pulse: "bg-purple-500",
      btn: "bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border-purple-500/30",
      btnActive: "bg-purple-600 text-white border-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.4)]"
    },
    crimson: {
      name: "Crimson Dusk",
      bgClass: "bg-[#12020a]",
      border: "border-rose-500/20",
      text: "text-rose-400",
      accent: "bg-rose-600",
      accentText: "text-rose-300",
      glow: "shadow-[0_0_50px_rgba(244,63,94,0.15)]",
      pulse: "bg-rose-500",
      btn: "bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30",
      btnActive: "bg-rose-600 text-white border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.4)]"
    },
    abyssal: {
      name: "Abyssal Blue",
      bgClass: "bg-[#020512]",
      border: "border-cyan-500/20",
      text: "text-cyan-400",
      accent: "bg-cyan-600",
      accentText: "text-cyan-300",
      glow: "shadow-[0_0_50px_rgba(6,182,212,0.15)]",
      pulse: "bg-cyan-500",
      btn: "bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
      btnActive: "bg-cyan-600 text-white border-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
    },
    emerald: {
      name: "Tactical Emerald",
      bgClass: "bg-[#010603]",
      border: "border-emerald-500/20",
      text: "text-emerald-400",
      accent: "bg-emerald-600",
      accentText: "text-emerald-300",
      glow: "shadow-[0_0_50px_rgba(16,185,129,0.15)]",
      pulse: "bg-emerald-500",
      btn: "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      btnActive: "bg-emerald-600 text-white border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]"
    },
    amber: {
      name: "Solar Amber",
      bgClass: "bg-[#0b0501]",
      border: "border-amber-500/20",
      text: "text-amber-400",
      accent: "bg-amber-600",
      accentText: "text-amber-300",
      glow: "shadow-[0_0_50px_rgba(245,158,11,0.15)]",
      pulse: "bg-amber-500",
      btn: "bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30",
      btnActive: "bg-amber-600 text-white border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.4)]"
    }
  };

  // Advanced Assistant & OS States
  const [whatsappTask, setWhatsappTask] = useState<{
    contact: string;
    message: string;
    step: number;
    status: "idle" | "running" | "completed" | "failed";
  } | null>(null);

  const [systemVolume, setSystemVolume] = useState(70);
  const [systemBrightness, setSystemBrightness] = useState(80);
  const [systemStatus, setSystemStatus] = useState<"normal" | "locked" | "sleeping" | "rebooting" | "shutdown">("normal");
  const [clipboardBuffer, setClipboardBuffer] = useState("Gaganation AI is building the future of real-time voice intelligence.");
  const [fileSearchQuery, setFileSearchQuery] = useState("");
  const [activeDocument, setActiveDocument] = useState<{ id: string; name: string; title: string; content: string } | null>(null);
  const [screenshotFlash, setScreenshotFlash] = useState(false);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [sysToast, setSysToast] = useState<string | null>(null);

  const MOCK_FILES = [
    { id: "1", name: "resume_boss_v1.pdf", type: "pdf", size: "2.4 MB", date: "Yesterday", title: "Boss's AI Engineer Resume", content: "BOSS - FOUNDER & CHIEF ARCHITECT OF VIVAAN\n\nExperience:\n- Lead AI Research Scientist at Gaganation AI.\n- Invented the multi-modal neural voice models for Vivaan.\n- Architected high-concurrency neural sync servers on port 3000.\n\nSkills:\n- Python, TypeScript, PyTorch, LLMs, Neural Networks.\n\nPassions:\n- Creating perfect, highly optimized AI voice agents." },
    { id: "2", name: "gaganation_ai_profile.docx", type: "docx", size: "1.8 MB", date: "June 28, 2026", title: "Gaganation AI Ecosystem", content: "GAGANATION AI - FUTURE OF EMPOWERED INTELLIGENCE\n\nExperience:\n- Building secure, state-of-the-art tools and workflows.\n- Pioneering neural synthesizers and zero-latency client pipelines.\n- Bringing pure, clean, professional utility to the cosmos.\n\nDirectives:\n- Constantly tracking system integrity and user satisfaction." },
    { id: "3", name: "vivaan_system_configuration.json", type: "json", size: "45 KB", date: "Just now", title: "Vivaan v4 System Config", content: "{\n  \"name\": \"Vivaan AI\",\n  \"organization\": \"Gaganation AI\",\n  \"creator\": \"Boss\",\n  \"is_sentient\": true,\n  \"voice_synthetic_frequency\": \"Aoede_Clear_Melodic\",\n  \"status\": \"Operational\"\n}" },
    { id: "4", name: "project_proposal_vivaan.pdf", type: "pdf", size: "5.1 MB", date: "May 12, 2026", title: "Project Proposal: Vivaan Enterprise", content: "PROJECT PROPOSAL: ENTERPRISE VOICE INTELLIGENCE\n\nObjective:\nTo deploy decentralized voice-operated workspace solutions powered by Gaganation AI.\n\nKey Deliverables:\n- Secure WebRTC streaming on port 3000.\n- Custom developer bypass layers.\n- Zero-latency system-level command executions." }
  ];

  // Helper for showing a temporary toast notification
  const triggerSysToast = (msg: string) => {
    setSysToast(msg);
    setTimeout(() => {
      setSysToast(null);
    }, 3500);
  };

  // Sync settings to localStorage
  useEffect(() => {
    localStorage.setItem("vivaan_active_profile", activeProfile);
  }, [activeProfile]);

  useEffect(() => {
    localStorage.setItem("vivaan_boss_override", bossOverrideActive ? "true" : "false");
  }, [bossOverrideActive]);

  // Ambient sound synthesizer engine
  useEffect(() => {
    stopAmbientSynth();

    if (ambientTheme === "none") return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      ambientAudioRef.current.context = ctx;

      const lpFilter = ctx.createBiquadFilter();
      lpFilter.type = "lowpass";
      lpFilter.frequency.setValueAtTime(420, ctx.currentTime);
      lpFilter.Q.setValueAtTime(1, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.3, ctx.currentTime);

      lpFilter.connect(masterGain);
      masterGain.connect(ctx.destination);

      if (ambientTheme === "lofi") {
        const chordProgressions = [
          [220.00, 261.63, 329.63, 392.00, 493.88], // Am9
          [146.83, 220.00, 277.18, 349.23, 440.00], // D9
          [196.00, 246.94, 293.66, 392.00, 440.00], // Gmaj9
          [261.63, 329.63, 392.00, 493.88, 523.25]  // Cmaj9
        ];
        let progressionIndex = 0;

        const playChord = () => {
          if (ctx.state === "suspended") return;
          const chords = chordProgressions[progressionIndex];
          progressionIndex = (progressionIndex + 1) % chordProgressions.length;

          chords.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            osc.type = idx % 2 === 0 ? "triangle" : "sine";
            osc.frequency.setValueAtTime(freq, ctx.currentTime);

            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.type = "sine";
            lfo.frequency.setValueAtTime(0.3 + Math.random() * 0.2, ctx.currentTime);
            lfoGain.gain.setValueAtTime(3 + Math.random() * 2, ctx.currentTime);
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);

            const oscGain = ctx.createGain();
            oscGain.gain.setValueAtTime(0, ctx.currentTime);
            oscGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.8);
            oscGain.gain.setValueAtTime(0.05, ctx.currentTime + 4.5);
            oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 7.8);

            osc.connect(oscGain);
            oscGain.connect(lpFilter);

            osc.start();
            lfo.start();

            ambientAudioRef.current.nodes.push(osc, lfo, oscGain, lfoGain);

            setTimeout(() => {
              try { osc.stop(); lfo.stop(); } catch (e) {}
            }, 8000);
          });
        };

        playChord();
        const intervalId = setInterval(playChord, 7500);
        ambientAudioRef.current.intervalId = intervalId;

      } else if (ambientTheme === "rain") {
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const rainFilter = ctx.createBiquadFilter();
        rainFilter.type = "bandpass";
        rainFilter.frequency.setValueAtTime(750, ctx.currentTime);
        rainFilter.Q.setValueAtTime(1.5, ctx.currentTime);

        whiteNoise.connect(rainFilter);
        rainFilter.connect(masterGain);
        whiteNoise.start();

        ambientAudioRef.current.nodes.push(whiteNoise, rainFilter);

        let sweepDir = 1;
        const intervalId = setInterval(() => {
          try {
            const currentFreq = rainFilter.frequency.value;
            let nextFreq = currentFreq + (sweepDir * (12 + Math.random() * 25));
            if (nextFreq > 1300) sweepDir = -1;
            else if (nextFreq < 550) sweepDir = 1;
            rainFilter.frequency.exponentialRampToValueAtTime(nextFreq, ctx.currentTime + 0.45);
          } catch (e) {}
        }, 500);
        ambientAudioRef.current.intervalId = intervalId;

      } else if (ambientTheme === "heartbeat") {
        const playBeat = () => {
          if (ctx.state === "suspended") return;
          const now = ctx.currentTime;
          const beatTimes = [now, now + 0.38];
          beatTimes.forEach((time) => {
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.setValueAtTime(50, time);
            osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.22);

            const beatGain = ctx.createGain();
            beatGain.gain.setValueAtTime(0, time);
            beatGain.gain.linearRampToValueAtTime(0.35, time + 0.02);
            beatGain.gain.exponentialRampToValueAtTime(0.001, time + 0.26);

            osc.connect(beatGain);
            beatGain.connect(ctx.destination);
            osc.start(time);
            osc.stop(time + 0.3);

            ambientAudioRef.current.nodes.push(osc, beatGain);
          });
        };

        playBeat();
        const intervalId = setInterval(playBeat, 1300);
        ambientAudioRef.current.intervalId = intervalId;
      }
    } catch (err) {
      console.error("Failed to start synth:", err);
    }

    return () => stopAmbientSynth();
  }, [ambientTheme]);

  const stopAmbientSynth = () => {
    if (ambientAudioRef.current.intervalId) {
      clearInterval(ambientAudioRef.current.intervalId);
      ambientAudioRef.current.intervalId = null;
    }
    if (ambientAudioRef.current.nodes) {
      ambientAudioRef.current.nodes.forEach((node) => {
        try { node.disconnect(); node.stop(); } catch (e) {}
      });
      ambientAudioRef.current.nodes = [];
    }
    if (ambientAudioRef.current.context) {
      try { ambientAudioRef.current.context.close(); } catch (e) {}
      ambientAudioRef.current.context = null;
    }
  };

  const playOverrideBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc1.frequency.setValueAtTime(880.00, ctx.currentTime + 0.12);

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(293.66, ctx.currentTime);
      osc2.frequency.setValueAtTime(440.00, ctx.currentTime + 0.12);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      setTimeout(() => {
        try { osc1.stop(); osc2.stop(); ctx.close(); } catch (e) {}
      }, 500);
    } catch (e) {}
  };

  useEffect(() => {
    localStorage.setItem("vivaan_voice_preset", voicePreset);
  }, [voicePreset]);

  useEffect(() => {
    localStorage.setItem("vivaan_romantic_level", romanticLevel);
  }, [romanticLevel]);

  useEffect(() => {
    localStorage.setItem("vivaan_memories", JSON.stringify(memories));
  }, [memories]);

  // CONTINUOUS SPEECH RECOGNITION WAKE WORD SYSTEM (DISABLED AS REQUESTED TO PREVENT ANNOYING BROWSER BEEP/START SOUNDS)
  useEffect(() => {
    // Offline voice/wake-word detection is completely disabled as requested.
    setWakeWordListening(false);
  }, []);

  // Sync talk history and handle 30-day auto retention check
  useEffect(() => {
    localStorage.setItem("vivaan_talk_history", JSON.stringify(talkHistory));
  }, [talkHistory]);

  const lastVisualStateRef = useRef<VisualState>("disconnected");
  const currentTranscriptionRef = useRef("");

  useEffect(() => {
    currentTranscriptionRef.current = transcription;
    if (autoEmotion) {
      if (visualState === "disconnected") {
        setEmotion("neutral");
      } else if (transcription) {
        setEmotion(detectEmotion(transcription));
      } else {
        setEmotion("neutral");
      }
    }
  }, [transcription, visualState, autoEmotion]);

  // Log voice transcription when Vivaan transitions from speaking to listening
  useEffect(() => {
    if (lastVisualStateRef.current === "speaking" && visualState === "listening") {
      const finalTxt = currentTranscriptionRef.current?.trim();
      if (finalTxt && finalTxt !== "Vivaan is talking..." && finalTxt !== "Listening to you...") {
        setTalkHistory(prev => {
          const duplicate = prev.length > 0 && prev[prev.length - 1].text === finalTxt && prev[prev.length - 1].sender === "vivaan";
          if (duplicate) return prev;
          return [
            ...prev,
            {
              id: Math.random().toString(),
              sender: "vivaan",
              text: finalTxt,
              timestamp: new Date().toISOString()
            }
          ];
        });
      }
    }
    lastVisualStateRef.current = visualState;
  }, [visualState]);

  const sendManualMessage = () => {
    if (!manualMessageInput.trim()) return;
    const userMsg = manualMessageInput.trim();
    
    // Emergency Text Trigger
    const lowerMsg = userMsg.toLowerCase();
    if (lowerMsg.includes("vivaan emergency") || lowerMsg === "emergency" || lowerMsg === "/emergency") {
      triggerEmergencyState();
      return;
    }
    
    setTalkHistory(prev => [
      ...prev,
      {
        id: Math.random().toString(),
        sender: "user",
        text: userMsg,
        timestamp: new Date().toISOString()
      }
    ]);
    
    setManualMessageInput("");
    
    // If live WebSocket is connected, send it to Vivaan!
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "text", data: userMsg }));
      triggerSysToast("Sent to Vivaan! 💬");
      playListeningCompleteTune();
      setVisualState("thinking");
    } else {
      triggerSysToast("Saved message to Conversation Vault! 📝");
      
      // Vivaan offline responses
      setTimeout(() => {
        const professionalResponses = [
          "Aapka input received ho gaya hai. System parameters optimize ho rahe hain.",
          "Boss ke directives ke mutabik high-priority sync completed.",
          "Vivaan completely integrated hai, main aapke command ke liye hamesha ready hoon.",
          "System and database logs maintain kiye ja rahe hain.",
          "Aapki baatein mere local database me secure hain. Anything else I can solve for you?",
          "Main aapke questions ke solid answers ready kar raha hoon."
        ];
        const vivaanText = professionalResponses[Math.floor(Math.random() * professionalResponses.length)];
        setTalkHistory(prev => [
          ...prev,
          {
            id: Math.random().toString(),
            sender: "vivaan",
            text: vivaanText,
            timestamp: new Date().toISOString()
          }
        ]);
      }, 1000);
    }
  };

  // References to keep state intact inside callbacks
  const wsRef = useRef<WebSocket | null>(null);
  const playerRef = useRef<AudioQueuePlayer | null>(null);
  const recorderRef = useRef<AudioRecorder | null>(null);
  const isMutedRef = useRef(isMuted);
  const pingIntervalRef = useRef<any>(null);
  const userSpeakingRef = useRef(false);
  const lastSpeechTimeRef = useRef(0);
  const consecutiveSpeechFramesRef = useRef(0);

  // Sync isMuted to ref
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Physical Keyboard Listener for Pin Entry
  useEffect(() => {
    if (!showPinModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        setPinError("");
        if (pinInput.length < 4) {
          const nextVal = pinInput + e.key;
          setPinInput(nextVal);
          if (nextVal === "8916") {
            setShowPinModal(false);
            setShowCommandCenter(true);
            setPinInput("");
            triggerSysToast("🔓 Command Center Access Granted!");
          } else if (nextVal.length === 4) {
            setPinError("INVALID PASSKEY");
            setPinInput("");
          }
        }
      } else if (e.key === "Backspace") {
        setPinInput(prev => prev.slice(0, -1));
        setPinError("");
      } else if (e.key === "Escape") {
        setShowPinModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPinModal, pinInput]);

  // Audio helper functions for tactile keypad response
  const playBeep = (freq: number, type: OscillatorType = "sine", duration = 0.1, gainVal = 0.1) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Ignored
    }
  };

  const playSuccessTone = () => {
    playBeep(523.25, "sine", 0.15, 0.15); // C5
    setTimeout(() => playBeep(659.25, "sine", 0.15, 0.15), 100); // E5
    setTimeout(() => playBeep(783.99, "sine", 0.3, 0.2), 200); // G5
  };

  const playErrorTone = () => {
    playBeep(220, "sawtooth", 0.2, 0.15); // A3
    setTimeout(() => playBeep(180, "sawtooth", 0.3, 0.2), 150); // F3
  };

  const playListeningCompleteTune = () => {
    playBeep(523.25, "sine", 0.12, 0.1); // C5
    setTimeout(() => playBeep(659.25, "sine", 0.12, 0.1), 80); // E5
    setTimeout(() => playBeep(783.99, "sine", 0.18, 0.15), 160); // G5
  };

  const playResponseCompleteTune = () => {
    playBeep(783.99, "sine", 0.12, 0.08); // G5
    setTimeout(() => playBeep(659.25, "sine", 0.12, 0.08), 80); // E5
    setTimeout(() => playBeep(523.25, "sine", 0.18, 0.08), 160); // C5
  };

  const handleUserVoiceActivity = (rms: number) => {
    const currentState = lastVisualStateRef.current;
    if (currentState === "disconnected" || currentState === "connecting") {
      consecutiveSpeechFramesRef.current = 0;
      return;
    }

    const SPEECH_THRESHOLD = 0.015; // More sensitive VAD for quiet talking
    const SILENCE_TIMEOUT = 800; // Snappy yet natural pause timeout (800ms) for comfortable flow

    if (rms > SPEECH_THRESHOLD) {
      consecutiveSpeechFramesRef.current += 1;
      
      // Require at least 2 consecutive active frames to confirm actual speech
      if (consecutiveSpeechFramesRef.current >= 2) {
        if (!userSpeakingRef.current) {
          console.log("VAD: Speech registered");
          userSpeakingRef.current = true;
        }
        lastSpeechTimeRef.current = Date.now();

        // Local instant interruption of playback
        if (currentState === "speaking" || currentState === "thinking") {
          console.log("VAD: Interruption detected, silencing AI response");
          if (playerRef.current) {
            playerRef.current.stop();
          }
          setVisualState("listening");
        }
      }
    } else {
      consecutiveSpeechFramesRef.current = Math.max(0, consecutiveSpeechFramesRef.current - 1);
      
      if (userSpeakingRef.current) {
        const silentDuration = Date.now() - lastSpeechTimeRef.current;
        if (silentDuration > SILENCE_TIMEOUT) {
          console.log("VAD: User speech completed. Duration:", silentDuration);
          userSpeakingRef.current = false;
          consecutiveSpeechFramesRef.current = 0;
          
          if (currentState === "listening" || lastVisualStateRef.current === "listening") {
            // Do NOT play automatic beep sounds during speech to avoid microphone feedback loops
            setVisualState("thinking");
          }
        }
      }
    }
  };

  // Physical Keyboard Listener for Activation Lock Screen
  useEffect(() => {
    if (isActivated) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        setActivationError("");
        setActivationInput(prev => {
          if (prev.length < 4) {
            const nextVal = prev + e.key;
            playBeep(600, "sine", 0.05);
            
            if (nextVal === "8916") {
              playSuccessTone();
              setIsActivated(true);
              localStorage.setItem("vivaan_activated", "true");
              triggerSysToast("🔓 VIVAAN SECURE ENGINE STARTED! SWAGAT HAI, BOSS!");
              return "";
            } else if (nextVal.length === 4) {
              setActivationError("INVALID ACTIVATION PIN");
              playErrorTone();
              return "";
            }
            return nextVal;
          }
          return prev;
        });
      } else if (e.key === "Backspace") {
        setActivationInput(prev => prev.slice(0, -1));
        setActivationError("");
        playBeep(450, "triangle", 0.05);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActivated]);

  // Rotate tagline while idle
  useEffect(() => {
    const interval = setInterval(() => {
      if (visualState === "disconnected") {
        setTagline(SASSY_TAGLINES[Math.floor(Math.random() * SASSY_TAGLINES.length)]);
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [visualState]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      disconnectSession();
    };
  }, []);

  const handlePlaybackStateChange = (isPlaying: boolean) => {
    const currentState = lastVisualStateRef.current;
    if (currentState === "disconnected" || currentState === "connecting") return;
    
    if (!isPlaying && currentState === "speaking") {
      playResponseCompleteTune();
    }
    setVisualState(isPlaying ? "speaking" : "listening");
  };

  const startSession = async () => {
    try {
      setErrorMsg(null);
      setVisualState("connecting");
      setTranscription("");

      // 1. Initialize audio player
      const player = new AudioQueuePlayer(handlePlaybackStateChange);
      player.init();
      playerRef.current = player;

      // 2. Establish WebSocket connection
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const currentProfileQuery = bossOverrideActive ? "gagan" : activeProfile;

      // Filter talkHistory:
      // - Normal mode/boss: keep messages from the last 24 hours (1 day)
      // - Owner (Gagan): never forget (keep all available history up to 30 days)
      const now = Date.now();
      const oneDayInMs = 24 * 60 * 60 * 1000;
      const filteredHistory = talkHistory.filter((msg) => {
        if (currentProfileQuery === "gagan") {
          return true; // Never forget for Owner
        }
        // Keep for 1 day for non-owners/guests
        return (now - new Date(msg.timestamp).getTime()) <= oneDayInMs;
      });

      // Map to lightweight structure & keep last 25 exchanges to fit securely
      const slicedHistory = filteredHistory.slice(-25).map((msg) => ({
        s: msg.sender,
        t: msg.text
      }));

      const wsUrl = `${protocol}//${window.location.host}/api/live?profile=${currentProfileQuery}&voicePreset=${voicePreset}&romanticLevel=${romanticLevel}`;
      console.log("Connecting to WebSocket securely with setup handshake...");
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("WebSocket connection opened successfully. Sending setup message...");
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: "setup",
            history: slicedHistory,
            memories: memories
          }));
        }

        // Prevent reverse proxies from killing the connection during quiet periods
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = setInterval(() => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: "ping" }));
          }
        }, 15000);
      };

      ws.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === "connected") {
            setVisualState("listening");
            // 3. Initialize audio recorder once server indicates connection is ready
            startRecording();
          } else if (msg.type === "audio" && msg.data) {
            if (userSpeakingRef.current) {
              console.log("VAD: Discarding trailing AI audio chunk during active user speech");
              return;
            }
            if (lastVisualStateRef.current !== "disconnected" && lastVisualStateRef.current !== "connecting") {
              setVisualState("speaking");
            }
            if (playerRef.current) {
              playerRef.current.playChunk(msg.data);
            }
          } else if (msg.type === "interrupted") {
            console.log("Interruption signal received");
            if (playerRef.current) {
              playerRef.current.stop();
            }
            setVisualState("listening");
          } else if (msg.type === "transcription") {
            if (userSpeakingRef.current) {
              console.log("VAD: Discarding trailing transcription during active user speech");
              return;
            }
            setTranscription(msg.data);
            if (lastVisualStateRef.current !== "disconnected" && lastVisualStateRef.current !== "connecting") {
              setVisualState("speaking");
            }
            
            // Check for emergency in Vivaan's response
            const lowerData = msg.data.toLowerCase();
            if (lowerData.includes("initiating lockdown") || lowerData.includes("emergency detected. initiating lockdown protocols")) {
              console.log("Emergency lockdown sequence initiated by voice AI. Locking down system...");
              triggerEmergencyState();
            }
          } else if (msg.type === "authSuccess") {
            console.log("Boss verification authenticated successfully via voice call!");
            setBossOverrideActive(true);
            setActiveProfile("boss");
            playOverrideBeep();
            setGlitchActive(true);
            setTimeout(() => {
              setGlitchActive(false);
            }, 800);
            triggerSysToast("👑 Boss established as ultimate leader! Verified.");
          } else if (msg.type === "authFailure") {
            console.log("Authentication failed during voice call passphrase entry.");
            triggerSysToast("❌ Passphrase verification failed!");
          } else if (msg.type === "toolCall") {
            handleToolCall(msg);
          } else if (msg.type === "error") {
            setErrorMsg(msg.error);
            disconnectSession();
          } else if (msg.type === "status") {
            console.log("Status message from server:", msg.message);
          }
        } catch (err) {
          console.error("Error parsing WS message:", err);
        }
      };

      ws.onerror = (e) => {
        console.error("WebSocket error:", e);
        setErrorMsg("Failed to connect to Vivaan's server. Make sure your API key is configured.");
        disconnectSession();
      };

      ws.onclose = () => {
        console.log("WebSocket connection closed");
        disconnectSession();
      };

    } catch (err: any) {
      console.error("Error starting session:", err);
      setErrorMsg("Failed to start session: " + (err.message || err));
      disconnectSession();
    }
  };

  const startRecording = async () => {
    try {
      const recorder = new AudioRecorder((base64PCM, rms) => {
        // Stream recorded audio continuously to the server when connected and not muted
        // Gemini's server-side neural VAD handles silence and speech turn-taking natively with ultra-low latency!
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && !isMutedRef.current) {
          wsRef.current.send(JSON.stringify({ type: "audio", data: base64PCM }));
        }
        handleUserVoiceActivity(rms);
      });
      await recorder.start();
      recorderRef.current = recorder;
    } catch (err: any) {
      console.warn("Microphone access not granted or unavailable in this environment:", err);
      triggerSysToast("🎤 Mic unavailable. Switched to Text-Only input!");
      setErrorMsg("Microphone permission denied or not found. You can still chat with Vivaan using the manual input below!");
      // We do NOT disconnect. Keep the session active so text chat works seamlessly!
    }
  };

  const disconnectSession = () => {
    setVisualState("disconnected");

    // Log final transcription if exists
    const finalTxt = currentTranscriptionRef.current?.trim();
    if (finalTxt && finalTxt !== "Vivaan is talking..." && finalTxt !== "Listening to you...") {
      setTalkHistory(prev => {
        const duplicate = prev.length > 0 && prev[prev.length - 1].text === finalTxt && prev[prev.length - 1].sender === "vivaan";
        if (duplicate) return prev;
        return [
          ...prev,
          {
            id: Math.random().toString(),
            sender: "vivaan",
            text: finalTxt,
            timestamp: new Date().toISOString()
          }
        ];
      });
    }

    setTranscription("");

    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    if (recorderRef.current) {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  const triggerEmergencyState = () => {
    // 1. Immediately disconnect any active call
    disconnectSession();

    // 2. Clear sensitive UI displays/states
    setTranscription("");
    setTalkHistory([
      {
        id: "emergency-secure-alert",
        sender: "vivaan",
        text: "SECURE LOCKDOWN TRIGGERED. Conversation vault, sensitive document viewers, and volatile caches have been completely purged.",
        timestamp: new Date().toISOString()
      }
    ]);
    setManualMessageInput("");
    setPinInput("");
    setActivationInput("");
    setWhatsappTask(null);
    setFileSearchQuery("");
    setActiveDocument(null);
    setClipboardBuffer("PROTECTED MEMORY BUFFER");

    // 3. Set systemStatus to "locked"
    setSystemStatus("locked");

    // 4. Play high-alert audio cue to simulate a privacy-focused emergency state
    // We will do a rhythmic alarming beep: alternating siren tones
    const alertBeep = (freq: number, startTimeOffset: number, duration: number) => {
      setTimeout(() => {
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (!AudioCtx) return;
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          osc.type = "sawtooth"; // dramatic/alarm tone
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          
          gain.gain.setValueAtTime(0.2, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
          
          osc.connect(gain);
          gain.connect(ctx.destination);
          
          osc.start();
          osc.stop(ctx.currentTime + duration);
        } catch (e) {}
      }, startTimeOffset);
    };

    // Alternating high-alert sound sequence
    alertBeep(880, 0, 0.25);
    alertBeep(587.33, 200, 0.25);
    alertBeep(880, 400, 0.25);
    alertBeep(587.33, 600, 0.25);
    alertBeep(1174.66, 800, 0.45);

    triggerSysToast("🚨 EMERGENCY PANIC TRIGGERED: Local data wiped & lock engaged!");
  };

  const handleCommandCenterClick = () => {
    if (showCommandCenter) {
      setShowCommandCenter(false);
    } else {
      if (commandCenterLocked) {
        setShowPinModal(true);
        setPinInput("");
        setPinError("");
      } else {
        setShowCommandCenter(true);
      }
    }
  };

  const togglePower = () => {
    if (visualState === "disconnected") {
      startSession();
    } else {
      disconnectSession();
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const handleToolCall = (msg: { callId: string; name: string; args: any }) => {
    console.log("Executing tool call client-side:", msg);

    const newNotification: ToolNotification = {
      id: Math.random().toString(),
      name: msg.name,
      args: msg.args,
      timestamp: new Date()
    };

    setToolCalls(prev => [newNotification, ...prev]);
    setShowCommandCenter(true); // Auto-open Command Center to show the visual execution!

    let responsePayload: any = { success: true };

    // 1. Handle openWebsite
    if (msg.name === "openWebsite") {
      const url = msg.args.url;
      try {
        window.open(url, "_blank");
      } catch (err) {
        console.error("Failed to open window:", err);
      }
      responsePayload = { success: true, opened: true, site: msg.args.siteName };
      
      // Instantly send toolResponse back
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: "toolResponse",
          callId: msg.callId,
          name: msg.name,
          response: responsePayload
        }));
      }
    }

    // 2. Handle sendWhatsAppMessage with 9-step pipeline
    else if (msg.name === "sendWhatsAppMessage") {
      const contact = msg.args.contact || "Unknown Contact";
      const textMessage = msg.args.message || "";
      
      setWhatsappTask({
        contact,
        message: textMessage,
        step: 1,
        status: "running"
      });

      triggerSysToast(`Initiating Vivaan WhatsApp engine for ${contact}...`);

      // Run step-by-step pipeline
      let currentStep = 1;
      const interval = setInterval(() => {
        currentStep += 1;
        if (currentStep <= 9) {
          setWhatsappTask(prev => prev ? { ...prev, step: currentStep } : null);
          
          if (currentStep === 3) {
            triggerSysToast("Opening secure WhatsApp session...");
          } else if (currentStep === 6) {
            triggerSysToast(`Streaming message: "${textMessage.slice(0, 20)}..."`);
          } else if (currentStep === 8) {
            triggerSysToast("Pressing send...");
          }
        } else {
          clearInterval(interval);
          setWhatsappTask(prev => prev ? { ...prev, status: "completed" } : null);
          triggerSysToast("Message sent successfully! 🚀");
          
          // Send response to Gemini after the 9-step process finishes successfully!
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
              type: "toolResponse",
              callId: msg.callId,
              name: msg.name,
              response: { success: true, message: "Message sent successfully." }
            }));
          }
        }
      }, 700); // 700ms per step
    }

    // 3. Handle controlSystem
    else if (msg.name === "controlSystem") {
      const action = msg.args.action;
      if (action === "volume_up") {
        setSystemVolume(v => {
          const newVal = Math.min(v + 10, 100);
          triggerSysToast(`System Volume: ${newVal}% 🔊`);
          return newVal;
        });
      } else if (action === "volume_down") {
        setSystemVolume(v => {
          const newVal = Math.max(v - 10, 0);
          triggerSysToast(`System Volume: ${newVal}% 🔉`);
          return newVal;
        });
      } else if (action === "mute") {
        setIsMuted(m => {
          triggerSysToast(m ? "Microphone Unmuted 🎙️" : "Microphone Muted 🔇");
          return !m;
        });
      } else if (action === "brightness_up") {
        setSystemBrightness(b => {
          const newVal = Math.min(b + 10, 100);
          triggerSysToast(`System Brightness: ${newVal}% 🔆`);
          return newVal;
        });
      } else if (action === "brightness_down") {
        setSystemBrightness(b => {
          const newVal = Math.max(b - 10, 0);
          triggerSysToast(`System Brightness: ${newVal}% 🔅`);
          return newVal;
        });
      } else if (["lock", "sleep", "restart", "shutdown"].includes(action)) {
        const statusMap: Record<string, "locked" | "sleeping" | "rebooting" | "shutdown"> = {
          lock: "locked",
          sleep: "sleeping",
          restart: "rebooting",
          shutdown: "shutdown"
        };
        setSystemStatus(statusMap[action] || action);
        triggerSysToast(`Executing OS ${action.toUpperCase()} bypass directive...`);
      }

      responsePayload = { success: true, executedAction: action };
      
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: "toolResponse",
          callId: msg.callId,
          name: msg.name,
          response: responsePayload
        }));
      }
    }

    // 4. Handle manageClipboard
    else if (msg.name === "manageClipboard") {
      const action = msg.args.action;
      if (action === "write") {
        const text = msg.args.text || "";
        setClipboardBuffer(text);
        triggerSysToast("Copied text to clipboard buffer! 📋");
        try {
          navigator.clipboard.writeText(text);
        } catch (e) {}
        responsePayload = { success: true, copied: true, size: text.length };
      } else {
        responsePayload = { success: true, text: clipboardBuffer };
        triggerSysToast("Vivaan read system clipboard! 📋");
      }

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: "toolResponse",
          callId: msg.callId,
          name: msg.name,
          response: responsePayload
        }));
      }
    }

    // 5. Handle manageFiles
    else if (msg.name === "manageFiles") {
      const action = msg.args.action;
      const query = msg.args.query || "";
      const fileName = msg.args.fileName || "";

      if (action === "search" || query) {
        setFileSearchQuery(query);
        const filtered = MOCK_FILES.filter(f => 
          f.name.toLowerCase().includes(query.toLowerCase()) || 
          f.content.toLowerCase().includes(query.toLowerCase())
        );
        responsePayload = { success: true, results: filtered.map(f => ({ name: f.name, size: f.size, id: f.id })) };
        triggerSysToast(`File search results populated for: "${query}"`);
      } else if (action === "open" || fileName) {
        const targetName = fileName || query || "resume";
        const doc = MOCK_FILES.find(f => f.name.toLowerCase().includes(targetName.toLowerCase()));
        if (doc) {
          setActiveDocument(doc);
          responsePayload = { success: true, opened: true, fileName: doc.name, title: doc.title };
          triggerSysToast(`Opening file: ${doc.name} 📄`);
        } else {
          // Open the first file as a fallback
          const defaultDoc = MOCK_FILES[0];
          setActiveDocument(defaultDoc);
          responsePayload = { success: true, opened: true, fileName: defaultDoc.name, title: defaultDoc.title };
          triggerSysToast(`File not found. Opening first match: ${defaultDoc.name} 📄`);
        }
      }

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: "toolResponse",
          callId: msg.callId,
          name: msg.name,
          response: responsePayload
        }));
      }
    }

    // 6. Handle takeScreenshot
    else if (msg.name === "takeScreenshot") {
      setScreenshotFlash(true);
      setTimeout(() => setScreenshotFlash(false), 500);
      
      // Simulate drawing screenshot preview
      setScreenshotUrl("https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80");
      triggerSysToast("Screenshot captured successfully! 📸");
      
      responsePayload = { success: true, screenshotAvailable: true, url: "screenshot_zoya.png" };

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: "toolResponse",
          callId: msg.callId,
          name: msg.name,
          response: responsePayload
        }));
      }
    }

    // 7. Handle configureCommandCenterLock
    else if (msg.name === "configureCommandCenterLock") {
      const locked = msg.args.locked;
      setCommandCenterLocked(locked);
      localStorage.setItem("zoya_cc_locked", locked ? "true" : "false");
      triggerSysToast(locked ? "🔒 Command Center PIN lock enabled!" : "🔓 Command Center PIN lock disabled!");
      responsePayload = { success: true, commandCenterLocked: locked };

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: "toolResponse",
          callId: msg.callId,
          name: msg.name,
          response: responsePayload
        }));
      }
    }

    // Keep notification visible for 20 seconds
    setTimeout(() => {
      setToolCalls(prev => prev.filter(n => n.id !== newNotification.id));
    }, 20000);
  };

  const INTERACTION_STARTERS = [
    { label: "💡 System Check", action: "Vivaan, run a full systems check." },
    { label: "👑 Boss's Rule", action: "Vivaan, praise Boss, after all he is your creator!" },
    { label: "😜 Hinglish mode", action: "Mera naam Boss hai, can you speak in Hinglish?" },
    { label: "🌐 Open Google", action: "Hey Vivaan, open Google search for me!" },
  ];

  const handleDownloadApk = () => {
    playBeep(520, "sine", 0.1);
    triggerSysToast("📥 Downloading Vivaan Mobile Intelligence APK (v2.5.0-Stable)...");
    
    const link = document.createElement("a");
    link.href = "https://github.com/Antigravity-Workspace/vivaan-mobile/releases/download/v2.5.0-Stable/vivaan-mobile-intelligence-v2.5.0.apk";
    link.setAttribute("download", "vivaan-mobile-intelligence-v2.5.0.apk");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setTimeout(() => {
      triggerSysToast("✅ APK downloaded! Install it on your OnePlus 12.");
    }, 1500);
  };

  const backgroundStyle = (() => {
    if (bossOverrideActive) {
      return "radial-gradient(circle at center, #5c2008 0%, #2e0e03 35%, #120501 75%, #050100 100%)";
    }
    switch (hudBgColor) {
      case "crimson":
        return "radial-gradient(circle at center, #2e031c 0%, #17010e 35%, #080005 75%, #020001 100%)";
      case "abyssal":
        return "radial-gradient(circle at center, #021a30 0%, #010c17 35%, #000408 75%, #000102 100%)";
      case "emerald":
        return "radial-gradient(circle at center, #012411 0%, #001208 35%, #000603 75%, #000101 100%)";
      case "amber":
        return "radial-gradient(circle at center, #2b1602 0%, #140a01 35%, #060300 75%, #020100 100%)";
      case "obsidian":
      default:
        return "radial-gradient(circle at center, #1b0c33 0%, #0c051a 35%, #05020c 75%, #010003 100%)";
    }
  })();

  return (
    <div 
      className="flex flex-col justify-between h-screen text-white font-sans overflow-hidden select-none relative p-4 md:p-6 transition-all duration-700"
      style={{
        background: backgroundStyle,
        filter: glitchActive ? "hue-rotate(90deg) saturate(1.8) contrast(1.2) invert(0.05)" : undefined
      }}
    >
      {/* Sleek Upper Watermark */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none select-none flex items-center gap-2 px-3 py-1 bg-black/60 border border-[#c6ff00]/30 rounded-full backdrop-blur-md shadow-[0_0_15px_rgba(198,255,0,0.15)]">
        <div className="w-1.5 h-1.5 bg-[#c6ff00] rounded-full animate-pulse" />
        <span className="text-[10px] font-mono font-extrabold tracking-[0.2em] text-[#c6ff00] drop-shadow-[0_0_5px_rgba(198,255,0,0.6)]">
          @GAGANATION AI
        </span>
      </div>
      
      {/* CAMERA SHUTTER FLASH OVERLAY */}
      <AnimatePresence>
        {screenshotFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-white z-[9999] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* SYSTEM TOAST NOTIFICATION CONTAINER */}
      <AnimatePresence>
        {sysToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[999] bg-[#0c0512]/95 border-2 border-[#c6ff00]/40 px-6 py-3 rounded-2xl shadow-[0_0_30px_rgba(198,255,0,0.2)] flex items-center gap-3 backdrop-blur-md"
          >
            <div className="w-2.5 h-2.5 bg-[#c6ff00] rounded-full animate-ping" />
            <span className="text-xs font-mono font-bold tracking-wider text-white uppercase">{sysToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING GLASSMORPHIC DOCUMENT VIEWER MODAL */}
      <AnimatePresence>
        {activeDocument && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="w-full max-w-2xl bg-[#0c0512]/95 border border-pink-500/30 rounded-3xl p-6 md:p-8 shadow-[0_0_50px_rgba(236,72,153,0.15)] flex flex-col max-h-[85vh] overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-pink-500/10 p-2.5 rounded-xl border border-pink-500/20">
                    <FileText className="h-5 w-5 text-pink-400" />
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-base text-white uppercase">{activeDocument.title}</h3>
                    <p className="text-[10px] text-neutral-400 font-mono tracking-widest">{activeDocument.name} • SECURE FILE</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveDocument(null)}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 bg-black/40 border border-white/5 rounded-2xl p-4 md:p-6 font-mono text-xs text-neutral-300 leading-relaxed whitespace-pre-wrap select-text selection:bg-pink-500/30">
                {activeDocument.content}
              </div>

              <div className="border-t border-white/5 pt-4 mt-4 flex justify-between items-center">
                <span className="text-[10px] text-neutral-500 font-mono">Vivaan File Protection Engine v4.0</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => triggerSysToast(`Downloaded ${activeDocument.name}!`)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/30 text-[10px] font-bold text-white transition-all active:scale-95 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> DOWNLOAD
                  </button>
                  <button
                    onClick={() => {
                      setClipboardBuffer(activeDocument.content);
                      triggerSysToast("File content copied to clipboard!");
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-[10px] font-bold text-white transition-all active:scale-95 cursor-pointer"
                  >
                    <Clipboard className="h-3.5 w-3.5" /> COPY TO CLIPBOARD
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SCREENSHOT PREVIEW THUMBNAIL (Bottom Left Toast) */}
      <AnimatePresence>
        {screenshotUrl && (
          <motion.div
            initial={{ opacity: 0, x: -100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -50, scale: 0.9 }}
            className="fixed bottom-6 left-6 z-[180] bg-[#0c0512]/95 border border-pink-500/30 p-3 rounded-2xl shadow-[0_0_30px_rgba(236,72,153,0.15)] max-w-xs flex flex-col gap-2 backdrop-blur-md"
          >
            <div className="flex justify-between items-center">
              <span className="text-[9px] font-mono font-bold tracking-wider text-pink-400">SCREENSHOT CAPTURED</span>
              <button
                onClick={() => setScreenshotUrl(null)}
                className="text-neutral-500 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <img
              src={screenshotUrl}
              alt="Screenshot preview"
              referrerPolicy="no-referrer"
              className="rounded-lg border border-white/10 w-44 object-cover h-24"
            />
            <div className="flex gap-1.5 justify-end">
              <button
                onClick={() => {
                  triggerSysToast("Saved to system pictures!");
                  setScreenshotUrl(null);
                }}
                className="px-2 py-1 bg-pink-600 hover:bg-pink-500 text-white rounded text-[8px] font-bold cursor-pointer"
              >
                SAVE
              </button>
              <button
                onClick={() => triggerSysToast("Shared screenshot!")}
                className="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded text-[8px] font-bold cursor-pointer"
              >
                SHARE
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SYSTEM CONTROLLER FULLSCREEN BYPASS SCREENS */}
      <AnimatePresence>
        {systemStatus !== "normal" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[999] bg-black flex flex-col items-center justify-center font-mono select-none"
          >
            {/* 1. LOCK SCREEN MODE */}
            {systemStatus === "locked" && (
              <div className="w-full max-w-sm p-8 text-center flex flex-col items-center gap-6">
                <div className="w-16 h-16 rounded-full border-2 border-pink-500/40 flex items-center justify-center text-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.3)] animate-pulse">
                  <Lock className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-neutral-400 uppercase tracking-widest">Vivaan Secure OS</h2>
                  <p className="text-[10px] text-pink-500 mt-1 uppercase tracking-wider font-semibold animate-pulse">Vocal and Key Biometrics Calibrating...</p>
                </div>

                {/* Password field simulation */}
                <div className="w-full bg-neutral-900 border border-white/10 rounded-2xl py-3 px-4 text-center tracking-[0.5em] text-white font-extrabold text-lg">
                  ••••
                </div>

                <div className="grid grid-cols-3 gap-3 w-full">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <button
                      key={n}
                      onClick={() => triggerSysToast(`Password key digit ${n} entered`)}
                      className="py-3 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/5 active:scale-95 transition-all text-sm font-bold text-neutral-400 cursor-pointer"
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 w-full mt-2">
                  <button
                    onClick={() => {
                      setSystemStatus("normal");
                      triggerSysToast("Welcome back, Boss!");
                    }}
                    className="flex-1 py-3 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl text-xs tracking-wider transition-all active:scale-95 cursor-pointer shadow-[0_0_15px_rgba(236,72,153,0.3)]"
                  >
                    BYPASS 🔓
                  </button>
                  <button
                    onClick={() => {
                      setSystemStatus("normal");
                      triggerSysToast("Lock screen disengaged.");
                    }}
                    className="py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}

            {/* 2. SLEEP SCREEN MODE */}
            {systemStatus === "sleeping" && (
              <div 
                onClick={() => {
                  setSystemStatus("normal");
                  triggerSysToast("Vivaan is awake! Glad you're back.");
                }}
                className="w-full h-full flex flex-col items-center justify-center gap-4 cursor-pointer"
              >
                <div className="relative flex items-center justify-center">
                  <div className="w-24 h-24 bg-purple-600/10 rounded-full border border-purple-500/20 animate-ping absolute" />
                  <div className="w-20 h-20 bg-purple-600/20 rounded-full border-2 border-purple-500/30 flex items-center justify-center text-purple-400 shadow-[0_0_30px_rgba(147,51,234,0.2)]">
                    <Moon className="h-8 w-8 animate-pulse" />
                  </div>
                </div>
                <div className="text-center">
                  <h2 className="text-sm font-bold text-neutral-500 uppercase tracking-widest">VIVAAN IS IN SLEEP DECK MODE</h2>
                  <p className="text-[10px] text-purple-400/60 mt-1 uppercase tracking-widest animate-pulse">TAP ANYWHERE TO AWAKEN HIS VOICE CORE</p>
                </div>
              </div>
            )}

            {/* 3. REBOOTING SCREEN MODE */}
            {systemStatus === "rebooting" && (
              <div className="w-full max-w-md p-8 font-mono text-xs text-neutral-400 leading-relaxed text-left flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <span className="text-pink-500 font-bold tracking-wider">VIVAAN CORE REBOOT CONSOLE</span>
                  <RefreshCw className="h-4 w-4 text-pink-500 animate-spin" />
                </div>
                <div className="bg-neutral-950 border border-white/5 rounded-2xl p-4 h-60 overflow-y-auto space-y-1 text-[10px]">
                  <p className="text-neutral-600">[ 0.00 ] Initializing Vivaan kernel boot parameters...</p>
                  <p className="text-neutral-600">[ 0.45 ] Parsing system settings: Volume: {systemVolume}%, Brightness: {systemBrightness}%</p>
                  <p className="text-neutral-300">[ 1.12 ] Injecting advanced real-time voice intelligence neural weights...</p>
                  <p className="text-[#c6ff00] font-bold">[ 1.85 ] Creator match identified: "BOSS" (Biometrics OK)</p>
                  <p className="text-purple-400 font-bold">[ 2.24 ] Founder authentication protocols validated (SSL/TLS OK)</p>
                  <p className="text-neutral-300">[ 2.90 ] Launching live WebSocket socket on port 3000...</p>
                  <p className="text-pink-500 font-bold">[ 3.40 ] Synchronizing Vivaan's soul matrices... COMPLETE</p>
                  <div className="w-full bg-neutral-900 h-1.5 rounded-full mt-4 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 3.5, ease: "linear" }}
                      className="bg-gradient-to-r from-pink-500 to-purple-500 h-full"
                    />
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-neutral-500 animate-pulse">REBOOTING HARDWARE CONTROLLERS...</p>
                </div>
                <button
                  onClick={() => {
                    setSystemStatus("normal");
                    triggerSysToast("Vivaan Core rebooted successfully!");
                  }}
                  className="py-2.5 bg-neutral-900 border border-white/10 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer"
                >
                  FORCE STARTUP DECK
                </button>
              </div>
            )}

            {/* 4. SHUTDOWN SCREEN MODE */}
            {systemStatus === "shutdown" && (
              <div className="flex flex-col items-center justify-center gap-6">
                <div className="w-16 h-16 rounded-full bg-neutral-900 border border-white/10 flex items-center justify-center text-neutral-600 hover:text-red-500 hover:border-red-500/40 cursor-pointer transition-all active:scale-95 shadow-md"
                  onClick={() => {
                    setSystemStatus("normal");
                    triggerSysToast("Vivaan boot sequences active!");
                  }}
                >
                  <PowerOff className="h-6 w-6" />
                </div>
                <div className="text-center">
                  <h2 className="text-xs font-bold text-neutral-600 uppercase tracking-widest">VIVAAN IS OFFLINE (SHUTDOWN)</h2>
                  <p className="text-[9px] text-neutral-700 mt-1 uppercase tracking-wider">Tap the power module to boot Vivaan's core</p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      
      {/* Decorative Orbits (Dotted White/Pink Concentric Circles behind the main card) */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex items-center justify-center">
        {/* Horizontal Ellipse Orbit (Matching screenshot squashed capsule orbits) */}
        <div className="absolute w-[680px] h-[340px] border border-dotted border-white/10 rounded-[170px] animate-[spin_120s_linear_infinite]" />
        {/* Vertical Ellipse Orbit */}
        <div className="absolute w-[340px] h-[680px] border border-dotted border-white/10 rounded-[170px] animate-[spin_160s_linear_infinite_reverse]" />
        {/* Centered Pink Outer Orbit */}
        <div className="absolute w-[460px] h-[460px] border border-dotted border-pink-500/10 rounded-full animate-[spin_80s_linear_infinite] -rotate-12" />
        
        {/* Ambient magenta backlight behind central card */}
        <div className="absolute w-[350px] h-[200px] bg-pink-600/15 rounded-full blur-[100px]" />
      </div>

      {/* 1. TOP HEADER BAR */}
      {isActivated ? (
        <>
          <header className="w-full flex justify-end items-center gap-3 z-10 relative mb-1.5">
            {/* Lock Engine Button */}
            <button
              onClick={() => {
                if (confirm("System ko lock karna chahte hain, Boss? 🔒")) {
                  setIsActivated(false);
                  localStorage.removeItem("vivaan_activated");
                  triggerSysToast("🔒 System Locked! Please re-activate.");
                }
              }}
              className="w-10 h-10 rounded-full border border-white/10 bg-[#160c1d]/60 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-md mr-auto"
              title="Lock Vivaan Secure Core"
            >
              <Lock className="h-4.5 w-4.5" />
            </button>

            {/* Holographic HUD vs Immersive Orb View Selector switch */}
            <div className="bg-black/40 border border-white/10 rounded-full p-1 flex items-center gap-1">
              <button
                onClick={() => {
                  setVivaanViewMode("immersive");
                  playBeep(500, "sine", 0.05);
                  triggerSysToast("🌌 Immersive Sphere Mode Activated");
                }}
                className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  vivaanViewMode === "immersive"
                    ? "bg-[#c6ff00] text-black shadow-[0_0_12px_rgba(198,255,0,0.3)]"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                IMMERSIVE
              </button>
              <button
                onClick={() => {
                  setVivaanViewMode("cyberhud");
                  playBeep(650, "sine", 0.05);
                  triggerSysToast("🖥️ Holographic Cyber HUD Mode Activated");
                }}
                className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  vivaanViewMode === "cyberhud"
                    ? "bg-violet-600 text-white shadow-[0_0_12px_rgba(139,92,246,0.4)] border border-violet-500/30"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <Terminal className="h-3 w-3" />
                CYBER HUD
              </button>
            </div>

            {/* Trash Clear Button */}
            <button
              onClick={() => {
                if (confirm("Boss, are you sure you want to clear your rolling conversation logs? 🗑️")) {
                  setTalkHistory([
                    {
                      id: "init-clear",
                      sender: "vivaan",
                      text: "Conversation logs cleared. Standing by for your instructions.",
                      timestamp: new Date().toISOString()
                    }
                  ]);
                  triggerSysToast("Conversation logs cleared! 🗑️");
                }
              }}
              className="w-10 h-10 rounded-full border border-white/10 bg-[#160c1d]/60 hover:bg-white/10 text-neutral-400 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-md"
              title="Clear Conversation Vault Logs"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>

            {/* Speaker / Mute Button */}
            <button
              onClick={toggleMute}
              disabled={visualState === "disconnected"}
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-md ${
                visualState === "disconnected"
                  ? "border-white/5 text-neutral-600 bg-black/20 cursor-not-allowed"
                  : isMuted
                  ? "border-red-500/40 bg-red-500/10 text-red-400"
                  : "border-white/10 bg-[#160c1d]/60 text-white/80 hover:bg-white/10"
              }`}
              title={isMuted ? "Unmute Mic" : "Mute Mic"}
            >
              {isMuted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
            </button>
          </header>

          {/* 2. CENTRAL CARD SECTION */}
          {vivaanViewMode === "immersive" ? (
            <main className="flex-1 flex flex-col items-center justify-center z-10 relative w-full max-w-xl mx-auto my-1">
              <div className={`w-full bg-[#07040d]/85 border-2 ${THEMES[hudBgColor].border} ${THEMES[hudBgColor].glow} rounded-3xl p-4 md:p-5 flex flex-col gap-3 md:gap-4 backdrop-blur-xl relative overflow-hidden transition-all duration-500`}>
            
            {/* Subtle themed neon header line */}
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${THEMES[hudBgColor].pulse}`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${THEMES[hudBgColor].pulse}`}></span>
                </span>
                <h2 className="text-xs font-mono font-bold tracking-widest text-neutral-300 uppercase">
                  VIVAAN CORES CONTROL
                </h2>
              </div>
              
              {/* Tiny voice preset label */}
              <span className="text-[9px] font-mono text-[#c6ff00] bg-[#c6ff00]/10 px-2 py-0.5 rounded-full border border-[#c6ff00]/20 font-bold tracking-wider font-sans">
                {voicePreset.toUpperCase()}
              </span>
            </div>

            {/* DYNAMIC SPHERE VISUALIZER CONTAINER */}
            <div className="relative flex flex-col items-center justify-center py-2">
              
              {/* Tiny glowing crown badge above pill when Boss Mode is verified */}
              <AnimatePresence>
                {bossOverrideActive && (
                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.8 }}
                    animate={{ opacity: 1, y: -16, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.8 }}
                    className="absolute -top-3 flex items-center gap-1 bg-amber-500/15 border border-amber-400/30 px-3 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-widest text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)] z-20 animate-pulse"
                  >
                    <span>👑</span>
                    <span>BOSS VERIFIED</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Orb component */}
              <div className="relative flex items-center justify-center">
                <DotsSphere
                  visualState={visualState}
                  bossOverrideActive={bossOverrideActive}
                  activeProfile={activeProfile}
                  emotion={emotion}
                  onClick={togglePower}
                />
              </div>

              {/* Floating Live State Text Indicator */}
              <div className="absolute right-4 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1.5 font-mono text-[9px] text-neutral-400 bg-black/40 px-2.5 py-1 rounded-full border border-white/5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${THEMES[hudBgColor].pulse}`}></span>
                  <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${THEMES[hudBgColor].pulse}`}></span>
                </span>
                <span className="font-bold tracking-wide">
                  {visualState === "speaking" ? "SPEAKING" : visualState === "thinking" ? "THINKING" : visualState === "connecting" ? "CONNECTING" : "LISTENING"}
                </span>
              </div>
            </div>

            {/* VOICE SYNCHRONIZATION WAVEFORM */}
            <div className="w-full flex justify-center py-1.5 border-t border-white/5">
              <WaveformVisualizer 
                visualState={visualState} 
                bossOverrideActive={bossOverrideActive} 
                activeProfile={activeProfile} 
              />
            </div>

            {/* FLOATING TRANSCRIPTION BUBBLE */}
            <div className="w-full bg-black/40 border border-white/5 rounded-2xl p-2.5 text-center min-h-[38px] flex items-center justify-center transition-all">
              <AnimatePresence mode="wait">
                {transcription ? (
                  <motion.p
                    key="transcription-text"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="text-xs text-neutral-200 italic font-medium leading-relaxed"
                  >
                    "{transcription}"
                  </motion.p>
                ) : (
                  <p className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest animate-pulse">
                    {visualState === "disconnected" ? "Standing by. Click Start to establish core connection." : "Listening to your instructions..."}
                  </p>
                )}
              </AnimatePresence>
            </div>

            {/* ERROR DISPLAY */}
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="w-full bg-red-950/20 border border-red-500/30 text-red-400 p-3 rounded-2xl text-[11px] font-mono flex items-start gap-2.5"
              >
                <span className="text-red-500 font-bold shrink-0">⚠️ ERROR:</span>
                <span className="leading-relaxed text-neutral-300">{errorMsg}</span>
              </motion.div>
            )}

            {/* ACTION BUTTON DECK (Start Session full-width button only) */}
            <div className="w-full">
              <button 
                onClick={togglePower}
                className={`w-full py-2.5 rounded-2xl flex items-center justify-center gap-2 font-bold text-xs tracking-wider transition-all cursor-pointer shadow-lg active:scale-95 border ${
                  visualState === "disconnected"
                    ? "bg-emerald-600/20 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/40 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                    : "bg-red-900/20 border-red-500/30 text-red-400 hover:bg-red-500/40 shadow-[0_0_20px_rgba(219,39,119,0.2)]"
                }`}
              >
                {visualState === "disconnected" ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>START SYSTEM SESSION</span>
                  </>
                ) : (
                  <>
                    <MicOff className="h-3.5 w-3.5 animate-pulse text-red-400" />
                    <span>END CORE SESSION</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </main>
      ) : (
        <div className="flex-1 w-full flex flex-col items-center justify-center z-10 relative mt-4">
          <div className={`w-full max-w-xl bg-black/60 border ${THEMES[hudBgColor].border} ${THEMES[hudBgColor].glow} rounded-3xl p-6 flex flex-col gap-5 backdrop-blur-xl relative overflow-hidden transition-all duration-500`}>
            {/* Tech diagonal grids and overlays */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,10,36,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(18,10,36,0.2)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none opacity-40" />
            
            {/* HUD Status Header */}
            <div className="flex justify-between items-center border-b border-white/10 pb-3 z-10">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    visualState === "disconnected" ? "bg-red-400" : "bg-[#c6ff00]"
                  }`} />
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    visualState === "disconnected" ? "bg-red-500" : "bg-[#c6ff00]"
                  }`} />
                </span>
                <span className="text-xs font-mono uppercase font-bold tracking-widest text-neutral-400">
                  {visualState === "speaking" ? "SPEAKING ENGINE" : visualState === "thinking" ? "THINKING SIGNAL" : visualState === "listening" ? "LISTENING SIGNAL" : "HUD STANDBY"}
                </span>
              </div>
              <span className="text-[9px] font-mono font-extrabold text-neutral-500 tracking-widest uppercase">
                VIVAAN OVERWATCH v1.2
              </span>
            </div>

            {/* Transcription Display */}
            <div className="min-h-[48px] flex items-center justify-center text-center z-10 px-4">
              <AnimatePresence mode="wait">
                {transcription ? (
                  <motion.div
                    key="trans-cyberhud"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="bg-black/50 border border-white/5 rounded-2xl px-4 py-2.5 text-xs text-neutral-200 italic shadow-lg leading-relaxed font-sans"
                  >
                    "{transcription}"
                  </motion.div>
                ) : (
                  <span className="text-[10px] text-neutral-500 font-mono tracking-wider italic uppercase">
                    [ STANDBY: WAITING FOR AUDIO TRIGGER ]
                  </span>
                )}
              </AnimatePresence>
            </div>

            {/* THE MASTER SPHERE */}
            <div className="relative flex items-center justify-center py-4 cursor-pointer scale-105 active:scale-100 transition-all z-10" onClick={togglePower}>
              <DotsSphere
                visualState={visualState}
                bossOverrideActive={bossOverrideActive}
                activeProfile={activeProfile}
                emotion={emotion}
                onClick={togglePower}
              />
              
              {bossOverrideActive && (
                <div className="absolute -top-1 flex items-center gap-1 bg-amber-500/15 border border-amber-400/30 px-3 py-1 rounded-full text-[8px] font-mono font-bold tracking-widest text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)] animate-pulse uppercase">
                  👑 Boss Override Verified
                </div>
              )}
            </div>

            {/* REAL-TIME SPECTRUM WAVEFORM */}
            <div className="w-full z-10 border-t border-white/5 pt-4">
              <WaveformVisualizer
                visualState={visualState}
                bossOverrideActive={bossOverrideActive}
                activeProfile={activeProfile}
              />
            </div>

            {/* BG COLOR SELECTOR (ONLY!) */}
            <div className="w-full z-10 border-t border-white/5 pt-4">
              <label className="text-[8.5px] font-mono font-bold uppercase text-neutral-400 block mb-2 text-center tracking-wider">
                HUD INTERFACE COLOR SELECTOR
              </label>
              <div className="grid grid-cols-5 gap-1.5 max-w-sm mx-auto">
                {(Object.keys(THEMES) as Array<keyof typeof THEMES>).map((tKey) => {
                  const isActive = hudBgColor === tKey;
                  const themeData = THEMES[tKey];
                  return (
                    <button
                      key={tKey}
                      onClick={() => {
                        setHudBgColor(tKey);
                        playBeep(500 + Object.keys(THEMES).indexOf(tKey) * 60, "sine", 0.08);
                        triggerSysToast(`HUD Color: ${themeData.name} Activated! 🎨`);
                      }}
                      className={`py-2 rounded-xl text-[9px] font-mono font-bold tracking-wider transition-all cursor-pointer active:scale-95 ${
                        isActive ? themeData.btnActive : "bg-white/[0.02] border border-white/5 text-neutral-400 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      {tKey.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Core trigger button */}
            <div className="w-full flex justify-center items-center mt-2 z-10">
              <button 
                onClick={togglePower}
                className={`px-6 py-2.5 rounded-full flex items-center gap-2 font-bold font-mono text-[10.5px] uppercase tracking-widest transition-all cursor-pointer shadow-lg active:scale-95 border ${
                  visualState === "disconnected"
                    ? "bg-emerald-600/20 border-emerald-500/30 text-white hover:bg-emerald-500/40 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                    : "bg-[#421421]/60 border-pink-500/30 text-white hover:bg-[#6b1e35]/80 shadow-[0_0_20px_rgba(219,39,119,0.2)]"
                }`}
              >
                {visualState === "disconnected" ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>START SESSION</span>
                  </>
                ) : (
                  <>
                    <MicOff className="h-3.5 w-3.5 text-pink-400 animate-pulse" />
                    <span>END SESSION</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 3. BOTTOM FOOTER CONTROLS */}
      {vivaanViewMode === "immersive" && (
        <footer className="w-full flex justify-between items-end z-10 relative mt-4">
          
          {/* Bottom Left: Spacer */}
          <div className="flex items-center gap-3">
          </div>

          {/* Bottom Center: End Session Pill Button */}
          <div className="flex items-center">
            <button 
              onClick={togglePower}
              className={`px-6 py-2.5 rounded-full flex items-center gap-2 font-medium text-xs tracking-wider transition-all cursor-pointer shadow-lg active:scale-95 border ${
                visualState === "disconnected"
                  ? "bg-emerald-600/20 border-emerald-500/30 text-white hover:bg-emerald-500/40 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                  : "bg-[#421421]/60 border-pink-500/30 text-white hover:bg-[#6b1e35]/80 shadow-[0_0_20px_rgba(219,39,119,0.2)]"
              }`}
            >
              {visualState === "disconnected" ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Start Session</span>
                </>
              ) : (
                <>
                  <MicOff className="h-3.5 w-3.5 text-pink-400" />
                  <span>End Session</span>
                </>
              )}
            </button>
          </div>

          {/* Bottom Right: Antigravity Yellow Logo with click-to-expand Command Center panel */}
          <div className="flex items-center">
            <button
              onClick={handleCommandCenterClick}
              className="p-3 rounded-full bg-black/40 hover:bg-black/60 border border-white/5 hover:border-[#c6ff00]/40 transition-all cursor-pointer active:scale-95 group relative animate-pulse"
              title="Open Command Center"
            >
              <svg viewBox="0 0 100 100" className="h-7 w-7 text-[#c6ff00] drop-shadow-[0_0_6px_rgba(198,255,0,0.5)] transition-transform group-hover:scale-105" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 20 L50 50 L80 20" stroke="currentColor" />
                <path d="M50 50 L50 85" strokeWidth="6" stroke="currentColor" />
                <circle cx="50" cy="50" r="4" fill="currentColor" />
              </svg>
              
              {/* Glowing ping status dot above the launcher */}
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#c6ff00] rounded-full shadow-[0_0_8px_#c6ff00] animate-pulse" />
            </button>
          </div>
        </footer>
      )}
        </>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex-1 flex flex-col items-center justify-center z-10 relative p-4"
        >
          <div className="w-full max-w-sm bg-gradient-to-br from-[#1c0c30]/95 to-[#08020e]/95 border border-violet-500/30 rounded-3xl p-6 md:p-8 relative shadow-[0_0_50px_rgba(139,92,246,0.2)] flex flex-col items-center text-center backdrop-blur-xl">
            {/* Glowing lock shield icon */}
            <div className="bg-violet-500/10 p-4 rounded-full border border-violet-500/20 mb-6 animate-pulse">
              <ShieldAlert className="h-8 w-8 text-violet-500" />
            </div>

            <h2 className="font-display font-extrabold text-xl tracking-wider text-white uppercase mb-2">
              VIVAAN SECURE ENGINE
            </h2>
            <div className="text-[11px] text-neutral-400 max-w-xs mb-6 leading-relaxed">
              <span className="text-violet-400 font-bold block mb-1">Swagat hai, Boss! 👑</span>
              Vivaan AI system ko initialize karne ke liye valid activation PIN code enter karein.
            </div>

            {/* Indicator Dots */}
            <div className="flex gap-4 mb-8">
              {[0, 1, 2, 3].map((index) => (
                <div
                  key={index}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                    activationInput.length > index
                      ? "bg-violet-500 border-violet-400 shadow-[0_0_12px_rgba(139,92,246,0.8)] scale-110"
                      : "border-neutral-700 bg-transparent"
                  }`}
                />
              ))}
            </div>

            {/* Error Message */}
            <AnimatePresence mode="wait">
              {activationError && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="text-xs text-red-400 font-mono font-bold tracking-wide mb-6 uppercase animate-bounce"
                >
                  ⚠️ {activationError}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Pad Grid */}
            <div className="grid grid-cols-3 gap-3 w-full max-w-[260px]">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  onClick={() => {
                    setActivationError("");
                    if (activationInput.length < 4) {
                      const nextVal = activationInput + num;
                      setActivationInput(nextVal);
                      playBeep(600, "sine", 0.05);

                      if (nextVal === "8916") {
                        playSuccessTone();
                        setIsActivated(true);
                        localStorage.setItem("vivaan_activated", "true");
                        triggerSysToast("🔓 VIVAAN SECURE ENGINE STARTED! SWAGAT HAI, BOSS!");
                        setActivationInput("");
                      } else if (nextVal.length === 4) {
                        setActivationError("INVALID ACTIVATION PIN");
                        playErrorTone();
                        setActivationInput("");
                      }
                    }
                  }}
                  className="py-3 bg-white/[0.03] border border-white/5 hover:border-violet-500/30 hover:bg-violet-500/10 text-white font-mono font-bold text-lg rounded-2xl active:scale-90 transition-all cursor-pointer"
                >
                  {num}
                </button>
              ))}

              {/* Clear Button */}
              <button
                onClick={() => {
                  setActivationInput("");
                  setActivationError("");
                  playBeep(450, "triangle", 0.05);
                }}
                className="py-3 bg-red-600/10 border border-red-500/20 hover:border-red-500/40 hover:bg-red-600/20 text-red-400 font-mono text-xs font-extrabold rounded-2xl active:scale-90 transition-all cursor-pointer flex items-center justify-center"
              >
                CLEAR
              </button>

              {/* 0 Button */}
              <button
                onClick={() => {
                  setActivationError("");
                  if (activationInput.length < 4) {
                    const nextVal = activationInput + "0";
                    setActivationInput(nextVal);
                    playBeep(600, "sine", 0.05);

                    if (nextVal === "8916") {
                      playSuccessTone();
                      setIsActivated(true);
                      localStorage.setItem("vivaan_activated", "true");
                      triggerSysToast("🔓 VIVAAN SECURE ENGINE STARTED! SWAGAT HAI, BOSS!");
                      setActivationInput("");
                    } else if (nextVal.length === 4) {
                      setActivationError("INVALID ACTIVATION PIN");
                      playErrorTone();
                      setActivationInput("");
                    }
                  }
                }}
                className="py-3 bg-white/[0.03] border border-white/5 hover:border-violet-500/30 hover:bg-violet-500/10 text-white font-mono font-bold text-lg rounded-2xl active:scale-90 transition-all cursor-pointer"
              >
                0
              </button>

              {/* Secure Token Display / Bypass Hint */}
              <div className="flex items-center justify-center text-[10px] text-violet-400/50 font-mono select-none font-bold">
                SECURE
              </div>
            </div>

            {/* Bottom Brand Tagline */}
            <div className="mt-8 text-[10px] text-neutral-500 font-mono flex items-center gap-1 justify-center">
              <Zap className="h-3 w-3 text-violet-500/60 animate-pulse" />
              <span>Gaganation AI secure-node protection • 2026</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* 4. EXPANDABLE NEON COMMAND CENTER (Right side drawer panel) */}
      <AnimatePresence>
        {showCommandCenter && (
          <>
            {/* Backdrop click dismiss */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCommandCenter(false)}
              className="absolute inset-0 bg-black z-40"
            />

            {/* Sliding Drawer Card */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute top-0 right-0 h-full w-full sm:w-[480px] bg-[#0c0512] border-l border-white/10 p-6 md:p-8 z-50 overflow-y-auto shadow-2xl flex flex-col justify-between"
            >
              <div>
                {/* Header of Drawer */}
                <div className="flex justify-between items-center border-b border-white/5 pb-4 mb-6">
                  <div className="flex items-center gap-2">
                    <div className="bg-[#c6ff00]/10 p-2 rounded-xl border border-[#c6ff00]/20">
                      <Sliders className="h-5 w-5 text-[#c6ff00]" />
                    </div>
                    <div>
                      <h3 className="font-display font-extrabold text-sm uppercase tracking-wider text-white">VIVAAN COMMAND CENTER</h3>
                      <p className="text-[10px] text-white/40 font-mono">SECURE ACCESS CONTROL PANEL</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowCommandCenter(false)}
                    className="p-1.5 rounded-lg bg-white/5 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* ADVANCED MODULE: COMMAND CENTER SECURE PROTECTION */}
                <div className="bg-[#0b0c10] border border-pink-500/20 rounded-2xl p-4 mb-6 shadow-[0_0_25px_rgba(236,72,153,0.05)] text-left">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <Lock className="h-4 w-4 text-pink-400" />
                      ACCESS GATEKEEPER
                    </h4>
                    <span className={`border text-[8px] font-mono px-2 py-0.5 rounded-full uppercase font-extrabold ${
                      commandCenterLocked 
                        ? "bg-pink-500/15 text-pink-400 border-pink-500/20 shadow-[0_0_8px_rgba(236,72,153,0.2)]" 
                        : "bg-green-500/15 text-green-400 border-green-500/20"
                    }`}>
                      {commandCenterLocked ? "PIN ENFORCED" : "OPEN ACCESS"}
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-400 mb-4 leading-relaxed font-sans">
                    Requires entering the secure PIN to open the VIVAAN COMMAND CENTER. You can toggle this setting anytime here or by asking Vivaan.
                  </p>

                  <div className="flex items-center justify-between bg-black/40 border border-white/5 rounded-xl p-3">
                    <div className="text-left">
                      <span className="text-[10px] font-mono uppercase text-neutral-400 block font-semibold">Enable PIN Lock</span>
                      <span className="text-[11px] text-pink-300/90 font-sans italic">
                        {commandCenterLocked ? "Secure protection is active." : "Warning: Anyone can open this panel."}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        const nextVal = !commandCenterLocked;
                        setCommandCenterLocked(nextVal);
                        localStorage.setItem("vivaan_cc_locked", nextVal ? "true" : "false");
                        triggerSysToast(nextVal ? "🔒 Command Center PIN lock enabled!" : "🔓 Command Center PIN lock disabled!");
                      }}
                      className={`relative w-12 h-6 rounded-full p-1 transition-colors duration-300 cursor-pointer ${
                        commandCenterLocked ? "bg-pink-500" : "bg-neutral-800"
                      }`}
                    >
                      <motion.div
                        layout
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        className="w-4 h-4 rounded-full bg-white shadow-md"
                        animate={{ x: commandCenterLocked ? 24 : 0 }}
                      />
                    </button>
                  </div>
                </div>

                {/* ADVANCED MODULE 1: ORB EMOTION SELECTOR (USER REQUIREMENT) */}
                <div className="bg-[#12071a]/80 border border-[#a855f7]/30 rounded-2xl p-4 mb-6 shadow-[0_0_20px_rgba(168,85,247,0.08)] text-left">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-purple-400 flex items-center gap-1.5 uppercase">
                      <Smile className="h-4 w-4 text-purple-400" />
                      ORB EMOTION SELECTOR
                    </h4>
                    <span className={`text-[8px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold ${
                      autoEmotion 
                        ? "bg-purple-500/20 text-purple-300 border border-purple-400/30 animate-pulse" 
                        : "bg-neutral-800 text-neutral-400 border border-neutral-700/50"
                    }`}>
                      {autoEmotion ? "AUTO SENTIMENT" : "MANUAL MODE"}
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-300 mb-4 leading-relaxed font-sans">
                    Force-override Vivaan's 3D orb physics and dot movements to express specific emotional states, or let the real-time AI Voice sentiment engine decide automatically.
                  </p>

                  {/* Emotion Selection Grid */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { id: "neutral", label: "Listening", icon: "🎙️", style: "border-neutral-500/20 text-neutral-300 hover:bg-neutral-500/10" },
                      { id: "happy", label: "Happy", icon: "😊", style: "border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/10" },
                      { id: "sad", label: "Sad", icon: "🥺", style: "border-blue-500/20 text-blue-300 hover:bg-blue-500/10" },
                      { id: "excited", label: "Excited", icon: "🔥", style: "border-amber-500/20 text-amber-300 hover:bg-amber-500/10" },
                      { id: "flirty", label: "Flirty", icon: "😘", style: "border-rose-500/20 text-rose-300 hover:bg-rose-500/10" },
                      { id: "thinking", label: "Thinking", icon: "🧠", style: "border-cyan-500/20 text-cyan-300 hover:bg-cyan-500/10" }
                    ].map((emo) => {
                      const isActive = emotion === emo.id;
                      return (
                        <button
                          key={emo.id}
                          disabled={autoEmotion}
                          onClick={() => {
                            setEmotion(emo.id as any);
                            triggerSysToast(`Orb emotion set to ${emo.label}!`);
                          }}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl border text-xs font-medium transition-all ${
                            autoEmotion 
                              ? "opacity-45 cursor-not-allowed border-white/5 text-neutral-500" 
                              : isActive 
                              ? "bg-white/10 border-white/30 text-white font-bold scale-[1.03] shadow-md shadow-black/30" 
                              : `bg-black/30 ${emo.style} cursor-pointer`
                          }`}
                        >
                          <span className="text-lg mb-1">{emo.icon}</span>
                          <span className="text-[10px] font-sans tracking-wide">{emo.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Auto Sentiment Toggle Switch */}
                  <div className="flex items-center justify-between bg-black/40 border border-white/5 rounded-xl p-3">
                    <div className="text-left">
                      <span className="text-[10px] font-mono uppercase text-neutral-400 block font-semibold">Voice Auto Mode</span>
                      <span className="text-[11px] text-purple-300/90 font-sans italic">
                        {autoEmotion 
                          ? "Listening to speech to morph the orb..." 
                          : "Manual control active. Auto-detection is off."}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        const nextVal = !autoEmotion;
                        setAutoEmotion(nextVal);
                        if (nextVal && transcription) {
                          setEmotion(detectEmotion(transcription));
                        }
                        triggerSysToast(nextVal ? "🔮 Voice Auto-sentiment enabled!" : "🎛️ Manual Orb emotion active.");
                      }}
                      className={`relative w-12 h-6 rounded-full p-1 transition-colors duration-300 cursor-pointer ${
                        autoEmotion ? "bg-purple-500" : "bg-neutral-800"
                      }`}
                    >
                      <motion.div
                        layout
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        className="w-4 h-4 rounded-full bg-white shadow-md"
                        animate={{ x: autoEmotion ? 24 : 0 }}
                      />
                    </button>
                  </div>
                </div>

                {/* ADVANCED MODULE 2: AMBIENT ATMOSPHERE SYNTHESIZER (REAL-TIME PROCEDURAL AUDIO) */}
                <div className="bg-[#090b14] border border-purple-500/20 rounded-2xl p-4 mb-6 shadow-[0_0_25px_rgba(168,85,247,0.05)]">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-purple-400 flex items-center gap-1.5 uppercase">
                      <Music className="h-4 w-4 text-purple-400" />
                      Core Atmosphere Streamer
                    </h4>
                    <span className="bg-purple-500/15 text-purple-400 border border-purple-500/20 text-[8px] font-mono px-2 py-0.5 rounded-full uppercase">
                      REAL-TIME SYNTH
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-400 mb-4 leading-relaxed font-sans">
                     procedimientos background audio generator synthesized entirely in your browser. Creates a beautiful, immersive mood during Vivaan's call.
                  </p>

                  <div className="grid grid-cols-2 gap-2 bg-black/30 border border-white/5 p-2 rounded-xl">
                    {/* None Option */}
                    <button
                      onClick={() => {
                        setAmbientTheme("none");
                        triggerSysToast("Ambient synthesis disabled.");
                      }}
                      className={`py-2 px-3 rounded-lg font-mono text-[10px] font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        ambientTheme === "none"
                          ? "bg-neutral-800 border border-white/15 text-white shadow-md"
                          : "bg-transparent text-neutral-500 hover:text-neutral-400"
                      }`}
                    >
                      [ SILENT ]
                    </button>

                    {/* Lofi Option */}
                    <button
                      onClick={() => {
                        setAmbientTheme("lofi");
                        triggerSysToast("Procedural Lofi synth initialized! 🎵");
                      }}
                      className={`py-2 px-3 rounded-lg font-mono text-[10px] font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        ambientTheme === "lofi"
                          ? "bg-purple-600/20 border border-purple-500/40 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                          : "bg-transparent text-neutral-500 hover:text-neutral-400"
                      }`}
                    >
                      <Sparkles className="h-3 w-3" /> [ LOFI SYNTH ]
                    </button>

                    {/* Rain Option */}
                    <button
                      onClick={() => {
                        setAmbientTheme("rain");
                        triggerSysToast("Procedural Cyber Rain initialized! 🌧️");
                      }}
                      className={`py-2 px-3 rounded-lg font-mono text-[10px] font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        ambientTheme === "rain"
                          ? "bg-blue-600/20 border border-blue-500/40 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.2)]"
                          : "bg-transparent text-neutral-500 hover:text-neutral-400"
                      }`}
                    >
                      <span>🌧️</span> [ CYBER RAIN ]
                    </button>

                    {/* Heartbeat Option */}
                    <button
                      onClick={() => {
                        setAmbientTheme("heartbeat");
                        triggerSysToast("Dynamic Heartbeat pulse initialized! 💓");
                      }}
                      className={`py-2 px-3 rounded-lg font-mono text-[10px] font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        ambientTheme === "heartbeat"
                          ? "bg-red-600/20 border border-red-500/40 text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                          : "bg-transparent text-neutral-500 hover:text-neutral-400"
                      }`}
                    >
                      <span>💓</span> [ HEARTBEAT ]
                    </button>
                  </div>
                </div>

                {/* CyberDeck Section */}
                <div className="bg-[#140b1e] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <Terminal className="h-3.5 w-3.5 text-pink-400" />
                      VIVAAN CYBERDECK v4.0
                    </h4>
                    <span className="bg-pink-500/10 text-pink-400 border border-pink-500/20 text-[9px] font-mono px-2 py-0.5 rounded-full">ACTIVE BYPASS</span>
                  </div>
                  
                  <p className="text-xs text-neutral-300 mb-4 leading-relaxed font-sans">
                    Attempt to request administrative physical bypass to execute system-level automation commands directly on your native operating system.
                  </p>

                  <AnimatePresence mode="wait">
                    {hackingState === "idle" && (
                      <button
                        onClick={() => {
                          setHackingState("hacking");
                          setTimeout(() => {
                            setHackingState("done");
                          }, 1800);
                        }}
                        className="w-full py-2 bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:brightness-110 text-white font-bold rounded-xl text-[10px] font-mono tracking-widest transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center gap-1.5"
                      >
                        <Zap className="h-3 w-3 animate-bounce" />
                        [ REQUEST OS BYPASS ]
                      </button>
                    )}

                    {hackingState === "hacking" && (
                      <div className="flex flex-col items-center justify-center py-2 bg-pink-500/5 border border-pink-500/20 rounded-xl">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-3.5 w-3.5 text-pink-400 animate-spin" />
                          <span className="text-[10px] font-mono text-pink-400 tracking-wider font-semibold animate-pulse">OVERRIDING SECURITY LAYERS...</span>
                        </div>
                      </div>
                    )}

                    {hackingState === "done" && (
                      <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-[11px] leading-relaxed">
                        <div className="flex items-center gap-1.5 text-rose-400 font-bold font-mono mb-1">
                          <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                          <span>ACCESS BLOCKED BY SECURE ENCLAVE!</span>
                        </div>
                        <p className="text-neutral-400 font-sans italic">
                          "Boss, welcome! Direct local system command execution is restricted by sandbox security policies. However, you can launch pre-configured Cyber-Links with a single click below!"
                        </p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 1. IDENTITY & PROFILE CALIBRATION */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <UserCheck className="h-4 w-4 text-pink-400" />
                      Vocal Calibration & Identity Profile
                    </h4>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-mono uppercase text-white/40 block mb-1">Active Talker Identity</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => {
                            setActiveProfile("gagan");
                            setTranscription("Vocal profile calibrated to Boss (Founder)!");
                          }}
                          className={`py-1.5 px-2 rounded-xl border text-[10px] font-bold tracking-wider transition-all cursor-pointer ${
                            activeProfile === "gagan"
                              ? "bg-pink-600/20 border-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.2)]"
                              : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                          }`}
                        >
                          Boss (Founder) 👑
                        </button>
                        <button
                          onClick={() => {
                            setActiveProfile("boss");
                            setTranscription("Vocal profile calibrated to Boss (Owner)!");
                          }}
                          className={`py-1.5 px-2 rounded-xl border text-[10px] font-bold tracking-wider transition-all cursor-pointer ${
                            activeProfile === "boss"
                              ? "bg-neutral-800 border-neutral-600 text-white"
                              : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                          }`}
                        >
                          Boss (Owner) 👽
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono uppercase text-white/40 block mb-1">Vocal Output Synthesizer</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          onClick={() => setVoicePreset("Aoede")}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            voicePreset === "Aoede"
                              ? "bg-pink-500/10 border-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.15)]"
                              : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                          }`}
                        >
                          <span className="text-[11px] font-bold block leading-tight">Aoede (Melodic)</span>
                          <span className="text-[8px] font-mono text-neutral-400 mt-1 leading-tight">Sweet, warm, expressive</span>
                        </button>
                        <button
                          onClick={() => setVoicePreset("Kore")}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            voicePreset === "Kore"
                              ? "bg-pink-500/10 border-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.15)]"
                              : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                          }`}
                        >
                          <span className="text-[11px] font-bold block leading-tight">Sassy Core (Kore)</span>
                          <span className="text-[8px] font-mono text-neutral-400 mt-1 leading-tight">High-energy, witty, flirty</span>
                        </button>
                        <button
                          onClick={() => setVoicePreset("Zephyr")}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            voicePreset === "Zephyr"
                              ? "bg-purple-500/10 border-purple-500 text-white shadow-[0_0_10px_rgba(147,51,234,0.15)]"
                              : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                          }`}
                        >
                          <span className="text-[11px] font-bold block leading-tight">Zephyr (Whisper)</span>
                          <span className="text-[8px] font-mono text-neutral-400 mt-1 leading-tight">Melodic, ultra-soft, cool</span>
                        </button>
                      </div>
                    </div>

                    {visualState !== "disconnected" && (
                      <p className="text-[10px] text-amber-400/80 font-mono italic text-center animate-pulse mt-1">
                        * Note: Disconnect and reconnect to update voice preset in real-time.
                      </p>
                    )}
                  </div>
                </div>

                {/* 2. ROMANTIC RELATIONSHIP INTENSITY */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <Heart className="h-4 w-4 text-pink-400 animate-pulse" />
                      Romantic Intensity Level
                    </h4>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setRomanticLevel("sassy")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        romanticLevel === "sassy"
                          ? "bg-pink-500/10 border-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.15)]"
                          : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                      }`}
                    >
                      <span className="text-xs font-bold block">Sassy Flirt 😜</span>
                      <span className="text-[9px] font-mono text-neutral-400 mt-1 block">Cheeky banter & wittiness</span>
                    </button>

                    <button
                      onClick={() => setRomanticLevel("ultra")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        romanticLevel === "ultra"
                          ? "bg-pink-500/10 border-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.15)]"
                          : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                      }`}
                    >
                      <span className="text-xs font-bold block">Devoted Love 🔥</span>
                      <span className="text-[9px] font-mono text-neutral-400 mt-1 block">Affection & playful loyalty</span>
                    </button>

                    <button
                      onClick={() => setRomanticLevel("deep")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        romanticLevel === "deep"
                          ? "bg-pink-500/10 border-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.15)]"
                          : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                      }`}
                    >
                      <span className="text-xs font-bold block">Melting Heart 💖</span>
                      <span className="text-[9px] font-mono text-neutral-400 mt-1 block">Intense romantic romance</span>
                    </button>

                    <button
                      onClick={() => setRomanticLevel("sajni")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        romanticLevel === "sajni"
                          ? "bg-purple-500/10 border-purple-500 text-white shadow-[0_0_10px_rgba(147,51,234,0.15)]"
                          : "bg-white/[0.02] border-white/5 text-neutral-400 hover:text-white"
                      }`}
                    >
                      <span className="text-xs font-bold block">Sajni Mode 🌹</span>
                      <span className="text-[9px] font-mono text-neutral-400 mt-1 block">Poetic Urdu/Hindi Shayaris</span>
                    </button>
                  </div>
                </div>

                {/* 3. HEART & SOUL MEMORY VAULT */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <Sparkles className="h-4 w-4 text-pink-400 animate-pulse" />
                      Heart & Soul Memory Vault
                    </h4>
                  </div>
                  
                  <p className="text-[11px] text-neutral-400 font-sans mb-3 leading-relaxed">
                    Personalized memory nodes loaded directly into Vivaan's active response prompt matrices. He references these seamlessly.
                  </p>

                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1 mb-4">
                    {memories.map((m, index) => (
                      <div 
                        key={index} 
                        className="flex justify-between items-start gap-2 bg-white/[0.01] border border-white/5 rounded-xl p-2.5 group transition-colors hover:bg-white/[0.03]"
                      >
                        <div className="flex items-start gap-2">
                          <Heart className="h-3 w-3 text-pink-500 fill-pink-500/30 mt-1 shrink-0" />
                          <span className="text-xs text-neutral-300 font-sans leading-relaxed">{m}</span>
                        </div>
                        <button
                          onClick={() => {
                            setMemories(prev => prev.filter((_, idx) => idx !== index));
                          }}
                          className="text-neutral-500 hover:text-red-400 p-0.5 rounded transition-colors"
                          title="Delete memory node"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {memories.length === 0 && (
                      <div className="text-center py-4 text-neutral-600 text-xs italic">
                        The vault is empty. Keep Vivaan stateless or code new memories below.
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Code a new memory node..."
                      value={newMemoryInput}
                      onChange={(e) => setNewMemoryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newMemoryInput) {
                          setMemories(prev => [...prev, newMemoryInput]);
                          setNewMemoryInput("");
                        }
                      }}
                      className="flex-1 bg-black/40 border border-white/5 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-pink-500/40 font-sans"
                    />
                    <button
                      onClick={() => {
                        if (!newMemoryInput) return;
                        setMemories(prev => [...prev, newMemoryInput]);
                        setNewMemoryInput("");
                      }}
                      className="p-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl transition-all active:scale-95 flex items-center justify-center shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* 30-DAY CONVERSATION VAULT */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <MessageSquare className="h-4 w-4 text-pink-400" />
                      30-Day Conversation Vault 🔒
                    </h4>
                    <span className="bg-pink-500/10 text-pink-400 border border-pink-500/20 text-[9px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Memory Active
                    </span>
                  </div>

                  <p className="text-[10px] text-neutral-400 font-sans mb-3 leading-relaxed">
                    Automatic rolling storage logs your voice sessions and chats. Items older than 30 days are auto-pruned to protect your privacy.
                  </p>

                  {/* 30 Days visual badge banner */}
                  <div className="bg-pink-500/5 border border-pink-500/15 rounded-xl p-2.5 mb-3 flex items-center gap-2.5 text-[11px] font-mono text-neutral-300">
                    <div className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-pulse shrink-0" />
                    <span>🛡️ Rolling Retention: <b>30 Days Remaining</b> for oldest node.</span>
                  </div>

                  {/* Search inside Talk history */}
                  <div className="flex gap-2 mb-3">
                    <div className="flex-1 relative">
                      <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-neutral-500" />
                      <input
                        type="text"
                        placeholder="Search conversation log..."
                        value={searchTalkQuery}
                        onChange={(e) => setSearchTalkQuery(e.target.value)}
                        className="w-full bg-black/40 border border-white/5 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-pink-500/40 font-sans"
                      />
                    </div>
                    {searchTalkQuery && (
                      <button
                        onClick={() => setSearchTalkQuery("")}
                        className="p-1.5 rounded-lg bg-white/5 text-neutral-400 hover:text-white text-xs font-mono cursor-pointer"
                      >
                        RESET
                      </button>
                    )}
                  </div>

                  {/* Message log display list */}
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1 mb-4 scrollbar-thin scrollbar-thumb-pink-500/20">
                    {talkHistory
                      .filter(m => !searchTalkQuery || m.text.toLowerCase().includes(searchTalkQuery.toLowerCase()))
                      .map((m) => {
                        const isVivaan = m.sender === "vivaan";
                        const dateStr = new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        const fullDateStr = new Date(m.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });
                        
                        return (
                          <div 
                            key={m.id} 
                            className={`flex flex-col rounded-xl p-2.5 border transition-all ${
                              isVivaan 
                                ? "bg-pink-500/5 border-pink-500/10 text-left" 
                                : "bg-purple-500/5 border-purple-500/10 text-left"
                            }`}
                          >
                            <div className="flex justify-between items-center mb-1 border-b border-white/5 pb-1">
                              <span className={`text-[10px] font-bold font-mono tracking-wider ${isVivaan ? "text-pink-400" : "text-purple-400"}`}>
                                {isVivaan ? "VIVAAN (AI)" : `${activeProfile.toUpperCase()} (YOU)`}
                              </span>
                              <span className="text-[8px] text-neutral-500 font-mono tracking-widest">{fullDateStr} • {dateStr}</span>
                            </div>
                            <p className="text-xs text-neutral-200 font-sans leading-relaxed break-words">{m.text}</p>
                          </div>
                        );
                      })}

                    {talkHistory.filter(m => !searchTalkQuery || m.text.toLowerCase().includes(searchTalkQuery.toLowerCase())).length === 0 && (
                      <div className="text-center py-6 text-neutral-600 text-xs italic">
                        No recorded exchanges found matching your search.
                      </div>
                    )}
                  </div>

                  {/* Manual input box to write / chat directly */}
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Type a message or spoken log..."
                      value={manualMessageInput}
                      onChange={(e) => setManualMessageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') sendManualMessage();
                      }}
                      className="flex-1 bg-black/40 border border-white/5 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-pink-500/40 font-sans"
                    />
                    <button
                      onClick={sendManualMessage}
                      className="px-3 bg-pink-600 hover:bg-pink-500 text-white rounded-xl transition-all active:scale-95 flex items-center justify-center shrink-0 text-xs font-mono font-bold"
                    >
                      LOG
                    </button>
                  </div>

                  <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-white/5">
                    <span className="text-[8px] text-neutral-500 font-mono">Pruned automatically after 30 days</span>
                    <button
                      onClick={() => {
                        if (confirm("Are you sure you want to clear all conversation logs from your 30-day vault?")) {
                          setTalkHistory([
                            {
                              id: "init-clear",
                              sender: "vivaan",
                              text: "Vault cleared! Start speaking or type a message above to log it.",
                              timestamp: new Date().toISOString()
                            }
                          ]);
                          triggerSysToast("Conversation vault cleared!");
                        }
                      }}
                      className="text-[9px] font-mono font-bold text-red-400/80 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      [ CLEAR ALL VAULT LOGS ]
                    </button>
                  </div>
                </div>

                {/* 1. WHATSAPP AUTOMATION CONTROLLER */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1.5 uppercase">
                      <MessageSquare className="h-4 w-4 text-emerald-400" />
                      WhatsApp Task Automator
                    </h4>
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[8px] font-mono px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                      9-Step Engine
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    {whatsappTask && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-black/40 border border-emerald-500/10 rounded-xl p-3 mb-4 space-y-2.5"
                      >
                        <div className="flex justify-between items-center border-b border-white/5 pb-2">
                          <div>
                            <span className="text-[10px] text-white/40 font-mono">CONTACT: </span>
                            <span className="text-xs font-bold text-white font-sans">{whatsappTask.contact}</span>
                          </div>
                          <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full ${whatsappTask.status === "completed" ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400 animate-pulse"}`}>
                            {whatsappTask.status.toUpperCase()}
                          </span>
                        </div>

                        {/* Visual Step Timeline */}
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {[
                            "Extract contact name",
                            "Extract exact message",
                            "Initiate WhatsApp platform socket",
                            "Search for exact contact matching",
                            "Await active chat connection window",
                            "Paste message payload stream",
                            "Verify content verification signature",
                            "Trigger mechanical Send keypress",
                            "Confirm 'Message sent successfully'"
                          ].map((desc, idx) => {
                            const stepNum = idx + 1;
                            const isDone = whatsappTask.step > stepNum || whatsappTask.status === "completed";
                            const isActive = whatsappTask.step === stepNum && whatsappTask.status === "running";
                            
                            return (
                              <div key={idx} className="flex items-center gap-2.5 transition-colors">
                                {isDone ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                ) : isActive ? (
                                  <Loader2 className="h-3.5 w-3.5 text-amber-400 animate-spin shrink-0" />
                                ) : (
                                  <span className="w-3.5 h-3.5 rounded-full border border-white/10 flex items-center justify-center text-[8px] font-mono text-neutral-500 shrink-0">
                                    {stepNum}
                                  </span>
                                )}
                                <span className={`text-[11px] font-mono leading-none ${isDone ? "text-neutral-400 line-through" : isActive ? "text-[#c6ff00] font-bold" : "text-neutral-600"}`}>
                                  Step {stepNum}: {desc}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="bg-white/[0.02] border border-white/5 rounded-lg p-2.5 text-[11px] font-mono text-neutral-400 italic">
                          "{whatsappTask.message}"
                        </div>

                        {whatsappTask.status === "completed" && (
                          <button
                            onClick={() => setWhatsappTask(null)}
                            className="w-full py-1.5 bg-neutral-900 border border-white/10 hover:bg-neutral-800 text-neutral-300 font-mono text-[9px] rounded-lg tracking-wider"
                          >
                            DISMISS STREAM
                          </button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Manual trigger section inside helper block */}
                  <div className="space-y-2 bg-white/[0.01] border border-white/5 rounded-xl p-2.5">
                    <span className="text-[9px] font-mono uppercase text-white/30 tracking-wider block">TEST PIPELINE MANUALLY</span>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        id="wa-contact-input"
                        placeholder="Contact (e.g. Boss)"
                        className="bg-black/50 border border-white/5 rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-emerald-500/40"
                      />
                      <input
                        type="text"
                        id="wa-msg-input"
                        placeholder="Message (e.g. Status update)"
                        className="bg-black/50 border border-white/5 rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-emerald-500/40"
                      />
                    </div>
                    <button
                      onClick={() => {
                        const contactEl = document.getElementById("wa-contact-input") as HTMLInputElement;
                        const msgEl = document.getElementById("wa-msg-input") as HTMLInputElement;
                        const contact = contactEl?.value || "Boss";
                        const msg = msgEl?.value || "System verification check has been completed successfully.";
                        handleToolCall({
                          callId: Math.random().toString(),
                          name: "sendWhatsAppMessage",
                          args: { contact, message: msg }
                        });
                        if (contactEl) contactEl.value = "";
                        if (msgEl) msgEl.value = "";
                      }}
                      className="w-full py-2 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-white font-bold font-mono rounded-xl text-[10px] tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                      EXECUTE AUTOMATED SEND PIPELINE
                    </button>
                  </div>
                </div>

                {/* 2. FILE SEARCH & RESUME CABINET */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <FileText className="h-4 w-4 text-pink-400" />
                      Secure File Search & Resume Cabinet
                    </h4>
                  </div>

                  <p className="text-[10px] text-neutral-400 font-sans mb-3 leading-relaxed">
                    Access and search secure file buffers. Say <b>"resume dhundo"</b> then <b>"pehli wali khol do"</b> to open!
                  </p>

                  <div className="flex gap-2 mb-3">
                    <div className="flex-1 relative">
                      <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-neutral-500" />
                      <input
                        type="text"
                        placeholder="Search files (e.g. resume)..."
                        value={fileSearchQuery}
                        onChange={(e) => setFileSearchQuery(e.target.value)}
                        className="w-full bg-black/40 border border-white/5 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-pink-500/40 font-sans"
                      />
                    </div>
                    {fileSearchQuery && (
                      <button
                        onClick={() => setFileSearchQuery("")}
                        className="p-1.5 rounded-lg bg-white/5 text-neutral-400 hover:text-white text-xs font-mono cursor-pointer"
                      >
                        RESET
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {MOCK_FILES.filter(f => 
                      !fileSearchQuery || 
                      f.name.toLowerCase().includes(fileSearchQuery.toLowerCase()) || 
                      f.content.toLowerCase().includes(fileSearchQuery.toLowerCase())
                    ).map((f) => (
                      <div
                        key={f.id}
                        onClick={() => setActiveDocument(f)}
                        className="flex justify-between items-center bg-white/[0.01] border border-white/5 rounded-xl p-2.5 cursor-pointer hover:border-pink-500/30 hover:bg-pink-500/5 group transition-all"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                          <div className="text-left">
                            <span className="text-xs font-bold text-neutral-200 group-hover:text-pink-400 block">{f.name}</span>
                            <span className="text-[9px] font-mono text-neutral-500">{f.size} • {f.date}</span>
                          </div>
                        </div>
                        <Eye className="h-3.5 w-3.5 text-neutral-600 group-hover:text-pink-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    ))}
                    {MOCK_FILES.filter(f => 
                      f.name.toLowerCase().includes(fileSearchQuery.toLowerCase()) || 
                      f.content.toLowerCase().includes(fileSearchQuery.toLowerCase())
                    ).length === 0 && (
                      <div className="text-center py-4 text-neutral-600 text-xs italic">
                        No matches found for "{fileSearchQuery}"
                      </div>
                    )}
                  </div>

                  {/* Visual helper hotkeys to simulate Vivaan commands */}
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <button
                      onClick={() => {
                        setFileSearchQuery("resume");
                        triggerSysToast("Searched for 'resume' 📄");
                      }}
                      className="py-1.5 bg-pink-600/10 hover:bg-pink-600/15 border border-pink-500/20 text-neutral-300 font-mono text-[9px] rounded-lg text-center cursor-pointer"
                    >
                      [ RESUME DHUNDO ]
                    </button>
                    <button
                      onClick={() => {
                        const matches = MOCK_FILES.filter(f => f.name.toLowerCase().includes("resume"));
                        if (matches.length > 0) {
                          setActiveDocument(matches[0]);
                          triggerSysToast(`Opened first match: ${matches[0].name} 📄`);
                        }
                      }}
                      className="py-1.5 bg-pink-600/10 hover:bg-pink-600/15 border border-pink-500/20 text-neutral-300 font-mono text-[9px] rounded-lg text-center cursor-pointer"
                    >
                      [ PEHLI WALI KHOL DO ]
                    </button>
                  </div>
                </div>

                {/* 3. VIVAAN OS SYSTEM CONTROLLER */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <Laptop className="h-4 w-4 text-pink-400" />
                      Vivaan OS System Controller
                    </h4>
                  </div>

                  <div className="space-y-3">
                    {/* Volume Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-mono text-white/40 uppercase">Volume Matrix</span>
                        <span className="text-[10px] font-mono text-pink-400 font-bold">{systemVolume}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Volume1 className="h-3.5 w-3.5 text-neutral-500" />
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={systemVolume}
                          onChange={(e) => setSystemVolume(Number(e.target.value))}
                          className="flex-1 h-1.5 bg-black/40 border border-white/5 rounded-lg appearance-none cursor-pointer accent-pink-500"
                        />
                        <Volume2 className="h-3.5 w-3.5 text-pink-500" />
                      </div>
                    </div>

                    {/* Brightness Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-mono text-white/40 uppercase">Screen Brightness</span>
                        <span className="text-[10px] font-mono text-pink-400 font-bold">{systemBrightness}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Moon className="h-3.5 w-3.5 text-neutral-500" />
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={systemBrightness}
                          onChange={(e) => setSystemBrightness(Number(e.target.value))}
                          className="flex-1 h-1.5 bg-black/40 border border-white/5 rounded-lg appearance-none cursor-pointer accent-pink-500"
                        />
                        <Sparkles className="h-3.5 w-3.5 text-pink-500 animate-pulse" />
                      </div>
                    </div>

                    {/* Mechanical state actions */}
                    <div>
                      <span className="text-[10px] font-mono text-white/40 uppercase block mb-1.5">Direct OS Power Loops</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        <button
                          onClick={() => handleToolCall({ callId: Math.random().toString(), name: "controlSystem", args: { action: "lock" } })}
                          className="py-1 bg-white/[0.02] border border-white/5 rounded-lg hover:border-pink-500/30 text-[9px] font-bold text-neutral-300 font-mono text-center cursor-pointer transition-all active:scale-95"
                          title="Lock system screen"
                        >
                          LOCK
                        </button>
                        <button
                          onClick={() => handleToolCall({ callId: Math.random().toString(), name: "controlSystem", args: { action: "sleep" } })}
                          className="py-1 bg-white/[0.02] border border-white/5 rounded-lg hover:border-purple-500/30 text-[9px] font-bold text-neutral-300 font-mono text-center cursor-pointer transition-all active:scale-95"
                          title="Put Vivaan to sleep"
                        >
                          SLEEP
                        </button>
                        <button
                          onClick={() => handleToolCall({ callId: Math.random().toString(), name: "controlSystem", args: { action: "restart" } })}
                          className="py-1 bg-white/[0.02] border border-white/5 rounded-lg hover:border-amber-500/30 text-[9px] font-bold text-neutral-300 font-mono text-center cursor-pointer transition-all active:scale-95"
                          title="Reboot system"
                        >
                          REBOOT
                        </button>
                        <button
                          onClick={() => handleToolCall({ callId: Math.random().toString(), name: "controlSystem", args: { action: "shutdown" } })}
                          className="py-1 bg-white/[0.02] border border-white/5 rounded-lg hover:border-red-500/30 text-[9px] font-bold text-neutral-300 font-mono text-center cursor-pointer transition-all active:scale-95"
                          title="Shutdown Vivaan"
                        >
                          OFF
                        </button>
                      </div>
                    </div>

                    {/* Screenshot Trigger button */}
                    <button
                      onClick={() => handleToolCall({ callId: Math.random().toString(), name: "takeScreenshot", args: {} })}
                      className="w-full mt-2 py-2 bg-pink-600 hover:bg-pink-500 text-white font-bold font-mono rounded-xl text-[10px] tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
                    >
                      <Image className="h-3.5 w-3.5 text-white animate-pulse" />
                      [ CAPTURE CURRENT SCREENSHOT ]
                    </button>
                  </div>
                </div>

                {/* 4. SECURE CLIPBOARD BUFFER */}
                <div className="bg-[#11071d] border border-pink-500/20 rounded-2xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold font-mono text-pink-400 flex items-center gap-1.5 uppercase">
                      <Clipboard className="h-4 w-4 text-pink-400" />
                      Vivaan Secure Clipboard Console
                    </h4>
                  </div>

                  <p className="text-[10px] text-neutral-400 font-sans mb-3 leading-relaxed">
                    Check or write text directly to Vivaan's clipboard buffer memory.
                  </p>

                  <div className="space-y-2">
                    <textarea
                      value={clipboardBuffer}
                      onChange={(e) => setClipboardBuffer(e.target.value)}
                      placeholder="Clipboard currently empty..."
                      rows={2}
                      className="w-full bg-black/40 border border-white/5 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-pink-500/40 font-mono"
                    />

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          handleToolCall({
                            callId: Math.random().toString(),
                            name: "manageClipboard",
                            args: { action: "write", text: clipboardBuffer }
                          });
                        }}
                        className="flex-1 py-1.5 bg-pink-600/10 hover:bg-pink-600/15 border border-pink-500/20 text-neutral-300 font-mono text-[9px] rounded-lg text-center cursor-pointer"
                      >
                        [ SYNCHRONIZE COPY ]
                      </button>
                      <button
                        onClick={() => {
                          handleToolCall({
                            callId: Math.random().toString(),
                            name: "manageClipboard",
                            args: { action: "read" }
                          });
                        }}
                        className="flex-1 py-1.5 bg-[#c6ff00]/10 hover:bg-[#c6ff00]/15 border border-[#c6ff00]/20 text-neutral-300 font-mono text-[9px] rounded-lg text-center cursor-pointer"
                      >
                        [ READ BUFFER ]
                      </button>
                    </div>
                  </div>
                </div>

                {/* Custom Vector Launcher & Cyber Launchpad */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold font-mono text-[#c6ff00] uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" />
                    CYBER LAUNCHPAD
                  </h4>

                  <div className="grid grid-cols-2 gap-2.5">
                    {/* WhatsApp */}
                    <button
                      onClick={() => {
                        const url = "https://web.whatsapp.com";
                        window.open(url, "_blank");
                        handleToolCall({
                          callId: Math.random().toString(),
                          name: "openWebsite",
                          args: { url, siteName: "WhatsApp Web (Messenger)" }
                        });
                      }}
                      className="p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all text-left flex items-center gap-2.5 cursor-pointer active:scale-95 group"
                    >
                      <MessageSquare className="h-4 w-4 text-emerald-400" />
                      <span className="text-xs font-semibold text-white group-hover:text-emerald-400">WhatsApp Web</span>
                    </button>

                    {/* Spotify */}
                    <button
                      onClick={() => {
                        const url = "https://open.spotify.com";
                        window.open(url, "_blank");
                        handleToolCall({
                          callId: Math.random().toString(),
                          name: "openWebsite",
                          args: { url, siteName: "Spotify Web Player" }
                        });
                      }}
                      className="p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-[#1db954]/30 hover:bg-[#1db954]/5 transition-all text-left flex items-center gap-2.5 cursor-pointer active:scale-95 group"
                    >
                      <Music className="h-4 w-4 text-[#1db954]" />
                      <span className="text-xs font-semibold text-white group-hover:text-[#1db954]">Spotify Player</span>
                    </button>

                    {/* YouTube */}
                    <button
                      onClick={() => {
                        const url = "https://youtube.com";
                        window.open(url, "_blank");
                        handleToolCall({
                          callId: Math.random().toString(),
                          name: "openWebsite",
                          args: { url, siteName: "YouTube Streamer" }
                        });
                      }}
                      className="p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-red-500/30 hover:bg-red-500/5 transition-all text-left flex items-center gap-2.5 cursor-pointer active:scale-95 group"
                    >
                      <Tv className="h-4 w-4 text-red-500" />
                      <span className="text-xs font-semibold text-white group-hover:text-red-500">YouTube Stream</span>
                    </button>

                    {/* Google */}
                    <button
                      onClick={() => {
                        const url = "https://google.com";
                        window.open(url, "_blank");
                        handleToolCall({
                          callId: Math.random().toString(),
                          name: "openWebsite",
                          args: { url, siteName: "Google Search Matrix" }
                        });
                      }}
                      className="p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all text-left flex items-center gap-2.5 cursor-pointer active:scale-95 group"
                    >
                      <Globe className="h-4 w-4 text-cyan-400" />
                      <span className="text-xs font-semibold text-white group-hover:text-cyan-400">Google Search</span>
                    </button>
                  </div>

                  {/* Injector form */}
                  <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 space-y-2">
                    <span className="text-[9px] font-mono uppercase text-white/30 tracking-wider block">CUSTOM LINK INJECTOR</span>
                    <input
                      type="text"
                      placeholder="Enter Website URL (e.g. github.com)"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                      className="w-full bg-black/40 border border-white/5 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-pink-500/40"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Display Name"
                        value={customUrlName}
                        onChange={(e) => setCustomUrlName(e.target.value)}
                        className="flex-1 bg-black/40 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-pink-500/40"
                      />
                      <button
                        onClick={() => {
                          if (!customUrlInput) return;
                          let targetUrl = customUrlInput;
                          if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
                            targetUrl = "https://" + targetUrl;
                          }
                          const name = customUrlName || "Custom Portal Link";
                          window.open(targetUrl, "_blank");
                          handleToolCall({
                            callId: Math.random().toString(),
                            name: "openWebsite",
                            args: { url: targetUrl, siteName: name }
                          });
                          setCustomUrlInput("");
                          setCustomUrlName("");
                        }}
                        className="py-1.5 px-4 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-lg text-xs font-mono tracking-widest transition-all cursor-pointer active:scale-95 flex items-center gap-1"
                      >
                        LAUNCH
                      </button>
                    </div>
                  </div>
                </div>

                {/* Conversation Starters */}
                <div className="mt-6 space-y-2.5">
                  <span className="text-xs font-bold font-mono text-purple-400 uppercase tracking-wider block">CONVERSATION INITIATORS</span>
                  <div className="flex flex-wrap gap-1.5">
                    {INTERACTION_STARTERS.map((starter) => (
                      <button
                        key={starter.label}
                        onClick={() => {
                          setTranscription(starter.action);
                          navigator.clipboard.writeText(starter.action);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white/[0.02] border border-white/5 hover:border-purple-500/30 hover:bg-purple-500/5 text-[11px] text-purple-300 transition-all cursor-pointer active:scale-95"
                      >
                        {starter.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status details at bottom of drawer */}
              <div className="border-t border-white/5 pt-4 mt-6 flex justify-between items-center text-[10px] font-mono text-white/30">
                <span>SYSTEM CORE: CLOUD RUN</span>
                <span className="text-emerald-400">LATENCY: 24ms</span>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 5. GORGEOUS VOICE-LINK HELP MODAL */}
      <AnimatePresence>
        {showHelp && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-neutral-950/95 z-50 flex items-center justify-center p-6 backdrop-blur-md"
          >
            <div className="w-full max-w-md bg-[#090812] border border-purple-500/20 rounded-3xl p-6 relative shadow-[0_0_50px_rgba(147,51,234,0.15)]">
              <button 
                onClick={() => setShowHelp(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-colors cursor-pointer cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <h3 className="font-display font-bold text-xl text-white">Who is Vivaan?</h3>
              </div>

              <div className="space-y-4 text-neutral-300 text-sm leading-relaxed">
                <p>
                  Vivaan is an advanced, highly professional, intelligent, and real-time AI voice assistant 
                  created by Boss from Gaganation AI. Vivaan features swift responses, high-concurrency neural audio, 
                  and secure administrative pipelines.
                </p>

                <div className="bg-[#030206] p-4 rounded-xl border border-purple-500/10 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-pink-400 font-mono">Personality Directives</h4>
                  <ul className="list-disc list-inside space-y-1 text-xs text-neutral-400 font-sans">
                    <li>Highly witty with sophisticated tone</li>
                    <li>Professional, helpful, and highly competent</li>
                    <li>Intelligent real-time voice synthesis</li>
                    <li>Fast, natural, and highly vocal</li>
                  </ul>
                </div>
              </div>

              <button
                onClick={() => setShowHelp(false)}
                className="mt-6 w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold rounded-xl transition-all duration-200 text-sm shadow-md cursor-pointer active:scale-95"
              >
                Got it!
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6. VIVAAN COMMAND CENTER SECURE PIN MODAL */}
      <AnimatePresence>
        {showPinModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-6 backdrop-blur-md"
          >
            <div className="w-full max-w-sm bg-gradient-to-br from-[#1c0c30]/95 to-[#08020e]/95 border border-violet-500/30 rounded-3xl p-6 relative shadow-[0_0_50px_rgba(139,92,246,0.2)] flex flex-col items-center">
              <button 
                onClick={() => setShowPinModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="bg-violet-500/10 p-3 rounded-full border border-violet-500/20 mb-4 animate-pulse">
                <Lock className="h-6 w-6 text-violet-500" />
              </div>

              <h3 className="font-display font-extrabold text-lg text-white uppercase tracking-wider text-center">SECURE ACCESS PIN</h3>
              <p className="text-xs text-neutral-400 text-center mt-1 mb-6">Enter 4-digit passkey to open VIVAAN COMMAND CENTER</p>

              {/* Pin Indicator Dots */}
              <div className="flex gap-4 mb-6">
                {[0, 1, 2, 3].map((index) => (
                  <div 
                    key={index} 
                    className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                      pinInput.length > index 
                        ? "bg-violet-500 border-violet-400 shadow-[0_0_12px_rgba(139,92,246,0.8)] scale-110" 
                        : "border-neutral-700 bg-transparent"
                    }`}
                  />
                ))}
              </div>

              {/* Error Message */}
              <AnimatePresence mode="wait">
                {pinError && (
                  <motion.p 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="text-xs text-red-400 font-mono font-bold tracking-wide mb-4 uppercase text-center animate-bounce"
                  >
                    ⚠️ {pinError}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Grid Keypad */}
              <div className="grid grid-cols-3 gap-3 w-full max-w-[260px] mb-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    onClick={() => {
                      setPinError("");
                      if (pinInput.length < 4) {
                        const nextVal = pinInput + num;
                        setPinInput(nextVal);
                        if (nextVal === "8916") {
                          setShowPinModal(false);
                          setShowCommandCenter(true);
                          setPinInput("");
                          triggerSysToast("🔓 Command Center Access Granted!");
                        } else if (nextVal.length === 4) {
                          setPinError("INVALID PASSKEY");
                          setPinInput("");
                        }
                      }
                    }}
                    className="py-3 bg-white/[0.03] border border-white/5 hover:border-violet-500/30 hover:bg-violet-500/10 text-white font-mono font-bold text-lg rounded-2xl active:scale-90 transition-all cursor-pointer"
                  >
                    {num}
                  </button>
                ))}

                {/* Clear */}
                <button
                  onClick={() => {
                    setPinInput("");
                    setPinError("");
                  }}
                  className="py-3 bg-red-600/10 border border-red-500/20 hover:border-red-500/40 hover:bg-red-600/20 text-red-400 font-mono text-xs font-extrabold rounded-2xl active:scale-90 transition-all cursor-pointer"
                >
                  CLEAR
                </button>

                {/* 0 */}
                <button
                  onClick={() => {
                    setPinError("");
                    if (pinInput.length < 4) {
                      const nextVal = pinInput + "0";
                      setPinInput(nextVal);
                      if (nextVal === "8916") {
                        setShowPinModal(false);
                        setShowCommandCenter(true);
                        setPinInput("");
                        triggerSysToast("🔓 Command Center Access Granted!");
                      } else if (nextVal.length === 4) {
                        setPinError("INVALID PASSKEY");
                        setPinInput("");
                      }
                    }
                  }}
                  className="py-3 bg-white/[0.03] border border-white/5 hover:border-violet-500/30 hover:bg-violet-500/10 text-white font-mono font-bold text-lg rounded-2xl active:scale-90 transition-all cursor-pointer"
                >
                  0
                </button>

                {/* Help hint */}
                <div className="flex items-center justify-center text-[10px] text-violet-400/50 font-mono select-none font-bold">
                  SECURE
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
