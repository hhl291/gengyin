import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { clsx, type ClassValue } from "clsx";
import { AlignCenter, Download, RotateCcw, Upload } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { ensureMemeFonts, layoutMeme, renderMeme, type MemeModel, type TextBox } from "@/lib/meme/draw";
import {
  FONTS,
  INKS,
  LAYOUTS,
  TEMPLATES,
  inkById,
  type FontId,
  type InkId,
  type Layout,
  type Point,
  type Template,
} from "@/lib/meme/presets";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type LoadedImage = {
  element: HTMLImageElement;
  width: number;
  height: number;
};

const classic = LAYOUTS[0];
const starter = TEMPLATES[0];

function clampPoint(point: Point): Point {
  return {
    x: Math.min(0.94, Math.max(0.06, point.x)),
    y: Math.min(0.94, Math.max(0.06, point.y)),
  };
}

export function MemeStudio() {
  const [templateId, setTemplateId] = useState(starter.id);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [topText, setTopText] = useState(starter.top);
  const [bottomText, setBottomText] = useState(starter.bottom);
  const [top, setTop] = useState<Point>({ ...classic.top });
  const [bottom, setBottom] = useState<Point>({ ...classic.bottom });
  const [showTop, setShowTop] = useState(classic.showTop);
  const [showBottom, setShowBottom] = useState(classic.showBottom);
  const [fontScale, setFontScale] = useState(classic.fontScale);
  const [strokeScale, setStrokeScale] = useState(classic.strokeScale);
  const [uppercase, setUppercase] = useState(classic.uppercase);
  const [captionBar, setCaptionBar] = useState(classic.captionBar);
  const [fontId, setFontId] = useState<FontId>("impact");
  const [inkId, setInkId] = useState<InkId>("paper");
  const [layoutId, setLayoutId] = useState(classic.id);
  const [imageToken, setImageToken] = useState(0);
  const [imageError, setImageError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<LoadedImage | null>(null);
  const uploadRef = useRef<string | null>(null);
  const boxesRef = useRef<TextBox[]>([]);
  const metricsRef = useRef({ totalHeight: 1, imageHeight: 1 });
  const dragRef = useRef<{ id: "top" | "bottom"; ox: number; oy: number } | null>(null);
  const topRef = useRef(top);
  const bottomRef = useRef(bottom);
  const captionRef = useRef(captionBar);
  const modelRef = useRef<MemeModel>(null as unknown as MemeModel);

  const ink = inkById(inkId);
  const src = uploadUrl ?? TEMPLATES.find((item) => item.id === templateId)?.src ?? starter.src;

  const model = useMemo<MemeModel>(
    () => ({
      topText,
      bottomText,
      top,
      bottom,
      showTop,
      showBottom,
      fontScale,
      strokeScale,
      fill: ink.fill,
      stroke: ink.stroke,
      font: fontId,
      uppercase,
      captionBar,
    }),
    [
      topText,
      bottomText,
      top,
      bottom,
      showTop,
      showBottom,
      fontScale,
      strokeScale,
      ink.fill,
      ink.stroke,
      fontId,
      uppercase,
      captionBar,
    ],
  );

  modelRef.current = model;
  topRef.current = top;
  bottomRef.current = bottom;
  captionRef.current = captionBar;

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const image = imageRef.current;
    if (!canvas || !stage || !image) return;
    const current = modelRef.current;
    const metrics = layoutMeme(image.width, image.height, current);
    const style = getComputedStyle(stage);
    const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const availW = Math.max(1, stage.clientWidth - padX);
    const availH = Math.max(1, stage.clientHeight - padY);
    const aspect = metrics.totalWidth / metrics.totalHeight;
    let displayW = availW;
    let displayH = displayW / aspect;
    if (displayH > availH) {
      displayH = availH;
      displayW = displayH * aspect;
    }
    displayW = Math.max(1, Math.floor(displayW));
    displayH = Math.max(1, Math.floor(displayH));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(displayW * dpr);
    canvas.height = Math.round(displayH * dpr);
    canvas.style.width = `${displayW}px`;
    canvas.style.height = `${displayH}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(
      (dpr * displayW) / metrics.totalWidth,
      0,
      0,
      (dpr * displayH) / metrics.totalHeight,
      0,
      0,
    );
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const painted = renderMeme(ctx, image.element, image.width, image.height, current);
    boxesRef.current = painted.boxes;
    metricsRef.current = { totalHeight: painted.totalHeight, imageHeight: painted.imageHeight };
    const label = [current.topText, current.bottomText].filter(Boolean).join(" / ");
    canvas.setAttribute("aria-label", label ? `表情包预览：${label}` : "表情包预览");
  }, []);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    if (!src.startsWith("blob:")) img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
      imageRef.current = {
        element: img,
        width: Math.max(1, Math.round(img.naturalWidth * scale)),
        height: Math.max(1, Math.round(img.naturalHeight * scale)),
      };
      setImageError(null);
      setImageToken((token) => token + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      setImageError("这张图打不开，换一张试试");
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  useEffect(() => {
    let cancelled = false;
    void ensureMemeFonts(`${model.topText}\n${model.bottomText}`).then(() => {
      if (!cancelled) paint();
    });
    return () => {
      cancelled = true;
    };
  }, [model, imageToken, paint]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => paint());
    observer.observe(stage);
    return () => observer.disconnect();
  }, [paint]);

  useEffect(() => {
    return () => {
      if (uploadRef.current) URL.revokeObjectURL(uploadRef.current);
    };
  }, []);

  function pointerNorm(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  }

  function toImagePoint(norm: Point): Point {
    const metrics = metricsRef.current;
    return {
      x: norm.x,
      y: (norm.y * metrics.totalHeight) / metrics.imageHeight,
    };
  }

  function pick(norm: Point): "top" | "bottom" | null {
    const boxes = boxesRef.current;
    for (let index = boxes.length - 1; index >= 0; index -= 1) {
      const box = boxes[index];
      if (!box) continue;
      if (box.id === "bottom" && captionRef.current) continue;
      const halfW = box.w / 2;
      const halfH = box.h / 2;
      if (
        norm.x >= box.x - halfW &&
        norm.x <= box.x + halfW &&
        norm.y >= box.y - halfH &&
        norm.y <= box.y + halfH
      ) {
        return box.id;
      }
    }
    return null;
  }

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    const norm = pointerNorm(event);
    const id = pick(norm);
    if (!id) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const local = toImagePoint(norm);
    const origin = id === "top" ? topRef.current : bottomRef.current;
    dragRef.current = { id, ox: origin.x - local.x, oy: origin.y - local.y };
    event.currentTarget.style.cursor = "grabbing";
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const norm = pointerNorm(event);
    const drag = dragRef.current;
    if (!drag) {
      const id = pick(norm);
      event.currentTarget.style.cursor = id ? "grab" : "default";
      return;
    }
    event.preventDefault();
    const local = toImagePoint(norm);
    const next = clampPoint({ x: local.x + drag.ox, y: local.y + drag.oy });
    if (drag.id === "top") {
      topRef.current = next;
      modelRef.current = { ...modelRef.current, top: next };
      setTop(next);
    } else {
      bottomRef.current = next;
      modelRef.current = { ...modelRef.current, bottom: next };
      setBottom(next);
    }
    paint();
  }

  function endDrag(event: PointerEvent<HTMLCanvasElement>) {
    dragRef.current = null;
    event.currentTarget.style.cursor = "default";
  }

  function applyLayout(layout: Layout) {
    setLayoutId(layout.id);
    setTop({ ...layout.top });
    setBottom({ ...layout.bottom });
    setShowTop(layout.showTop);
    setShowBottom(layout.showBottom);
    setFontScale(layout.fontScale);
    setStrokeScale(layout.strokeScale);
    setUppercase(layout.uppercase);
    setCaptionBar(layout.captionBar);
    setStatus("");
  }

  function selectTemplate(template: Template) {
    if (uploadRef.current) URL.revokeObjectURL(uploadRef.current);
    uploadRef.current = null;
    setUploadUrl(null);
    setTemplateId(template.id);
    setTopText(template.top);
    setBottomText(template.bottom);
    setShowTop(true);
    setShowBottom(true);
    setStatus("");
  }

  function onUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("请选择图片文件");
      return;
    }
    const url = URL.createObjectURL(file);
    if (uploadRef.current) URL.revokeObjectURL(uploadRef.current);
    uploadRef.current = url;
    setUploadUrl(url);
    setShowTop(true);
    setShowBottom(true);
    setImageError(null);
    setStatus("");
  }

  async function download() {
    const image = imageRef.current;
    if (!image || busy) return;
    setBusy(true);
    setStatus("正在导出…");
    try {
      const current = modelRef.current;
      await ensureMemeFonts(`${current.topText}\n${current.bottomText}`);
      const metrics = layoutMeme(image.width, image.height, current);
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = metrics.totalWidth;
      exportCanvas.height = metrics.totalHeight;
      const ctx = exportCanvas.getContext("2d");
      if (!ctx) throw new Error("export");
      renderMeme(ctx, image.element, image.width, image.height, current);
      const blob = await new Promise<Blob | null>((resolve) => exportCanvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("blob");
      const file = new File([blob], "gengyin.png", { type: "image/png" });
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (coarse && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "梗印" });
          setStatus("已打开分享，可保存到相册");
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            setStatus("");
            return;
          }
        }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "gengyin.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      setStatus("已开始下载");
    } catch {
      setStatus("导出失败，请再试一次");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="studio">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
        <h1 className="text-lg font-semibold tracking-tight">梗印</h1>
        <p className="truncate text-sm text-muted">拖动文字，导出成图</p>
      </header>
      <div className="studio-body">
        <section className="studio-stage" aria-label="预览">
          <div ref={stageRef} className="studio-fit p-3 sm:p-6 lg:p-10">
            <canvas
              ref={canvasRef}
              className="meme-canvas block max-h-full max-w-full rounded-lg outline outline-1 outline-border"
              role="img"
              aria-label="表情包预览"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            />
          </div>
          {imageError ? (
            <p className="px-4 pb-3 text-center text-sm text-muted" role="status">
              {imageError}
            </p>
          ) : null}
        </section>
        <aside className="studio-panel">
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
            <section>
              <h2 className="mb-3 text-sm font-medium text-muted">图片</h2>
              <div className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-pressed={Boolean(uploadUrl)}
                  className="w-16 shrink-0"
                >
                  <span
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-md border bg-surface",
                      uploadUrl ? "border-fg" : "border-border",
                    )}
                  >
                    <Upload className="size-5" aria-hidden="true" />
                  </span>
                  <span className="mt-1 block truncate text-center text-xs text-subtle">上传</span>
                </button>
                {TEMPLATES.map((template) => {
                  const selected = !uploadUrl && template.id === templateId;
                  return (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => selectTemplate(template)}
                      aria-pressed={selected}
                      aria-label={template.name}
                      className="w-16 shrink-0"
                    >
                      <span
                        className={cn(
                          "block aspect-square overflow-hidden rounded-md border",
                          selected ? "border-fg" : "border-border",
                        )}
                      >
                        <img
                          src={template.src}
                          alt=""
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span className="mt-1 block truncate text-center text-xs text-subtle">
                        {template.name}
                      </span>
                    </button>
                  );
                })}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={onUpload}
                />
              </div>
            </section>

            <section className="border-t border-border pt-6">
              <h2 className="text-sm font-medium text-muted">文字</h2>
              <p className="mt-1 mb-3 text-sm text-subtle">按住画面里的文字拖动。字幕条固定在底部。</p>
              <TextField
                label="上方"
                value={topText}
                hidden={!showTop && Boolean(topText.trim())}
                onChange={(value) => {
                  setTopText(value);
                  if (!showTop) setShowTop(true);
                }}
                onCenter={() => setTop((point) => ({ ...point, x: 0.5 }))}
              />
              <div className="mt-3">
                <TextField
                  label="下方"
                  value={bottomText}
                  hidden={!showBottom && Boolean(bottomText.trim())}
                  centerDisabled={captionBar}
                  onChange={(value) => {
                    setBottomText(value);
                    if (!showBottom) setShowBottom(true);
                  }}
                  onCenter={() => setBottom((point) => ({ ...point, x: 0.5 }))}
                />
              </div>
            </section>

            <section className="border-t border-border pt-6">
              <h2 className="mb-3 text-sm font-medium text-muted">字号与描边</h2>
              <div className="flex flex-col gap-2">
                <Slider
                  label="字号"
                  value={fontScale}
                  min={0.04}
                  max={0.16}
                  step={0.002}
                  minLabel="小"
                  maxLabel="大"
                  onChange={setFontScale}
                />
                <Slider
                  label="描边"
                  value={strokeScale}
                  min={0}
                  max={0.36}
                  step={0.005}
                  minLabel="无"
                  maxLabel="粗"
                  onChange={setStrokeScale}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {FONTS.map((font) => (
                  <button
                    key={font.id}
                    type="button"
                    aria-pressed={fontId === font.id}
                    onClick={() => setFontId(font.id)}
                    className={cn(
                      "h-11 rounded-md border text-sm font-medium motion-fade transition-colors",
                      fontId === font.id
                        ? "border-fg bg-surface-2 text-fg"
                        : "border-border text-muted hover:text-fg",
                    )}
                  >
                    {font.name}
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {INKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={inkId === item.id}
                    onClick={() => setInkId(item.id)}
                    className={cn(
                      "flex h-11 items-center justify-center gap-2 rounded-md border text-sm motion-fade transition-colors",
                      inkId === item.id ? "border-fg bg-surface-2" : "border-border text-muted",
                    )}
                  >
                    <span
                      className="size-4 rounded-full border border-border"
                      style={{ backgroundColor: item.fill }}
                      aria-hidden="true"
                    />
                    <span className="sr-only">{item.name}</span>
                    <span aria-hidden="true">{item.name.slice(0, 2)}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-pressed={uppercase}
                onClick={() => setUppercase((value) => !value)}
                className="mt-2 flex h-11 w-full items-center justify-between rounded-md border border-border px-3 text-sm"
              >
                <span>英文大写</span>
                <span
                  className={cn(
                    "relative h-6 w-10 rounded-full motion-fade transition-colors",
                    uppercase ? "bg-fg" : "bg-surface-2",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 size-4 rounded-full bg-bg motion-fade transition-transform",
                      uppercase ? "left-5" : "left-1",
                    )}
                  />
                </span>
              </button>
            </section>

            <section className="border-t border-border pt-6">
              <h2 className="mb-3 text-sm font-medium text-muted">经典布局</h2>
              <div className="grid grid-cols-2 gap-2">
                {LAYOUTS.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    aria-pressed={layoutId === layout.id}
                    onClick={() => applyLayout(layout)}
                    className={cn(
                      "flex min-h-11 flex-col items-start justify-center rounded-md border px-3 py-2 text-left motion-fade transition-colors",
                      layoutId === layout.id ? "border-fg bg-surface-2" : "border-border hover:border-muted",
                    )}
                  >
                    <span className="text-sm font-medium">{layout.name}</span>
                    <span className="text-xs text-subtle">{layout.detail}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
          <div className="safe-pad border-t border-border px-4 pt-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => applyLayout(classic)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-fg hover:bg-surface"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                重置
              </button>
              <button
                type="button"
                onClick={() => void download()}
                disabled={busy || imageToken === 0}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-accent text-sm font-semibold text-accent-fg disabled:opacity-40"
              >
                <Download className="size-4" aria-hidden="true" />
                下载图片
              </button>
            </div>
            <p className="mt-2 min-h-5 text-sm text-subtle" role="status">
              {status}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  hidden,
  centerDisabled,
  onChange,
  onCenter,
}: {
  label: string;
  value: string;
  hidden: boolean;
  centerDisabled?: boolean;
  onChange: (value: string) => void;
  onCenter: () => void;
}) {
  const id = label === "上方" ? "meme-top" : "meme-bottom";
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <button
          type="button"
          onClick={onCenter}
          disabled={centerDisabled}
          className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs text-muted disabled:opacity-40"
        >
          <AlignCenter className="size-3.5" aria-hidden="true" />
          水平居中
        </button>
      </div>
      <textarea
        id={id}
        value={value}
        rows={2}
        maxLength={100}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label === "上方" ? "上方这句" : "下方这句"}
        className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-base text-fg outline-none placeholder:text-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
      />
      {hidden ? <p className="mt-1 text-xs text-subtle">此布局已隐藏，编辑后会重新显示。</p> : null}
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  minLabel,
  maxLabel,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  minLabel: string;
  maxLabel: string;
  onChange: (value: number) => void;
}) {
  const shown = Math.round(value * 100);
  return (
    <label className="block">
      <span className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted">{shown}</span>
      </span>
      <input
        className="slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={String(shown)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="flex justify-between text-xs text-subtle">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </span>
    </label>
  );
}
