# PROJECT_DNA · gem-music-archive

> 每次自主开发前先读。改动必须保留「档案馆」的收藏属性与文化氛围，不要把它继续简化成纯播放器。

## 起源与定位
- 起源：非官方粉丝站，基于 HeoMusic（APlayer）开源播放器壳搭建的 G.E.M. 邓紫棋作品收藏站，部署于 GitHub Pages（workflow `deploy.yml`，源 `main` 根目录）。
- 定位：**音乐档案馆**——播放器是「试听台」，不是全部；收藏编年、专辑封面、曲目札记与文化氛围同样是主体。
- 名称与法律边界：站名与页脚始终标注「非官方粉丝站 · 音频与影像版权归原版权方及艺人所有，仅作非商业交流展示」。不得移除版权声明。

## 目标用户
- 想按时间线回看作品、读曲目说明、慢慢翻资料的歌迷与收藏向访问者；也服务只想直接听歌的访客（默认进播放器）。

## 核心特色（保护重点）
- **藏品编年**（`docs/archive-view.js` + `docs/archive-view.css`）：按发行日期排列的 10 辑 / 30 首馆藏目录，年份轴、目录编号 CAT.00x、专辑封面、曲目札记、时长与「▶ 试听」。数据与播放器共用 `docs/memp.json`，不另造一套元数据。
- **播放台**：30 首代表作、真实 LRC 滚动歌词、22 首原版 MV 背景联动（`docs/archive.js`）、明暗双主题、深链 `#歌曲名` / `?song=歌曲名`、`?view=archive` 进入编年。
- **视觉**：衬线标题 + 编年轴的「收藏册」气质，与播放器的现代无衬线卡片舞台刻意区分；两者共用 `docs/theme.css` 的明暗设计令牌。
- 零构建、纯静态；媒体走仓库内文件与 jsDelivr 固定版本 CDN。

## 架构
- `index.html`：骨架 / SEO / 结构化数据 / 播放台容器 / 编年容器 / 脚本引入。
- `config.js` → `docs/memp.json`（唯一曲库数据源，字段含 albumSlug / year / date / cover / blurb / duration）。
- `js/main.js`（HeoMusic 壳）、`js/localEngine.js`（本地曲库加载）、`css/main.css`（播放器）、`docs/theme.css`（主题与无障碍）、`docs/archive.js`（MV 联动 + 主题 + 深链）、`docs/archive-view.*`（编年）。
- `tests/smoke_archive.py`：Playwright 运行时冒烟（编年辑数/曲目/封面/试听/深链/Esc/零 pageerror）。

## 差异化
- 不是通用音乐播放器模板，也不是 `*-expert` 卡片式应用。档案馆价值在**时间线 + 封面 + 札记 + 收藏语境**。
- 与 `win7-web`（复古桌面）、`sushixing`（国风跑酷）、`qingtu-travel-v2`（3D 地图）完全独立，不共用视觉模板。

## 保护边界
- 不得删除 `docs/archive-view.*` 或把编年视图退化成又一个歌单卡片网格。
- 不得删除播放器、LRC 歌词、MV 背景联动、明暗主题与版权声明。
- 不得引入构建步骤、外部框架或新增未授权的音像素材；改曲库只能编辑 `docs/memp.json`。
- 编年视图打开时隐藏播放台浮动主题按钮（避免与返回按钮重叠），关闭时恢复。
