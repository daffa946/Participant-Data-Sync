import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, RefreshCw } from 'lucide-react';
import { Button } from './ui-elements';

interface QRScannerProps {
  onScan: (data: string) => void;
  isActive: boolean;
}

export function QRScanner({ onScan, isActive }: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState(true);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true"); // required for iOS Safari
        videoRef.current.play();
        requestAnimationFrame(tick);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setHasCamera(false);
      setError("Tidak dapat mengakses kamera. Pastikan izin diberikan.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (isActive) {
      startCamera();
    } else {
      stopCamera();
    }
    return stopCamera;
  }, [isActive]);

  const tick = () => {
    if (!isActive || !videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.height = video.videoHeight;
      canvas.width = video.videoWidth;
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // Scan every few frames to save CPU
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });

        if (code) {
          // Pause slightly after successful scan to prevent multiple rapid fires
          onScan(code.data);
          setTimeout(() => {
            if (isActive) requestAnimationFrame(tick);
          }, 1500);
          return;
        }
      }
    }
    requestAnimationFrame(tick);
  };

  if (!hasCamera || error) {
    return (
      <div className="h-64 w-full bg-secondary rounded-2xl flex flex-col items-center justify-center border-2 border-dashed border-border p-6 text-center">
        <CameraOff className="text-muted-foreground w-12 h-12 mb-4 opacity-50" />
        <p className="text-muted-foreground font-medium mb-4">{error || "Kamera tidak tersedia"}</p>
        <Button onClick={startCamera} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" /> Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl overflow-hidden bg-black aspect-square max-w-sm mx-auto shadow-xl shadow-primary/10">
      <video ref={videoRef} className="w-full h-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Scanner Overlay UI */}
      <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none flex items-center justify-center">
        <div className="w-full h-full border-2 border-primary relative">
          <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-primary -mt-1 -ml-1"></div>
          <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-primary -mt-1 -mr-1"></div>
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-primary -mb-1 -ml-1"></div>
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-primary -mb-1 -mr-1"></div>
          
          {/* Scanning animation line */}
          <div className="w-full h-0.5 bg-primary/80 absolute top-1/2 shadow-[0_0_8px_2px_rgba(5,150,105,0.5)] animate-[ping-pong_2s_ease-in-out_infinite]"></div>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-0 right-0 flex justify-center">
        <div className="bg-black/60 backdrop-blur-md text-white text-xs px-4 py-2 rounded-full flex items-center font-medium">
          <Camera className="w-3 h-3 mr-2" /> Arahkan ke QR Code
        </div>
      </div>

      <style>{`
        @keyframes ping-pong {
          0% { transform: translateY(-50px); }
          50% { transform: translateY(50px); }
          100% { transform: translateY(-50px); }
        }
      `}</style>
    </div>
  );
}
