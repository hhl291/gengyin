# 梗印

在浏览器里做表情包：选一张图或上传自己的照片，写上可拖动的顶部和底部文字，调整字号和描边，然后导出图片。

手机和电脑都能直接用。

## 可以做什么

- 从内置模板里选图，或上传自己的图片
- 编辑上方、下方文字，在画面上按住拖动
- 调整字号、描边粗细、字体和字色
- 套用经典布局：顶底、独白、海报、细边、底部字幕条
- 一键重置样式，或下载成 PNG（手机上会打开系统分享，方便存到相册）

## 本地运行

需要 Node.js 22。

```bash
npm install
npm run dev
```

浏览器打开 [http://localhost:8080](http://localhost:8080)。

```bash
npm run typecheck
npm run build
```

## 技术

React、TanStack Start、Vite、Tailwind CSS。文字是画在画布上的，预览和导出用同一套排版。
