# G.E.M. 邓紫棋音乐档案馆

非官方粉丝站 · 纯静态站点（GitHub Pages）：[在线访问](https://solcat1007.github.io/gem-music-archive/)

## 两个视图

| 视图 | 入口 | 内容 |
| --- | --- | --- |
| 播放台 | 默认 | 30 首代表作在线播放、真实 LRC 滚动歌词、22 首原版 MV 背景联动、明暗双主题 |
| 藏品编年 | 右下角「📖 藏品编年」或 `?view=archive` | 2008–2023 共 10 辑 / 30 首的发行编年：专辑封面、目录编号、曲目札记与时长，点「▶ 试听」回到播放台 |

深链：`#歌曲名` 或 `?song=歌曲名` 直接定位曲目；`?view=archive` 直接打开编年。按 `Esc` 或「← 返回播放台」关闭编年。

> 项目独特基因与保护边界见 [PROJECT_DNA.md](PROJECT_DNA.md)：本站是「档案馆」，播放器只是试听台，不要把它简化成纯播放器。

## 本地运行与测试

零构建，起一个静态服务器即可：

```bash
python3 -m http.server 8000
# 打开 http://127.0.0.1:8000/
```

运行时冒烟测试（需 `playwright` + Chromium）：

```bash
python3 tests/smoke_archive.py
```

覆盖：编年 10 辑 / 30 首渲染、10 张封面加载、试听返回播放台、`?view=archive` 深链、`Esc` 关闭、主题按钮不遮挡、零 `pageerror`。本地无媒体文件时 `/media/*`、`lrc/*` 的 404 属预期（线上由仓库文件与固定版本 jsDelivr CDN 提供）。

## 数据与文件

- `docs/memp.json`：唯一曲库数据源（播放台与编年共用）。
- `config.js`：指向曲库；`js/main.js` + `js/localEngine.js`：HeoMusic/APlayer 壳。
- `css/main.css` 播放器样式；`docs/theme.css` 明暗主题与无障碍令牌。
- `docs/archive.js`：MV 背景联动、主题切换、歌曲深链；`docs/archive-view.*`：藏品编年。
- `images/covers/`：专辑封面；`lrc/`：歌词；`media/`、`videos/`：音像文件。
- `.github/workflows/deploy.yml`：推送 `main` 后自动部署 Pages。

## 部署与回滚

- 部署：合并到 `main` 触发 `Deploy to GitHub Pages` 工作流；可用 `gh run list --repo solcat1007/gem-music-archive` 查看结论。
- 回滚：把 `main` 回退到上一个稳定提交（`git revert` 生成的新提交），工作流会自动重新部署；静态站点无数据库、无状态，回滚即可恢复。

## 状态与路线图（2026-12-05）

- 当前：播放台 + MV 联动 + LRC 歌词正常；本周恢复「档案馆」收藏属性，新增藏品编年视图与冒烟测试。
- 下一步候选：按专辑/年代筛选馆藏、曲目札记文化语境扩充（须有可核查来源）、键盘无障碍走查；不做无依据的曲目增删。

## 版权

音频与影像版权归原版权方及艺人所有，本站仅作非商业交流展示；播放器壳来自 HeoMusic（见 `LICENSE-HeoMusic.txt`）。
