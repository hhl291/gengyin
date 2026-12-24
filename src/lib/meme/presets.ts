export type FontId = "impact" | "sticker";

export type InkId = "paper" | "ink" | "acid";

export type Point = { x: number; y: number };

export type Template = {
  id: string;
  src: string;
  name: string;
  top: string;
  bottom: string;
};

export type Layout = {
  id: string;
  name: string;
  detail: string;
  top: Point;
  bottom: Point;
  showTop: boolean;
  showBottom: boolean;
  fontScale: number;
  strokeScale: number;
  uppercase: boolean;
  captionBar: boolean;
};

export type Ink = {
  id: InkId;
  name: string;
  fill: string;
  stroke: string;
};

export const TEMPLATES: readonly Template[] = [
  {
    id: "cat",
    src: "/memes/cat.jpg",
    name: "震惊猫",
    top: "当我打开周一的日程",
    bottom: "已经在想周五的借口",
  },
  {
    id: "dog",
    src: "/memes/dog.jpg",
    name: "斜眼狗",
    top: "你说这个需求很小",
    bottom: "然后甩来四十页文档",
  },
  {
    id: "raccoon",
    src: "/memes/raccoon.jpg",
    name: "得意浣熊",
    top: "计划是十一点睡",
    bottom: "现实是又刷到两点",
  },
  {
    id: "frog",
    src: "/memes/frog.jpg",
    name: "审视蛙",
    top: "同事：在吗",
    bottom: "我：已读，正在蒸发",
  },
  {
    id: "desk",
    src: "/memes/desk.jpg",
    name: "深夜工位",
    top: "只改一行代码",
    bottom: "保存之前先深呼吸",
  },
  {
    id: "llama",
    src: "/memes/llama.jpg",
    name: "尖叫羊驼",
    top: "群里突然@所有人",
    bottom: "心跳也跟着@所有人",
  },
];

export const LAYOUTS: readonly Layout[] = [
  {
    id: "classic",
    name: "经典顶底",
    detail: "上下各一句，粗描边",
    top: { x: 0.5, y: 0.11 },
    bottom: { x: 0.5, y: 0.89 },
    showTop: true,
    showBottom: true,
    fontScale: 0.078,
    strokeScale: 0.18,
    uppercase: true,
    captionBar: false,
  },
  {
    id: "top",
    name: "顶部独白",
    detail: "只留上方一句",
    top: { x: 0.5, y: 0.13 },
    bottom: { x: 0.5, y: 0.88 },
    showTop: true,
    showBottom: false,
    fontScale: 0.092,
    strokeScale: 0.16,
    uppercase: true,
    captionBar: false,
  },
  {
    id: "bottom",
    name: "底部吐槽",
    detail: "只留下方一句",
    top: { x: 0.5, y: 0.12 },
    bottom: { x: 0.5, y: 0.87 },
    showTop: false,
    showBottom: true,
    fontScale: 0.086,
    strokeScale: 0.16,
    uppercase: true,
    captionBar: false,
  },
  {
    id: "poster",
    name: "巨字海报",
    detail: "字压在画面中部",
    top: { x: 0.5, y: 0.3 },
    bottom: { x: 0.5, y: 0.7 },
    showTop: true,
    showBottom: true,
    fontScale: 0.118,
    strokeScale: 0.14,
    uppercase: true,
    captionBar: false,
  },
  {
    id: "thin",
    name: "轻描细边",
    detail: "小字，细轮廓",
    top: { x: 0.5, y: 0.1 },
    bottom: { x: 0.5, y: 0.9 },
    showTop: true,
    showBottom: true,
    fontScale: 0.056,
    strokeScale: 0.07,
    uppercase: false,
    captionBar: false,
  },
  {
    id: "caption",
    name: "底部字幕",
    detail: "下方改成字幕条",
    top: { x: 0.5, y: 0.11 },
    bottom: { x: 0.5, y: 0.9 },
    showTop: true,
    showBottom: true,
    fontScale: 0.062,
    strokeScale: 0.14,
    uppercase: false,
    captionBar: true,
  },
];

export const INKS: readonly Ink[] = [
  { id: "paper", name: "白字黑边", fill: "#ffffff", stroke: "#111111" },
  { id: "ink", name: "黑字白边", fill: "#161616", stroke: "#ffffff" },
  { id: "acid", name: "黄字黑边", fill: "#ffe14d", stroke: "#111111" },
];

export const FONTS: readonly { id: FontId; name: string }[] = [
  { id: "impact", name: "冲击体" },
  { id: "sticker", name: "圆体" },
];

export function inkById(id: InkId): Ink {
  return INKS.find((ink) => ink.id === id) ?? INKS[0];
}
