"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Move, RefreshCcw, Upload, X } from "lucide-react";
import { COPY } from "@/data/copy";

type Phase = "consent" | "camera" | "crop" | "reading" | "confirm";
type Box = { x: number; y: number; w: number; h: number };

const DEFAULT_BOX: Box = { x: 24, y: 40, w: 240, h: 96 };

function hasValidImageMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return true;
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }
  // GIF: GIF8
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  // BMP: BM
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return true;
  }
  return false;
}

/**
 * Privacy-first camera & image capture -> accessible crop -> on-device OCR -> editable confirm.
 * Never requests camera permissions until the user reads the notice and clicks Allow.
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
  const [phase, setPhase] = useState<Phase>("consent");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [detected, setDetected] = useState<string>("");
  const [sel, setSel] = useState<Box | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const mountedRef = useRef(true);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // ignore stop errors
      }
    });
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        stopStream();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("keydown", onKeyDown);
      stopStream();
    };
  }, [onClose, stopStream]);

  async function requestCamera() {
    setCameraError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Your browser does not support camera access here. Upload an image of the problem instead.",
      );
      setPhase("camera");
      return;
    }
    setPhase("camera");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch (err) {
      const name = (err as { name?: string })?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError(
          "Camera permission was denied. Enable camera access in browser settings or upload an image instead.",
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError(
          "No camera was detected on this device. Upload an image of the problem instead.",
        );
      } else {
        setCameraError(
          "Could not start camera preview. Upload an image of the problem instead.",
        );
      }
    }
  }

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    stopStream();
    setCaptured(canvas.toDataURL("image/png"));
    setSel(DEFAULT_BOX);
    setPhase("crop");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      setOcrError("Choose an image file under 12 MB.");
      return;
    }
    try {
      const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (!hasValidImageMagicBytes(header)) {
        setOcrError("Unsupported image format. Upload a PNG, JPEG, WebP, GIF, or BMP photo.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        stopStream();
        setCaptured(String(reader.result));
        setSel(DEFAULT_BOX);
        setOcrError(null);
        setPhase("crop");
      };
      reader.readAsDataURL(file);
    } catch {
      setOcrError("Could not read that image file.");
    }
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

  function nudgeCrop(dx: number, dy: number, dw = 0, dh = 0) {
    const bounds = overlayRef.current?.getBoundingClientRect();
    const maxW = bounds?.width || 360;
    const maxH = bounds?.height || 260;
    setSel((prev) => {
      const cur = prev ?? DEFAULT_BOX;
      const w = Math.max(24, Math.min(maxW, cur.w + dw));
      const h = Math.max(24, Math.min(maxH, cur.h + dh));
      const x = Math.max(0, Math.min(maxW - w, cur.x + dx));
      const y = Math.max(0, Math.min(maxH - h, cur.y + dy));
      return { x, y, w, h };
    });
  }

  function selectFullImage() {
    const bounds = overlayRef.current?.getBoundingClientRect();
    setSel({
      x: 4,
      y: 4,
      w: Math.max(40, (bounds?.width || 320) - 8),
      h: Math.max(40, (bounds?.height || 220) - 8),
    });
  }

  async function readSelection() {
    const img = imgRef.current;
    if (!img || !captured || !sel || sel.w < 8 || sel.h < 8) {
      setOcrError("Select the expression area first (drag or use the crop buttons).");
      return;
    }
    setOcrError(null);
    setPhase("reading");
    try {
      const disp = img.getBoundingClientRect();
      const scaleX = img.naturalWidth / Math.max(1, disp.width);
      const scaleY = img.naturalHeight / Math.max(1, disp.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sel.w * scaleX));
      canvas.height = Math.max(1, Math.round(sel.h * scaleY));
      canvas
        .getContext("2d")!
        .drawImage(
          img,
          sel.x * scaleX,
          sel.y * scaleY,
          canvas.width,
          canvas.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );

      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(canvas, "eng");
      const text = (result.data.text ?? "").replace(/\s+/g, " ").trim();
      if (!text) {
        setOcrError("No text detected in that selection — adjust the box or upload a clearer photo.");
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
      className="fixed inset-0 z-modal flex flex-col bg-black/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Scan a math problem on device"
    >
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <p className="text-sm font-semibold">
          {phase === "consent" && "On-device math scanner"}
          {phase === "camera" && "Take a photo of the problem"}
          {phase === "crop" && "Select the problem region"}
          {phase === "reading" && "Reading the problem on your device…"}
          {phase === "confirm" && "Review & edit OCR text"}
        </p>
        <button
          type="button"
          onClick={() => {
            stopStream();
            onClose();
          }}
          aria-label="Close scanner"
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center overflow-auto px-4 pb-6">
        {phase === "consent" && (
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#12131f] p-6 text-white">
            <h2 className="text-base font-bold">Why camera access is requested</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              {COPY.calculator.cameraNotice} Images stay completely private in this tab and are
              cleared as soon as the scanner closes.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void requestCamera()}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#8b9e7d] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#75876a]"
              >
                <Camera size={16} />
                Allow &amp; open camera
              </button>
              <label className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-sm font-medium text-white transition-colors hover:bg-white/10">
                <Upload size={16} />
                Upload an image instead
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
        )}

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
              <p role="alert" className="mt-4 text-center text-sm text-[#E8A9A9]">
                {cameraError}
              </p>
            ) : (
              <button
                type="button"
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
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className="relative touch-none select-none overflow-hidden rounded-2xl border border-white/15"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={imgRef} src={captured} alt="Captured problem" className="block w-full" />
              {sel && (
                <div
                  className="pointer-events-none absolute border-2 border-[#8b9e7d] bg-[#8b9e7d]/15"
                  style={{ left: sel.x, top: sel.y, width: sel.w, height: sel.h }}
                />
              )}
            </div>

            {phase === "crop" && (
              <div className="mt-3 rounded-xl border border-white/15 bg-white/5 p-3 text-xs text-white">
                <p className="mb-2 flex items-center gap-1.5 text-white/75">
                  <Move size={13} /> Drag or nudge box by keyboard/touch:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => nudgeCrop(-12, 0)} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Left</button>
                  <button type="button" onClick={() => nudgeCrop(12, 0)} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Right</button>
                  <button type="button" onClick={() => nudgeCrop(0, -12)} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Up</button>
                  <button type="button" onClick={() => nudgeCrop(0, 12)} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Down</button>
                  <button type="button" onClick={() => nudgeCrop(0, 0, 20, 0)} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Wider</button>
                  <button type="button" onClick={() => nudgeCrop(0, 0, -20, 0)} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Narrower</button>
                  <button type="button" onClick={() => nudgeCrop(0, 0, 0, 20)} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Taller</button>
                  <button type="button" onClick={selectFullImage} className="rounded bg-white/15 px-2.5 py-1 hover:bg-white/25">Full image</button>
                </div>
              </div>
            )}

            {ocrError && <p role="alert" className="mt-3 text-center text-sm text-[#E8A9A9]">{ocrError}</p>}
            {phase === "crop" ? (
              <div className="mt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCaptured(null);
                    setPhase("consent");
                  }}
                  className="flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-sm text-white hover:bg-white/10"
                >
                  <RefreshCcw size={15} />
                  Start over
                </button>
                <button
                  type="button"
                  onClick={() => void readSelection()}
                  className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black hover:bg-white/90"
                >
                  Read selection
                </button>
              </div>
            ) : (
              <p role="status" className="mt-4 text-center text-sm text-white/80">
                Running on-device OCR…
              </p>
            )}
          </div>
        )}

        {phase === "confirm" && (
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#12131f] p-5 text-white">
            <label htmlFor="ocr-confirm-input" className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7dd3ff]">
              Detected math text (editable)
            </label>
            <textarea
              id="ocr-confirm-input"
              value={detected}
              onChange={(e) => setDetected(e.target.value)}
              rows={2}
              maxLength={300}
              className="mt-2 w-full rounded-xl border border-white/20 bg-black/40 p-3 font-mono text-base text-white focus:border-[#8b9e7d] focus:outline-none"
            />
            <p className="mt-2 text-xs leading-relaxed text-white/70">
              Processed on your device. Correct any misread symbols above before solving.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                disabled={!detected.trim()}
                onClick={() => onConfirm(detected.trim())}
                className="flex-1 rounded-full bg-[#8b9e7d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#75876a] disabled:opacity-45"
              >
                Solve now
              </button>
              <button
                type="button"
                onClick={() => onEdit(detected)}
                className="flex-1 rounded-full border border-white/25 px-4 py-2.5 text-sm text-white hover:bg-white/10"
              >
                Insert in input
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
