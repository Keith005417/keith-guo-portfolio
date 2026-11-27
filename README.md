# Keith Guo 个人网站｜全新设计与管理系统

本工程以 btay.ca 的完整页面设计体系作为视觉参考，重新制作 Keith Guo 个人网站。旧网站只用于提取真实内容资产，不沿用旧版页面结构、样式、组件或后台界面。

## 工程结构

- `public/`：Cloudflare Pages 发布目录，包含全新公开网站、静态资源、后台界面和 Pages Functions 所需的前端文件。
- `functions/`：Cloudflare Pages Functions，将 `/api/*` 与 `/media/uploads/*` 转发至 Render API。
- `server/`：Node.js CMS API。内容 JSON 和上传图片写入 Render 持久化磁盘。
- `projects.js`、`creators.js`：从原工程提取的真实项目与创作者资料数据。
- `assets/`、`portfolio-pages/`、PDF：从原工程保留的原始图片、作品素材和 PDF 文件。

## 本地检查

```bash
npm run build
npm run check
node --check server/index.js
node --check 'functions/api/[[path]].js'
node --check 'functions/media/uploads/[[path]].js'
```

## 部署

完整操作步骤见 `Keith Guo 个人网站｜Cloudflare 部署手册.md`。
