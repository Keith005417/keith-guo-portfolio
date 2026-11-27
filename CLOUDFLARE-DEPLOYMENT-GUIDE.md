# Keith Guo 个人网站｜Cloudflare 部署手册

版本：2026-11-27  
适用工程：`Keith-Guo-New-Portfolio-Btay-System`  
正式域名：`https://keithguo.chickencop.com`  
后台入口：`https://keithguo.chickencop.com/admin.html`

---

## 01. 先理解这套网站由什么组成

这不是单一的静态网页。新版网站分成两个服务：

| 部分 | 平台 | 负责内容 |
|---|---|---|
| 公开网站 | Cloudflare Pages | 首页、作品列表、项目详情、个人介绍、创作者页面、图片、PDF、后台管理界面 |
| API 与内容管理 | Render Web Service | 管理员登录、作品新增/编辑/删除、创作者资料、网站设置、图片上传 |
| API 转发 | Cloudflare Pages Functions | 将同域名的 `/api/*` 和 `/media/uploads/*` 请求安全转发给 Render |
| 持久化数据 | Render Persistent Disk | 保存后台内容 JSON 和后台上传的 WebP 图片 |

**为什么这样部署：** 前端适合交给 Cloudflare Pages 全球分发；后台 API 使用 Node.js、Sharp 图片处理和磁盘写入，因此放在 Node.js 服务环境。Render 默认文件系统是临时的，必须挂载 Persistent Disk，否则重新部署或重启后，上传文件和内容数据可能丢失。

> 公开网站和后台使用同一个域名。浏览器只访问 `keithguo.chickencop.com`，Cloudflare Functions 在服务器侧转发 API，不需要把 Render 地址展示给访客。

## 02. 部署前准备

请准备：

1. Cloudflare 账号，并确认 `chickencop.com` 已在该账号中管理 DNS。
2. GitHub 账号，用于保存网站工程并连接 Cloudflare Pages。
3. Render 账号，用于运行后台 API 和持久化磁盘。
4. Mac 上已安装 Git、Node.js 22 或更高版本。
5. 一个专门用于后台管理的邮箱，以及一条强密码（建议至少 16 位，包含大小写字母、数字和符号）。

**不要把管理员密码、JWT 密钥或 `.env` 文件提交到 GitHub。**

## 03. 解压工程并确认目录

将 ZIP 解压到一个固定目录，例如：

```bash
mkdir -p ~/Sites
```

将解压后的 `Keith-Guo-New-Portfolio-Btay-System` 文件夹放在 `~/Sites/` 下。

在终端进入项目：

```bash
cd ~/Sites/Keith-Guo-New-Portfolio-Btay-System
```

确认以下目录存在：

```text
Keith-Guo-New-Portfolio-Btay-System/
├── public/                 # Cloudflare Pages 网站发布目录
├── functions/              # Cloudflare Pages Functions
├── server/                 # Render Node.js 后台 API
├── scripts/                # 构建与资源检查脚本
├── projects.js             # 项目数据源
├── creators.js             # 创作者数据源
├── render.yaml             # Render Blueprint 配置
└── package.json            # 根目录构建脚本
```

执行本地资源检查：

```bash
npm run build
npm run check
node --check server/index.js
node --check 'functions/api/[[path]].js'
node --check 'functions/media/uploads/[[path]].js'
node --check public/js/site.js
node --check public/js/admin.js
```

预期结果：资源检查输出 `PASS`，所有 `node --check` 命令不应出现 SyntaxError。

## 04. 将工程上传到 GitHub

### 4.1 创建私有仓库

1. 打开 [GitHub 新建仓库](https://github.com/new)。
2. Repository name 填写：`keith-guo-portfolio`。
3. 选择 **Private**。
4. 不要勾选自动创建 README、`.gitignore` 或 License（工程里已有这些文件）。
5. 点击 Create repository。

### 4.2 推送本地工程

在项目根目录执行，将 `<你的 GitHub 用户名>` 替换成实际用户名：

```bash
git init
git add .
git commit -m "Build new Keith Guo portfolio"
git branch -M main
git remote add origin https://github.com/<你的 GitHub 用户名>/keith-guo-portfolio.git
git push -u origin main
```

如果提示 Git 身份未配置，先执行：

```bash
git config --global user.name "Keith Guo"
git config --global user.email "你的 GitHub 邮箱"
```

然后重新执行 `git commit` 和 `git push`。

> 仓库必须保持 Private。工程包含个人作品源文件、PDF 和创作者素材，不建议公开整个源代码仓库。

## 05. 部署后台 API 到 Render

先部署 API，再部署 Cloudflare Pages。这样 Pages 的 `API_ORIGIN` 才有可填写的目标地址。

### 5.1 生成管理员密码哈希

在项目根目录执行：

```bash
cd server
npm install
```

然后执行以下命令。将 `替换为你自己的强密码` 改成你准备的后台密码：

```bash
node --input-type=module -e 'import bcrypt from "bcryptjs"; console.log(await bcrypt.hash("替换为你自己的强密码", 12))'
```

终端会输出一串以 `$2b$12$` 开头的哈希字符串。复制这串哈希，后续填入 Render 的 `ADMIN_PASSWORD_HASH`。不要把明文密码填进环境变量，也不要把哈希写进代码。

返回工程根目录：

```bash
cd ..
```

### 5.2 创建 Render 服务

1. 登录 [Render Dashboard](https://dashboard.render.com/)。
2. 点击 **New**，选择 **Blueprint**。
3. 连接 GitHub，并授权 Render 访问 `keith-guo-portfolio` 私有仓库。
4. 选择该仓库。
5. Render 会读取仓库根目录的 `render.yaml`，识别 `keith-guo-cms-api` 服务。
6. 检查配置：
   - Runtime：Node
   - Root Directory：`server`
   - Build Command：`npm install`
   - Start Command：`npm start`
   - Health Check Path：`/api/health`
   - Persistent Disk Mount Path：`/var/data`
   - Persistent Disk Size：1 GB
7. 点击 Apply / Deploy（界面文字可能随 Render 更新略有变化）。

### 5.3 配置 Render 环境变量

在 Render 服务的 **Environment** 页面检查并填写：

| Key | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `DATA_DIR` | `/var/data` |
| `SITE_ORIGIN` | `https://keithguo.chickencop.com` |
| `ADMIN_EMAIL` | 你专门用于后台登录的邮箱（小写） |
| `ADMIN_PASSWORD_HASH` | 上一步生成的 bcrypt 哈希 |
| `JWT_SECRET` | Blueprint 自动生成的随机值，至少 32 个字符 |

如果 `JWT_SECRET` 没有自动生成，手动生成一条随机值：

```bash
openssl rand -base64 48
```

将输出填入 Render 的 `JWT_SECRET`。不要重复使用网站其他系统的密钥。

保存环境变量后，触发一次 **Manual Deploy → Deploy latest commit**。

### 5.4 验证后台 API 是否正常

在浏览器打开 Render 服务的公开地址加上：

```text
https://你的-render-服务地址.onrender.com/api/health
```

正常时返回类似：

```json
{"ok":true,"service":"keith-guo-cms"}
```

记下 Render 服务的基础地址，例如：

```text
https://keith-guo-cms-api.onrender.com
```

填写 Cloudflare 时不要在地址末尾添加 `/api`，也不要添加最后的斜杠。

## 06. 在 Cloudflare Pages 部署公开网站

### 6.1 创建 Pages 项目

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)。
2. 进入 **Workers & Pages**。
3. 点击 **Create application**。
4. 选择 **Pages**，然后选择 **Connect to Git**。
5. 连接 GitHub，授权 Cloudflare Workers and Pages 访问刚创建的私有仓库。
6. 选择 `keith-guo-portfolio` 仓库，点击 Begin setup。

### 6.2 填写构建配置

按以下内容填写：

| Cloudflare 字段 | 应填写内容 |
|---|---|
| Project name | `keith-guo-portfolio` |
| Production branch | `main` |
| Framework preset | `None` / `无` |
| Root directory | 留空（仓库根目录） |
| Build command | `npm run build` |
| Build output directory | `public` |

**不要把 Root directory 设置成 `public`。** `functions/` 位于仓库根目录，Cloudflare Pages 需要从仓库根目录识别 Functions；最终静态文件输出目录才是 `public`。

点击 Save and Deploy，等待首次构建完成。Cloudflare 会生成一个 `*.pages.dev` 预览域名。

### 6.3 配置 API 转发地址

1. 打开 Pages 项目 `keith-guo-portfolio`。
2. 进入 **Settings → Environment variables**（部分界面可能显示 Variables and Secrets）。
3. 在 Production 环境新增变量：

| Variable name | Value |
|---|---|
| `API_ORIGIN` | `https://你的-render-服务地址.onrender.com` |

4. Preview 环境也建议配置同一变量，方便测试预览部署。
5. 保存后进入 **Deployments**，重新部署最新 Production commit。

`API_ORIGIN` 是 Pages Functions 在服务器侧读取的环境变量，不需要写入公开 JavaScript，也不要写入 `public/` 文件。

### 6.4 先用 pages.dev 验收

在绑定正式域名前，先打开 Cloudflare 给出的 `*.pages.dev` 地址，检查：

- 首页能正常显示，布局没有错位。
- 首页精选作品图片能够加载。
- 作品页能看到全部项目，分类按钮可用。
- 点击任一作品卡片，进入项目详情页。
- 个人介绍、创作者列表、Iris 页面可以正常打开。
- PDF 作品集可以打开或下载。
- 打开 `/admin.html` 能看到后台登录页。

此时 API 尚未配置正确时，公开静态页面仍应能使用工程内置的项目数据作为回退；后台登录则必须等待 `API_ORIGIN` 生效。

## 07. 绑定正式域名

正式域名：

```text
keithguo.chickencop.com
```

操作顺序：

1. 确认 pages.dev 版本验收通过。
2. 在 Cloudflare Pages 项目中打开 **Custom domains**。
3. 点击 **Set up a custom domain**。
4. 输入 `keithguo.chickencop.com`。
5. 按 Cloudflare 页面提示完成域名验证和 DNS 记录配置。
6. 等待证书签发和 DNS 生效，再通过 HTTPS 访问。

**如果该域名目前绑定在旧的 Pages 项目上：** 先确认旧项目的部署包与回滚方式，再从旧项目解绑该自定义域名，然后在新项目中添加。不要在 DNS 中同时保留指向旧项目的冲突记录。不要删除整个 `chickencop.com` 区域，也不要改动与本网站无关的 MX、TXT 或其他子域名记录。

## 08. 后台登录与使用

后台地址：

```text
https://keithguo.chickencop.com/admin.html
```

使用 Render 中设置的 `ADMIN_EMAIL` 和对应明文密码登录。

后台包含：

### 作品项目

- 查看全部项目。
- 新建项目、修改标题、年份、类别、项目背景、职责和说明。
- 修改封面路径。
- 上传 JPG、PNG 或 WebP 封面；服务端会转换为 WebP 并返回新的媒体路径。
- 修改标签和作品图片列表 JSON。
- 删除项目。

作品图片列表的每一项格式如下：

```json
{
  "src": "/assets/works/example/image-01.jpeg",
  "alt": "作品图片说明"
}
```

新增图片可上传到后台，生成 `/media/uploads/xxxx.webp` 路径；将路径填入封面或 gallery 的 `src` 字段。

### 创作者

创作者面板提供 JSON 编辑器。保留原有字段结构，修改资料后保存。图片路径使用公开路径，例如 `/assets/creators/iris/avatar.jpeg` 或 `/media/uploads/xxxx.webp`。

### 网站设置

可修改网站标题、首页介绍和联系邮箱。当前公开页面部分固定文案仍来自页面文件；如需在后台进一步实现所有文案模块化，需要在后续版本把这些静态文案也迁移到 CMS 数据模型。

## 09. 上线后验收清单

请逐项确认，不要只看首页是否能打开：

### 公开网站

- [ ] `https://keithguo.chickencop.com/` 返回正常页面。
- [ ] 首页图片无 404。
- [ ] `/work.html` 显示项目列表。
- [ ] 至少打开 3 个不同项目详情页。
- [ ] `/about.html` 个人照片正常。
- [ ] `/creator.html` 和 `/creators/iris/` 正常。
- [ ] `/Keith-Guo-Portfolio.pdf` 可以访问。
- [ ] iPhone Safari 与桌面 Safari 的导航、图片和版式正常。

### 后台与 API

- [ ] `/api/health` 返回健康状态（通过 Pages 域名访问）。
- [ ] `/api/public/content` 返回项目与创作者 JSON。
- [ ] `/admin.html` 可登录。
- [ ] 修改一个项目标题并保存，刷新公开作品页后变化可见。
- [ ] 上传一张测试封面，图片可以打开。
- [ ] 重启或重新部署 Render 后，测试修改和上传图片仍然存在。
- [ ] 退出后台后，管理接口不能继续读取。

### 持久化验证

确认 Render 服务的 Disk 页面中存在挂载路径 `/var/data`。后台数据文件为：

```text
/var/data/content.json
```

上传图片目录为：

```text
/var/data/uploads/
```

只写入这两个持久化目录，才能确保内容跨部署保留。

## 10. 日常更新流程

### 修改网站代码或页面设计

1. 在 Mac 本地修改工程。
2. 执行 `npm run build` 和 `npm run check`。
3. 执行 `git add .`、`git commit`、`git push`。
4. Cloudflare Pages 自动构建并部署。
5. 在 Deployments 检查 Production 状态。

### 修改作品、创作者和网站设置

1. 打开 `/admin.html`。
2. 登录后台。
3. 修改并保存。
4. 访问公开页面确认结果。

后台内容保存在 Render Persistent Disk，不需要每次修改都重新构建 Cloudflare Pages。

## 11. 备份与恢复

至少每月备份一次 Render 持久化磁盘中的：

```text
/var/data/content.json
/var/data/uploads/
```

建议在 Render 控制台使用磁盘快照能力，另将 `content.json` 和 uploads 目录定期下载到本地加密存储。更新代码前也应保留 Git commit，便于回滚前端版本。

**不要把 `content.json` 或上传目录公开放在 Cloudflare `public/` 目录中。**

## 12. 常见问题排查

| 现象 | 优先检查 |
|---|---|
| 首页正常，后台登录失败 | Cloudflare Pages 的 `API_ORIGIN` 是否正确；Render 服务是否 Live；`ADMIN_EMAIL` 与哈希是否匹配 |
| API 返回 503 | Pages Functions 环境变量是否设置并重新部署 |
| API 返回 502 / 522 | Render 服务是否休眠、崩溃或地址错误；检查 Render Logs |
| 登录后刷新又要求登录 | 浏览器 Cookie、HTTPS、Functions 是否完整转发 Cookie 与 Set-Cookie |
| 图片上传失败 | Render `sharp` 安装日志、上传大小限制、Render Disk 空间 |
| 上传图片重启后丢失 | 确认 Persistent Disk 已挂载到 `/var/data`，`DATA_DIR` 也设置为 `/var/data` |
| 新增项目保存失败 | 检查 slug 是否为空或重复；检查 gallery JSON 是否有效 |
| Cloudflare 构建没有识别 Functions | 检查 `functions/` 是否位于仓库根目录；Pages Root directory 不应设置为 `public` |
| 自定义域名证书未就绪 | 检查 Custom domains 状态和 DNS 记录，等待证书签发完成 |

## 13. 官方文档

- [Cloudflare Pages：Git 集成部署](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Cloudflare Pages：构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Cloudflare Pages：Functions 入门](https://developers.cloudflare.com/pages/functions/get-started/)
- [Cloudflare Pages：自定义域名](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Render：持久化磁盘](https://render.com/docs/disks)
- [Render：Blueprint 配置](https://render.com/docs/blueprint-spec)

---

## 最后确认

本工程提供完整的前端页面、Pages Functions、Node.js 后台 API、Render Blueprint 和部署配置。它不包含任何真实账号授权、线上域名解绑、Render 服务创建或管理员密码。上述步骤需要你在自己的 Cloudflare、GitHub 和 Render 账号中执行。

正式发布前，务必完成第 09 节的完整验收，尤其是后台保存、图片上传和 Render 重启后的持久化测试。
