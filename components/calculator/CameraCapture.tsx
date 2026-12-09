"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RefreshCcw, Upload, X } from "lucide-react";

type Phase = "camera" | "crop" | "reading" | "confirm";

/**
 * Camera capture → crop selection → OCR → confirm.
 *
 * The flow never sends the image anywhere: the picture is taken (or
 * uploaded), cropped and read entirely in the browser with tesseract.js.
 * The recognized text is handed to the parent, which asks the user to
 * confirm it before solving.
 */
export default function CameraCapture({
  onConfirm,
  onEdit,
  onClose,
}: {
  onConfirm: (text: string) => void;
  onEdit: (text: string) => void;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("camera");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [detected, setDetected] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            "Camera unavailable — allow camera access, or upload a photo of the problem instead.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [stopStream]);

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    stopStream();
    setCaptured(canvas.toDataURL("image/png"));
    setSel(null);
    setPhase("crop");
  }

  function onFile(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      stopStream();
      setCaptured(String(reader.result));
      setSel(null);
      setPhase("crop");
    };
    reader.readAsDataURL(file);
  }

  function pointFrom(e: React.PointerEvent) {
    const rect = overlayRef.current!.getBoundingClientRect();
    return {
      x: Math.min(Math.max(e.clientX - rect.left, 0), rect.width),
      y: Math.min(Math.max(e.clientY - rect.top, 0), rect.height),
    };
  }

  function onPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = pointFrom(e);
    setSel(null);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragStart.current) return;
    const p = pointFrom(e);
    const s = dragStart.current;
    setSel({
      x: Math.min(s.x, p.x),
      y: Math.min(s.y, p.y),
      w: Math.abs(p.x - s.x),
      h: Math.abs(p.y - s.y),
    });
  }
  function onPointerUp() {
    dragStart.current = null;
  }

  async function readSelection() {    const img = imgRef.current;
    if (!img || !captured || !sel || sel.w < 8 || sel.h < 8) {
      setOcrError("Drag a selection around the problem first.");
      return;
    }
    setOcrError(null);
    setPhase("reading");
    try {
      // crop at natural resolution
      const disp = img.getBoundingClientRect();
      const scaleX = img.naturalWidth / disp.width;
      const scaleY = img.naturalHeight / disp.height;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(sel.w * scaleX);
      canvas.height = Math.round(sel.h * scaleY);
      canvas
        .getContext("2d")!
        .drawImage(img, sel.x * scaleX, sel.y * scaleY, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);

      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(canvas, "eng");
      const text = (result.data.text ?? "").replace(/\s+/g, " ").trim();
      if (!text) {
        setOcrError("No text detected in that selection — try again with a tighter crop.");
        setPhase("crop");
        return;
      }
      setDetected(text.slice(0, 300));
      setPhase("confirm");
    } catch {
      setOcrError("Reading the image failed — try again or type the problem.");
      setPhase("crop");
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Capture a math problem"
    >
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <p className="text-sm font-semibold">
          {phase === "camera" && "Take a photo of the problem"}
          {phase === "crop" && "Drag to select the problem"}
          {phase === "reading" && "Reading the problem…"}
          {phase === "confirm" && "Is this the problem?"}
        </p>
        <button
          onClick={() => {
            stopStream();
            onClose();
          }}
          aria-label="Close camera"
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-4 pb-6">
        {phase === "camera" && (
          <div className="w-full max-w-md">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black">
              <video ref={videoRef} playsInline muted className="block w-full" />
              {!cameraError && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 bg-white/40"
                />
              )}
            </div>
            {cameraError ? (
              <p className="mt-4 text-center text-sm text-[#E8A9A9]">{cameraError}</p>
            ) : (
              <button
                onClick={capture}
                className="mx-auto mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-white text-black transition-transform active:scale-95"
                aria-label="Capture photo"
              >
                <Camera size={22} />
              </button>
            )}
            <label className="mx-auto mt-4 flex w-fit cursor-pointer items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10">
              <Upload size={15} />
              Upload an image instead
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </label>
          </div>
        )}

        {(phase === "crop" || phase === "reading") && captured && (
          <div className="w-full max-w-md">
            <div
              ref={overlayRef}
              onPointerDown={phase === "crop" ? onPointerDown : undefined}
              onPointerMove={phase === "crop" ? onPointerMove : undefined}
              onPointerUp={phase === "crop" ? onPointerUp : undefined}
              className={`relative touch-none select-none overflow-hidden rounded-2xl border border-white/15 ${
                phase === "crop" ? "cursor-crosshair" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                src={captured}
                alt="Captured problem"
                onError={() => {
                  setCaptured(null);
                  setCameraError("Could not display that image. Please retake or upload another photo.");
                  setPhase("camera");
                }}
                className="block w-full"
              />
              {sel && (
                <div
                  aria-hidden
                  className="absolute border-2 border-[#7dd3ff] bg-[#7dd3ff]/10"
                  style={{ left: sel.x, top: sel.y, width: sel.w, height: sel.h }}
                />
              )}
            </div>
            {ocrError && <p className="mt-3 text-center text-sm text-[#E8A9A9]">{ocrError}</p>}
            {phase === "crop" ? (
              <div className="mt-4 flex justify-center gap-3">
                <button
                  onClick={() => {
                    setCaptured(null);
                    setPhase("camera");
                  }}
                  className="flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-sm text-white hover:bg-white/10"
                >
                  <RefreshCcw size={15} />
                  Retake
                </button>
                <button
                  onClick={readSelection}
                  className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black hover:bg-white/90"
                >
                  Use selection
                </button>
              </div>
            ) : (
              <p className="mt-4 text-center text-sm text-white/70">Reading…</p>
            )}
          </div>
        )}

        {phase === "confirm" && detected && (
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#12131f] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7dd3ff]">
              Detected problem
            </p>
            <p className="mt-2 break-words font-mono text-lg text-white">{detected}</p>
            <p className="mt-3 text-[13px] leading-relaxed text-white/60">
              Check it — if the camera misread anything, edit it after closing
              this and before solving.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => onConfirm(detected)}
                className="flex-1 rounded-full bg-[#8b9e7d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#75876a]"
              >
                Confirm &amp; solve
              </button>
              <button
                onClick={() => onEdit(detected)}
                className="flex-1 rounded-full border border-white/25 px-4 py-2.5 text-sm text-white hover:bg-white/10"
              >
                Let me edit it
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
