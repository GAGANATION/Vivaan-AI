/**
 * Utility for recording 16kHz PCM16 audio and playing 24kHz PCM16 audio.
 */

export function floatTo16BitPCM(input: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true); // true for little-endian
  }
  return buffer;
}

export function base64EncodeBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const buffer = new ArrayBuffer(len);
  const u8 = new Uint8Array(buffer);
  for (let i = 0; i < len; i++) {
    u8[i] = binary.charCodeAt(i);
  }
  const view = new DataView(buffer);
  const float32 = new Float32Array(len / 2);
  for (let i = 0; i < float32.length; i++) {
    const int16 = view.getInt16(i * 2, true); // true for little-endian
    float32[i] = int16 / 32768.0;
  }
  return float32;
}

export function downsampleBuffer(buffer: Float32Array, inputSampleRate: number, outputSampleRate: number): Float32Array {
  if (inputSampleRate === outputSampleRate) {
    return buffer;
  }
  if (inputSampleRate < outputSampleRate) {
    return buffer;
  }
  const sampleRateRatio = inputSampleRate / outputSampleRate;
  const newLength = Math.round(buffer.length / sampleRateRatio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * sampleRateRatio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export class AudioQueuePlayer {
  private ctx: AudioContext | null = null;
  private nextStartTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private onPlaybackStateChange?: (isPlaying: boolean) => void;

  constructor(onPlaybackStateChange?: (isPlaying: boolean) => void) {
    this.onPlaybackStateChange = onPlaybackStateChange;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.nextStartTime = this.ctx.currentTime;
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playChunk(base64Data: string) {
    if (!this.ctx) return;

    const samples = base64ToFloat32(base64Data);
    if (samples.length === 0) return;

    // Calculate RMS volume for visual animations
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      sum += samples[i] * samples[i];
    }
    const rms = Math.sqrt(sum / samples.length);
    (window as any).vivaanVolume = Math.min(1.0, rms * 15.0); // Amplified scale for visual effect

    const buffer = this.ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);

    const currentTime = this.ctx.currentTime;
    if (this.nextStartTime < currentTime) {
      this.nextStartTime = currentTime;
    }

    source.start(this.nextStartTime);
    this.activeSources.push(source);
    
    if (this.onPlaybackStateChange) {
      this.onPlaybackStateChange(true);
    }

    source.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== source);
      if (this.activeSources.length === 0 && this.onPlaybackStateChange) {
        this.onPlaybackStateChange(false);
        (window as any).vivaanVolume = 0; // Reset when playback stops
      }
    };

    this.nextStartTime += buffer.duration;
  }

  stop() {
    this.activeSources.forEach((src) => {
      try {
        src.stop();
      } catch (e) {
        // Ignored if already stopped
      }
    });
    this.activeSources = [];
    if (this.ctx) {
      this.nextStartTime = this.ctx.currentTime;
    }
    if (this.onPlaybackStateChange) {
      this.onPlaybackStateChange(false);
    }
  }

  close() {
    this.stop();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}

export class AudioRecorder {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private onAudio: (base64PCM: string, rms: number) => void;

  constructor(onAudio: (base64PCM: string, rms: number) => void) {
    this.onAudio = onAudio;
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    const source = this.ctx.createMediaStreamSource(this.stream);
    
    // Create ScriptProcessorNode with buffer size (1024 samples) for ultra-low latency response (64ms) and maximum stability
    this.processor = this.ctx.createScriptProcessor(1024, 1, 1);
    
    const sampleRate = this.ctx.sampleRate;
    this.processor.onaudioprocess = (e) => {
      if (!this.ctx) return;
      const inputData = e.inputBuffer.getChannelData(0);
      
      // Calculate RMS amplitude of the input audio block for voice activity detection
      let sum = 0;
      for (let i = 0; i < inputData.length; i++) {
        sum += inputData[i] * inputData[i];
      }
      const rms = Math.sqrt(sum / inputData.length);

      // Downsample from the native sample rate to 16000Hz PCM required by Gemini Live
      const downsampled = downsampleBuffer(inputData, sampleRate, 16000);

      const pcmBuffer = floatTo16BitPCM(downsampled);
      const base64 = base64EncodeBuffer(pcmBuffer);
      this.onAudio(base64, rms);
    };

    source.connect(this.processor);
    this.processor.connect(this.ctx.destination);
  }

  stop() {
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}
