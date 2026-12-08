"use client";

import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";

type Props = { onCode: (code: string) => void; paused: boolean; torch: boolean; onTorchSupport: (supported: boolean) => void };

type Detector = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (options: { formats: string[] }) => Detector;

/** The camera view. Uses the browser's QR detector when there is one, and jsQR otherwise. */
export function Scanner({ onCode, paused, torch, onTorchSupport }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const track = useRef<MediaStreamTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const last = useRef({ code: "", at: 0 });
  const handler = useRef(onCode);
  const pausedRef = useRef(paused);

  useEffect(() => {
    handler.current = onCode;
    pausedRef.current = paused;
  });

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("This browser cannot use the camera. Use Search by name or code instead.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      } catch {
        setError("Camera access is off. Allow the camera for this site, or use Search by name or code.");
        return;
      }
      if (stopped || !video.current) return;
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      const t = stream.getVideoTracks()[0] ?? null;
      track.current = t;
      onTorchSupport(Boolean((t?.getCapabilities?.() as { torch?: boolean } | undefined)?.torch));

      const Ctor = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
      const detector = Ctor ? new Ctor({ formats: ["qr_code"] }) : null;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      const tick = async () => {
        const v = video.current;
        if (!v || v.readyState < 2 || pausedRef.current) return;
        let code: string | null = null;
        if (detector) {
          code = (await detector.detect(v).catch(() => []))[0]?.rawValue ?? null;
        } else if (ctx) {
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0);
          code = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data ?? null;
        }
        // The same code in front of the lens for a couple of seconds counts once.
        if (code && (code !== last.current.code || Date.now() - last.current.at > 2500)) {
          last.current = { code, at: Date.now() };
          handler.current(code);
        }
      };
      timer = window.setInterval(() => void tick(), 250);
    }

    void start();
    return () => {
      stopped = true;
      if (timer) window.clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onTorchSupport]);

  useEffect(() => {
    void track.current?.applyConstraints({ advanced: [{ torch } as MediaTrackConstraintSet] }).catch(() => {});
  }, [torch]);

  return (
    <div className="relative size-[280px] overflow-hidden rounded-lg bg-[#122424]">
      <video ref={video} muted playsInline className="size-full object-cover" aria-label="Camera view" />
      {["top-0 left-0 border-t-4 border-l-4 rounded-tl-lg", "top-0 right-0 border-t-4 border-r-4 rounded-tr-lg", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-lg", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-lg"].map((c) => (
        <span key={c} aria-hidden="true" className={`absolute size-11 border-lime ${c}`} />
      ))}
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[#122424] p-4 text-center text-small text-[#9db5b5]">{error}</div>
      ) : null}
    </div>
  );
}
