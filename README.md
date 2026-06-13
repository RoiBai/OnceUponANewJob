# 反派再就业事务所

中文 web game demo：低像素横向防线小游戏。第一关帮助“大灰狼”通过“森林便民热线接线员”试岗。

## 运行

```bash
npm install
npm run dev
```

本地地址：

```text
http://localhost:5173/
```

`npm run dev` 会同时启动：

- Vite 前端：`http://localhost:5173/`
- AI 代理服务：`http://localhost:8787/`

## AI 配置

`.env` 中已支持两层 AI：

1. PlayKit：优先使用 `VITE_PLAYKIT_GAME_ID` 和 `VITE_PLAYKIT_DEVELOPER_TOKEN`
2. NewAPI：PlayKit 不通时走后端代理 `/api/ai/chat`

如果两边都失败，游戏会 fallback 到 `src/data/mockLevel.ts`，保证 demo 直接可运行。

## 主要结构

```text
src/App.tsx
src/components/
src/data/mockLevel.ts
src/data/assetsPrompts.ts
src/services/aiService.ts
server/index.mjs
```

`src/data/assetsPrompts.ts` 集中管理所有像素素材生成 prompt，之后可接图片生成 API 替换 CSS 占位 sprite。
