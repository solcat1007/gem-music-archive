# CHANGELOG · gem-music-archive

本文件只记录可验证的变更；更早的历史见 git log / Releases。

## 2026-12-05 · v1.2.0（本周自主开发）

- **恢复档案馆收藏属性**：新增「藏品编年」视图（`docs/archive-view.js`、`docs/archive-view.css`），按 `docs/memp.json` 的发行日期排成 10 辑 / 30 首：年份轴、CAT.00x 目录编号、专辑封面、曲目札记、时长与「▶ 试听」返回播放台并定位曲目。
- 支持 `?view=archive` 深链、`Esc` 关闭、编年打开时收起播放台浮动主题按钮（避免与返回按钮重叠）；明暗双主题沿用 `docs/theme.css` 令牌。
- `index.html` 增加视图入口与结构化描述；播放器、LRC 歌词、MV 背景联动、版权声明均未改动。
- 新增 `tests/smoke_archive.py` Playwright 冒烟测试；新增 `README.md`、`PROJECT_DNA.md` 与本文档。
- 门禁：本地冒烟测试通过（10 辑 / 30 首 / 10 张封面 / 试听 / 深链 / Esc / 零 pageerror）；合并后以线上 Pages 页面与工作流结论复核。
