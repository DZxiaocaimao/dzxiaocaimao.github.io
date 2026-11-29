# 刘鹏程 · 个人网站

一个纯静态的个人介绍网站：**清爽活力风格**（亮色、圆角卡片、轻动效），
无需安装依赖、无需构建，双击 `index.html` 就能看。

内容依据你的《职业生涯规划》PPT、项目文档和后续补充整理（湖南农业大学机电工程学院 · 机器人工程 2025 级、
大一加权班级第 3、校级二等奖学金 / 三好学生 / 优秀志愿者、小型水稻除草机电控与底盘、大创校级立项，
以及学习委员、院团委心理健康发展教育部部长、安全教育馆志愿队等校园角色），**请按实际情况核对后再发布**。

![网站预览](./preview-desktop.png)

---

## 1. 目录结构

```
personal-site/
├─ index.html                # 页面结构与全部文案
├─ assets/
│  ├─ css/style.css          # 全部样式（配色、卡片、响应式、动效）
│  ├─ js/main.js             # 交互（进度条、导航高亮、滚动进场、移动菜单、复制微信号）
│  └─ img/
│     ├─ avatar.jpg          # 首页头像（真人照片，900×900 正方形）
│     ├─ source-photo.jpg    # 头像原图（1279×1706，方便重新裁切）
│     ├─ photos/             # 生活照（完整照片，未裁剪；已压到 900×1200）
│     │  ├─ street.jpg
│     │  ├─ home.jpg
│     │  └─ library.jpg
│     └─ favicon.svg         # 浏览器标签图标
├─ preview-desktop.png       # 桌面端整页预览图（可删）
├─ preview-mobile.png        # 手机端整页预览图（可删）
├─ 编辑指南.md                # 手动改内容的手把手教程（先看这个）
└─ README.md
```

页面板块：Hero → 关于我（含校园角色）→ 技能 → 项目 → 经历 → 生活 → 联系 → 页脚。

---

## 2. 本地预览

- **最简单**：双击 `index.html`，用浏览器打开。
- **更接近线上**（推荐，避免个别浏览器对 `file://` 的限制）：

```powershell
cd personal-site
python -m http.server 8000
# 然后打开 http://localhost:8000
```

---

## 3. 怎么改内容

所有文字都在 `index.html` 里，按板块从上往下排序，改完保存刷新即可。
**完全不会写代码也没关系：照着 [编辑指南.md](./编辑指南.md) 一步步来。**

小技巧：文件里每个可编辑的地方上方都有一行 `<!-- ✏️ 编辑：... -->`，
在编辑器里搜「✏️」就能依次跳到所有可改的位置。

| 想改什么 | 改哪里（搜索这些关键字） |
| --- | --- |
| 姓名、英文名 | `brand-text`、`portrait-meta`、`footer` |
| 首页大标题 / 一句话介绍 | `hero h1`、`hero-lede` |
| 首页三个数字 | `hero-stats`（班级第 3 / 2 项 / 5 个） |
| 关于我正文 | `about-copy` 里的三个 `<p>` |
| 基本信息表 | `info-list`（学校 / 学院 / 专业 / 年级 / 坐标 / 方向 / 性格 / 关键词） |
| 校园角色 | `roles-grid` 里的四个 `article.role` |
| 技能与自评分数 | `skill-card`；分数在 `<em>` 和 `style="--w:75%"` 两处，**要一起改** |
| 项目 | `project featured`（重点项目）与 `project-grid`（四个卡片） |
| 时间线 | `timeline` 里的 `<li>`，复制一整段即可新增一条 |
| 生活照 | `gallery` 里的三个 `figure.shot`（`assets/img/photos/` 放图，按原比例显示不裁剪） |
| 邮箱 | `contact` 区块里 `mailto:3522273140@qq.com` 和按钮文字 |
| 微信号 | `#copyWechat` 的 `data-copy` 和按钮里的文字（两处保持一致） |
| GitHub | `contact-links` 里 `https://github.com/DZxiaocaimao` |
| 配色 | `style.css` 顶部 `:root` 里的 `--brand` / `--lime` / `--bg` 等变量 |

---

## 4. 需要留意的地方

1. **联系方式**已填好：邮箱 `3522273140@qq.com`、微信 `LlliuHappyHappy`（点击复制）、
   GitHub [DZxiaocaimao](https://github.com/DZxiaocaimao)。
2. **头像**：`assets/img/avatar.jpg` 是从你发的照片里裁的 900×900 正方形（头部到肩部）。
   想换构图或换照片：把新图存成同样尺寸的 `avatar.jpg` 覆盖即可（`source-photo.jpg` 留了原图）。
3. **生活照**：三张都是**完整照片、没有裁剪**，只压到 900×1200 用于网页加载。
   第一张里的**车牌做了马赛克**（避免公开车辆信息），如果不需要可以换成没车牌的照片。
4. **项目数据**：续航 30 Ah / 720 Wh、减速比 67.08、满载扭矩 14 N·m 来自你的电机选型文档，
   如果后续参数变了记得同步。
5. 首页「5 个项目与作品」这个数字，增删项目后记得一起改。
6. **抖音彩蛋**：连点顶栏名字（或绿色 L）三次，会转动 L 并打开抖音。
   现在指向 `https://www.douyin.com/search/66097963412`（抖音号搜不到主页时用这个），
   建议换成主页链接：抖音 App → 我 → 分享主页 → 复制链接，然后改 `assets/js/main.js` 里的 `DOUYIN_URL`。
7. **头像标签**：ENTJ / 湖南·长沙 / 智能农机 / IRC 四个标签可以点开，说明文字在
   `index.html` 末尾的 `<template id="tag-…">` 里，直接改文字即可。

---

## 5. 部署上线

### 方式 A：GitHub Pages（免费，推荐）

1. 新建仓库，例如 `liu-pengcheng.github.io`（想用 `https://用户名.github.io` 这个域名就这样命名）。
2. 把 `personal-site` 里的**文件内容**（`index.html` 和 `assets/`）推到仓库根目录。
3. 仓库 → Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`、目录 `/ (root)`，保存。
4. 等 1—2 分钟，访问 `https://用户名.github.io`。

```powershell
git init
git add .
git commit -m "init personal site"
git branch -M main
git remote add origin https://github.com/用户名/仓库名.git
git push -u origin main
```

### 方式 B：Vercel / Netlify

把整个 `personal-site` 文件夹拖进 Netlify Drop，或导入 GitHub 仓库；
纯静态站点，Build Command 留空、Output Directory 填 `.` 即可。

### 方式 C：国内访问更快

腾讯云 COS / 阿里云 OSS 的「静态网站托管」上传即用。
注意：绑定自己的域名并对外提供网站服务，按国内规定需要 **ICP 备案**；
不想备案可以先用 `*.cos-website.*` 这类默认域名。

---

## 6. 技术说明

- 零依赖、零构建：只有 HTML + CSS + 原生 JS，任何静态托管都能跑。
- 响应式：>1024 / 780—1024 / <780 三档，手机端导航变汉堡菜单，生活照自动改单列。
- 动效：滚动进场、进度条、导航高亮、跑马灯、卡片悬停、头像轻微视差、回到顶部按钮；
  已适配 `prefers-reduced-motion`，系统开了「减少动态效果」会自动关掉动画。
- 小交互：微信一键复制（带提示）、GitHub 新窗口打开、回到顶部（滚动 700px 后出现）、
  头像标签弹窗（Esc 或点遮罩关闭）、顶栏连点三次的抖音彩蛋。
- 排版：正文 17px 起，板块标题使用超大号描边数字（宋体）做装饰，引语用宋体，读起来更有"编辑感"。
- 可访问性：语义化标签、跳转到主内容链接、键盘焦点样式、`aria-expanded` 菜单状态；
  禁用 JS 时内容依然完整显示（`<noscript>` 兜底）。
- 字体用系统中文字体栈（PingFang SC / 微软雅黑等），不加载外部字体，国内打开也快。
