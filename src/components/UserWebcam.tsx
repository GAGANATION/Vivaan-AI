import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Video } from "lucide-react";

export function UserWebcam() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [permissionState, setPermissionState] = useState<"prompt" | "granted" | "denied">("prompt");
  const [isCameraOn, setIsCameraOn] = useState(false);

  useEffect(() => {
    if (isCameraOn) {
      enableCamera();
    } else {
      disableCamera();
    }

    return () => {
      disableCamera();
    };
  }, [isCameraOn]);

  const enableCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 300 },
          height: { ideal: 300 },
          facingMode: "user"
        },
        audio: false // We only want video for the circular bubble
      });
      setStream(mediaStream);
      setPermissionState("granted");
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.warn("Camera access denied or unavailable in this view:", err);
      setPermissionState("denied");
    }
  };

  const disableCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const toggleCamera = () => {
    setIsCameraOn(!isCameraOn);
  };

  return (
    <div 
      className="relative w-28 h-28 md:w-36 md:h-36 rounded-full overflow-hidden border-2 border-pink-500/30 shadow-[0_0_20px_rgba(236,72,153,0.15)] bg-neutral-900 group cursor-pointer"
      onClick={toggleCamera}
      title={isCameraOn ? "Click to turn off camera" : "Click to turn on camera"}
    >
      {permissionState === "granted" && isCameraOn ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]" // mirror effect
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#220716] to-[#070206] text-pink-300 p-3 text-center">
          {permissionState === "denied" ? (
            <>
              <CameraOff className="h-5 w-5 text-pink-400 mb-1" />
              <span className="text-[9px] font-mono leading-tight uppercase tracking-wider text-white/50">Camera Blocked</span>
              <span className="text-[7px] font-mono leading-tight text-neutral-500 uppercase mt-0.5">Use new tab ↗</span>
            </>
          ) : !isCameraOn ? (
            <>
              <Camera className="h-5 w-5 text-white/40 mb-1" />
              <span className="text-[9px] font-mono leading-tight uppercase tracking-wider text-white/40">Camera Off</span>
            </>
          ) : (
            <>
              <div className="w-6 h-6 border-2 border-pink-400 border-t-transparent rounded-full animate-spin mb-1" />
              <span className="text-[9px] font-mono leading-tight uppercase tracking-wider text-pink-300 animate-pulse">Initializing...</span>
            </>
          )}
        </div>
      )}

      {/* Hover Overlay */}
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200">
        <Video className="h-5 w-5 text-white" />
      </div>
    </div>
  );
}
