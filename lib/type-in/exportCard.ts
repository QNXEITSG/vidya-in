import { type InkSegment, segmentInkText } from "./ink";
import {
  FONTS,
  getInkHex,
  getPaperBg,
  LINE_HEIGHT_PX,
  PAGE_PADDING_X,
  resolveCanvasFontFamily,
} from "./theme";
import type { Note, Settings } from "./types";

const LOGICAL_WIDTH = 430;
const MIN_LOGICAL_HEIGHT = 600;
const EXPORT_SCALE = 2;
const TOP_PADDING = 52;
const BOTTOM_PADDING = 72;

interface WrappedLine {
  segments: InkSegment[];
}

function getGraphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const SegmenterCtor = (
        Intl as unknown as {
          Segmenter: new (
            locale?: string,
            options?: { granularity: "grapheme" },
          ) => { segment(input: string): Iterable<{ segment: string }> };
        }
      ).Segmenter;
      const seg = new SegmenterCtor(undefined, { granularity: "grapheme" });
      return Array.from(seg.segment(text), (s) => s.segment);
    } catch {
      // Fallback below
    }
  }
  return Array.from(text);
}

function wrapParagraph(
  ctx: CanvasRenderingContext2D,
  paragraph: string,
  maxWidth: number,
): string[] {
  if (paragraph.length === 0) return [""];

  const tokens = paragraph.match(/\S+|\s+/g) ?? [paragraph];
  const lines: string[] = [];
  let current = "";

  for (const token of tokens) {
    const candidate = current + token;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current.length > 0) {
      lines.push(current);
      current = "";
      if (/^\s+$/.test(token)) {
        continue;
      }
    }

    if (ctx.measureText(token).width <= maxWidth) {
      current = token;
    } else {
      const graphemes = getGraphemes(token);
      for (const g of graphemes) {
        if (
          current.length > 0 &&
          ctx.measureText(current + g).width > maxWidth
        ) {
          lines.push(current);
          current = g;
        } else {
          current += g;
        }
      }
    }
  }

  if (current.length > 0 || lines.length === 0) {
    lines.push(current);
  }

  return lines;
}

function drawStampedEmoji(
  ctx: CanvasRenderingContext2D,
  emoji: string,
  x: number,
  baselineY: number,
  fontStr: string,
  width: number,
): void {
  const pad = 8;
  const boxW = Math.max(24, Math.ceil(width + pad * 2));
  const boxH = Math.ceil(LINE_HEIGHT_PX * 1.4);

  const scratch = document.createElement("canvas");
  scratch.width = boxW * EXPORT_SCALE;
  scratch.height = boxH * EXPORT_SCALE;

  const sctx = scratch.getContext("2d");
  if (!sctx) {
    ctx.fillText(emoji, x, baselineY);
    return;
  }

  sctx.scale(EXPORT_SCALE, EXPORT_SCALE);
  sctx.font = fontStr;
  sctx.textBaseline = "alphabetic";
  const drawBaseline = Math.round(boxH * 0.72);
  sctx.fillText(emoji, pad, drawBaseline);

  const img = sctx.getImageData(0, 0, scratch.width, scratch.height);
  const data = img.data;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    const rGray = r * 0.45 + lum * 0.55;
    const gGray = g * 0.45 + lum * 0.55;
    const bGray = b * 0.45 + lum * 0.55;

    data[i] = Math.min(255, Math.max(0, Math.round((rGray - 128) * 1.1 + 128)));
    data[i + 1] = Math.min(
      255,
      Math.max(0, Math.round((gGray - 128) * 1.1 + 128)),
    );
    data[i + 2] = Math.min(
      255,
      Math.max(0, Math.round((bGray - 128) * 1.1 + 128)),
    );
    data[i + 3] = Math.round(a * 0.85);
  }

  sctx.putImageData(img, 0, 0);
  ctx.drawImage(
    scratch,
    0,
    0,
    scratch.width,
    scratch.height,
    x - pad,
    baselineY - drawBaseline,
    boxW,
    boxH,
  );
}

function renderLines(
  ctx: CanvasRenderingContext2D,
  lines: WrappedLine[],
  fontStr: string,
  inkHex: string,
): void {
  ctx.font = fontStr;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = inkHex;

  const baselineOffset = 21;

  lines.forEach((line, lineIdx) => {
    let cursorX = PAGE_PADDING_X;
    const baselineY = TOP_PADDING + lineIdx * LINE_HEIGHT_PX + baselineOffset;

    for (const seg of line.segments) {
      if (!seg.value) continue;
      const segWidth = ctx.measureText(seg.value).width;
      if (seg.isEmoji) {
        drawStampedEmoji(ctx, seg.value, cursorX, baselineY, fontStr, segWidth);
      } else {
        ctx.fillStyle = inkHex;
        ctx.fillText(seg.value, cursorX, baselineY);
      }
      cursorX += segWidth;
    }
  });
}

function drawPaperGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const tile = document.createElement("canvas");
  const tileSize = 128;
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext("2d");
  if (!tctx) return;

  const img = tctx.createImageData(tileSize, tileSize);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const shade = Math.random() > 0.5 ? 255 : 0;
    d[i] = shade;
    d[i + 1] = shade;
    d[i + 2] = shade;
    d[i + 3] = Math.floor(Math.random() * 18);
  }
  tctx.putImageData(img, 0, 0);

  const pattern = ctx.createPattern(tile, "repeat");
  if (!pattern) return;
  ctx.save();
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawLampSpotlight(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  lines: WrappedLine[],
  fontStr: string,
  beamInkHex: string,
): void {
  const originX = width * 0.5;
  const originY = height - 28;
  const beamSpanY = height + 40;
  const halfAngle = (17.5 * Math.PI) / 180;
  const halfWidthAtTop = Math.tan(halfAngle) * beamSpanY;

  const vignette = ctx.createRadialGradient(
    originX,
    height * 0.48,
    width * 0.2,
    originX,
    height * 0.48,
    Math.max(width, height) * 0.78,
  );
  vignette.addColorStop(0, "rgba(13, 11, 15, 0)");
  vignette.addColorStop(0.65, "rgba(13, 11, 15, 0.16)");
  vignette.addColorStop(1, "rgba(13, 11, 15, 0.44)");
  ctx.save();
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = width * EXPORT_SCALE;
  glowCanvas.height = height * EXPORT_SCALE;
  const gctx = glowCanvas.getContext("2d");
  if (gctx) {
    gctx.scale(EXPORT_SCALE, EXPORT_SCALE);
    gctx.save();
    gctx.filter = "blur(26px)";
    gctx.beginPath();
    gctx.moveTo(originX - 18, originY);
    gctx.lineTo(originX - halfWidthAtTop, -40);
    gctx.lineTo(originX + halfWidthAtTop, -40);
    gctx.lineTo(originX + 18, originY);
    gctx.closePath();

    const coneGrad = gctx.createLinearGradient(originX, originY, originX, 0);
    coneGrad.addColorStop(0, "rgba(255, 244, 224, 0.24)");
    coneGrad.addColorStop(0.45, "rgba(255, 240, 220, 0.14)");
    coneGrad.addColorStop(1, "rgba(255, 236, 214, 0.04)");
    gctx.fillStyle = coneGrad;
    gctx.fill();
    gctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(
      glowCanvas,
      0,
      0,
      glowCanvas.width,
      glowCanvas.height,
      0,
      0,
      width,
      height,
    );
    ctx.restore();
  }

  const textLayer = document.createElement("canvas");
  textLayer.width = width * EXPORT_SCALE;
  textLayer.height = height * EXPORT_SCALE;
  const tctx = textLayer.getContext("2d");
  if (tctx) {
    tctx.scale(EXPORT_SCALE, EXPORT_SCALE);
    renderLines(tctx, lines, fontStr, beamInkHex);

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = width * EXPORT_SCALE;
    maskCanvas.height = height * EXPORT_SCALE;
    const mctx = maskCanvas.getContext("2d");
    if (mctx) {
      mctx.scale(EXPORT_SCALE, EXPORT_SCALE);
      mctx.filter = "blur(22px)";
      mctx.beginPath();
      mctx.moveTo(originX - 20, originY);
      mctx.lineTo(originX - halfWidthAtTop, -40);
      mctx.lineTo(originX + halfWidthAtTop, -40);
      mctx.lineTo(originX + 20, originY);
      mctx.closePath();
      mctx.fillStyle = "rgba(255,255,255,0.92)";
      mctx.fill();

      tctx.globalCompositeOperation = "destination-in";
      tctx.drawImage(
        maskCanvas,
        0,
        0,
        maskCanvas.width,
        maskCanvas.height,
        0,
        0,
        width,
        height,
      );

      ctx.drawImage(
        textLayer,
        0,
        0,
        textLayer.width,
        textLayer.height,
        0,
        0,
        width,
        height,
      );
    }
  }
}

export function sanitizeExportFilename(text: string): string {
  const cleaned = (text || "")
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${cleaned || "type-in-note"}.jpg`;
}

export function formatExportFilename(noteText = ""): string {
  return sanitizeExportFilename(noteText);
}

export async function renderNoteCardBlob(
  note: Note,
  settings: Settings,
  onProgress?: (pct: number) => void,
): Promise<Blob> {
  onProgress?.(10);
  const fontSpec = FONTS[note.font];
  const resolvedFamily = resolveCanvasFontFamily(note.font);
  const fontStr = `${fontSpec.weight} ${fontSpec.sizePx}px ${resolvedFamily}`;

  if (typeof document !== "undefined" && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load(`${fontSpec.weight} ${fontSpec.sizePx}px ${resolvedFamily}`),
        document.fonts.ready,
      ]);
    } catch {
      // Proceed with fallback metrics if font loader fails offline
    }
  }

  onProgress?.(30);
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) {
    throw new Error("Canvas 2D context unavailable");
  }
  mctx.font = fontStr;

  const maxTextWidth = LOGICAL_WIDTH - PAGE_PADDING_X * 2;
  const paragraphs = note.text.split("\n");
  const wrappedLines: WrappedLine[] = [];

  for (let pi = 0; pi < paragraphs.length; pi += 1) {
    const visualLines = wrapParagraph(mctx, paragraphs[pi], maxTextWidth);
    for (const lineStr of visualLines) {
      wrappedLines.push({ segments: segmentInkText(lineStr) });
    }
    if (pi > 0 && pi % 40 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress?.(60);
  const contentHeight =
    TOP_PADDING + Math.max(1, wrappedLines.length) * LINE_HEIGHT_PX + BOTTOM_PADDING;
  const logicalHeight = Math.max(MIN_LOGICAL_HEIGHT, contentHeight);

  const canvas = document.createElement("canvas");
  canvas.width = LOGICAL_WIDTH * EXPORT_SCALE;
  canvas.height = logicalHeight * EXPORT_SCALE;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);

  ctx.fillStyle = getPaperBg(note.paper, settings.lamp);
  ctx.fillRect(0, 0, LOGICAL_WIDTH, logicalHeight);

  renderLines(
    ctx,
    wrappedLines,
    fontStr,
    getInkHex(note.ink, settings.lamp, false),
  );

  if (settings.lamp) {
    drawLampSpotlight(
      ctx,
      LOGICAL_WIDTH,
      logicalHeight,
      wrappedLines,
      fontStr,
      getInkHex(note.ink, true, true),
    );
  }

  if (settings.grain) {
    drawPaperGrain(ctx, LOGICAL_WIDTH, logicalHeight);
  }

  onProgress?.(85);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        onProgress?.(100);
        if (blob) resolve(blob);
        else reject(new Error("Failed to encode JPG"));
      },
      "image/jpeg",
      0.95,
    );
  });
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadNoteCard(
  note: Note,
  settings: Settings,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const blob = await renderNoteCardBlob(note, settings, onProgress);
  const filename = formatExportFilename(note.title || note.text);
  triggerBrowserDownload(blob, filename);
  return filename;
}

export async function shareNoteCard(
  note: Note,
  settings: Settings,
  onProgress?: (pct: number) => void,
): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await renderNoteCardBlob(note, settings, onProgress);
  const filename = formatExportFilename(note.title || note.text);
  const file = new File([blob], filename, { type: "image/jpeg" });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === "function") {
    const canShareFile =
      typeof nav.canShare === "function" ? nav.canShare({ files: [file] }) : true;
    if (canShareFile) {
      try {
        await nav.share({
          files: [file],
          title: "TYPE.IN",
        });
        return "shared";
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return "cancelled";
        }
      }
    }
  }

  triggerBrowserDownload(blob, filename);
  return "downloaded";
}
