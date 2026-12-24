import type { FontId, Point } from "@/lib/meme/presets";

export type MemeModel = {
  topText: string;
  bottomText: string;
  top: Point;
  bottom: Point;
  showTop: boolean;
  showBottom: boolean;
  fontScale: number;
  strokeScale: number;
  fill: string;
  stroke: string;
  font: FontId;
  uppercase: boolean;
  captionBar: boolean;
};

export type TextBox = {
  id: "top" | "bottom";
  x: number;
  y: number;
  w: number;
  h: number;
};

export type MemeMetrics = {
  totalWidth: number;
  totalHeight: number;
  imageHeight: number;
  barHeight: number;
  boxes: TextBox[];
};

const LINE_HEIGHT: Record<FontId, number> = {
  impact: 1.14,
  sticker: 1.28,
};

let measureCtx: CanvasRenderingContext2D | null = null;

function measureContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!measureCtx) {
    const canvas = document.createElement("canvas");
    measureCtx = canvas.getContext("2d");
  }
  return measureCtx;
}

export function applyMemeFont(ctx: CanvasRenderingContext2D, px: number, font: FontId) {
  const size = Math.max(8, Math.round(px));
  if (font === "impact") {
    ctx.font = `900 ${size}px Anton, "Noto Sans SC", sans-serif`;
  } else {
    ctx.font = `400 ${size}px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif`;
  }
}

function prepare(text: string, uppercase: boolean): string {
  const next = uppercase ? text.toLocaleUpperCase("en-US") : text;
  return next.trim() ? next : "";
}

function splitUnits(text: string): string[] {
  const units: string[] = [];
  let word = "";
  const flush = () => {
    if (word) {
      units.push(word);
      word = "";
    }
  };
  for (const ch of text) {
    if (/\s/.test(ch)) {
      flush();
      units.push(ch);
    } else if (/[A-Za-z0-9'’-]/u.test(ch)) {
      word += ch;
    } else {
      flush();
      units.push(ch);
    }
  }
  flush();
  return units;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n")) {
    const units = splitUnits(para);
    let line = "";
    for (const unit of units) {
      if (unit.trim() === "" && line === "") continue;
      const trial = line + unit;
      if (line !== "" && ctx.measureText(trial).width > maxWidth) {
        lines.push(line.replace(/\s+$/g, ""));
        line = unit.trimStart();
      } else {
        line = trial;
      }
    }
    lines.push(line.replace(/\s+$/g, ""));
  }
  return lines;
}

function blockSize(ctx: CanvasRenderingContext2D, lines: string[], fontPx: number, lineHeight: number) {
  const linePx = fontPx * lineHeight;
  let width = 0;
  for (const line of lines) width = Math.max(width, ctx.measureText(line).width);
  return { width, height: Math.max(lines.length, 1) * linePx, linePx };
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  centerX: number,
  centerY: number,
  fontPx: number,
  linePx: number,
  fill: string,
  stroke: string,
  strokePx: number,
) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  const blockH = lines.length * linePx;
  let y = centerY - blockH / 2 + linePx / 2;
  for (const line of lines) {
    if (strokePx > 0.5 && line) {
      ctx.lineWidth = strokePx;
      ctx.strokeStyle = stroke;
      ctx.strokeText(line, centerX, y);
    }
    if (line) {
      ctx.fillStyle = fill;
      ctx.fillText(line, centerX, y);
    }
    y += linePx;
  }
}

export function layoutMeme(imageWidth: number, imageHeight: number, model: MemeModel): MemeMetrics {
  const ctx = measureContext();
  const fontPx = Math.max(12, imageWidth * model.fontScale);
  const lineHeight = LINE_HEIGHT[model.font];
  const maxWidth = imageWidth * 0.9;
  if (ctx) applyMemeFont(ctx, fontPx, model.font);

  const topSource = model.showTop ? prepare(model.topText, model.uppercase) : "";
  const bottomSource = model.showBottom ? prepare(model.bottomText, model.uppercase) : "";
  const topLines = ctx && topSource ? wrapLines(ctx, topSource, maxWidth) : [];
  const bottomLines = ctx && bottomSource ? wrapLines(ctx, bottomSource, maxWidth) : [];

  const topSize = ctx && topLines.length ? blockSize(ctx, topLines, fontPx, lineHeight) : null;
  const bottomSize =
    ctx && bottomLines.length ? blockSize(ctx, bottomLines, fontPx, lineHeight) : null;

  const barHeight =
    model.captionBar && bottomSize ? bottomSize.height + fontPx * 1.1 : 0;
  const totalWidth = imageWidth;
  const totalHeight = imageHeight + barHeight;
  const boxes: TextBox[] = [];

  if (topSize) {
    boxes.push({
      id: "top",
      x: model.top.x,
      y: (model.top.y * imageHeight) / totalHeight,
      w: Math.max(topSize.width + fontPx * 0.5, fontPx * 2) / totalWidth,
      h: Math.max(topSize.height + fontPx * 0.45, fontPx * 1.25) / totalHeight,
    });
  }

  if (bottomSize && !model.captionBar) {
    boxes.push({
      id: "bottom",
      x: model.bottom.x,
      y: (model.bottom.y * imageHeight) / totalHeight,
      w: Math.max(bottomSize.width + fontPx * 0.5, fontPx * 2) / totalWidth,
      h: Math.max(bottomSize.height + fontPx * 0.45, fontPx * 1.25) / totalHeight,
    });
  }

  return { totalWidth, totalHeight, imageHeight, barHeight, boxes };
}

export function renderMeme(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  imageWidth: number,
  imageHeight: number,
  model: MemeModel,
): MemeMetrics {
  const metrics = layoutMeme(imageWidth, imageHeight, model);
  const fontPx = Math.max(12, imageWidth * model.fontScale);
  const lineHeight = LINE_HEIGHT[model.font];
  const maxWidth = imageWidth * 0.9;
  const strokePx = fontPx * model.strokeScale;
  applyMemeFont(ctx, fontPx, model.font);

  ctx.drawImage(image, 0, 0, imageWidth, imageHeight);

  const topSource = model.showTop ? prepare(model.topText, model.uppercase) : "";
  if (topSource) {
    const lines = wrapLines(ctx, topSource, maxWidth);
    const size = blockSize(ctx, lines, fontPx, lineHeight);
    drawLines(
      ctx,
      lines,
      model.top.x * imageWidth,
      model.top.y * imageHeight,
      fontPx,
      size.linePx,
      model.fill,
      model.stroke,
      strokePx,
    );
  }

  const bottomSource = model.showBottom ? prepare(model.bottomText, model.uppercase) : "";
  if (bottomSource) {
    const lines = wrapLines(ctx, bottomSource, maxWidth);
    const size = blockSize(ctx, lines, fontPx, lineHeight);
    if (model.captionBar && metrics.barHeight > 0) {
      ctx.fillStyle = model.stroke;
      ctx.fillRect(0, imageHeight, imageWidth, metrics.barHeight);
      drawLines(
        ctx,
        lines,
        imageWidth / 2,
        imageHeight + metrics.barHeight / 2,
        fontPx,
        size.linePx,
        model.fill,
        model.stroke,
        0,
      );
    } else {
      drawLines(
        ctx,
        lines,
        model.bottom.x * imageWidth,
        model.bottom.y * imageHeight,
        fontPx,
        size.linePx,
        model.fill,
        model.stroke,
        strokePx,
      );
    }
  }

  return metrics;
}

export async function ensureMemeFonts(sample: string) {
  if (typeof document === "undefined" || !document.fonts) return;
  const text = sample || "梗印 Ag";
  const loads = [
    document.fonts.load('900 64px Anton', text),
    document.fonts.load('900 64px "Noto Sans SC"', text),
    document.fonts.load('400 64px "ZCOOL KuaiLe"', text),
  ];
  await Promise.race([
    Promise.all(loads),
    new Promise((resolve) => setTimeout(resolve, 1800)),
  ]);
}
