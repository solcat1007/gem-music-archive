/* ============================================================
   G.E.M. 音乐档案馆 · 播放器增强
   - 原版 MV 背景联动：当前播放曲目有 MV 时，播放器后方自动播放对应 MV
   - 无 MV 曲目回落到 HeoMusic 自带的专辑封面模糊背景
   - 主题切换 / 深链定位（#歌曲名 或 ?song=歌曲名）
   ============================================================ */

/* 曲名 → 原版 MV（videos/） */
const MV_MAP = {
  "泡沫": "videos/paomo.mp4",
  "新的心跳": "videos/xindexintiao.mp4",
  "多远都要在一起": "videos/duoyuan.mp4",
  "光年之外": "videos/guangnian.mp4",
};

function normName(t) {
  return (t || "").replace(/[（(].*?[）)]/g, "").replace(/\s+/g, "").toLowerCase();
}

function mvFor(name) {
  const n = normName(name);
  const key = Object.keys(MV_MAP).find((k) => normName(k) === n);
  return key ? MV_MAP[key] : null;
}

const bgWrap = document.getElementById("bgVideoWrap");
const bgVideo = document.getElementById("bgVideo");
let currentBg = "";

function syncBg(name) {
  if (!bgVideo || !bgWrap) return;
  const src = mvFor(name);
  if (!src) {
    bgWrap.classList.remove("on");
    document.body.classList.remove("mv-on");
    bgVideo.pause();
    return;
  }
  bgWrap.classList.add("on");
  document.body.classList.add("mv-on");
  if (currentBg !== src) {
    currentBg = src;
    bgVideo.src = src;
  }
  const p = bgVideo.play();
  if (p && p.catch) p.catch(function () {});
}

function hookPlayer(attempt) {
  if (!window.ap) {
    if (attempt < 200) setTimeout(function () { hookPlayer(attempt + 1); }, 100);
    return;
  }
  const ap = window.ap;
  const curName = () => {
    try { return (ap.list.audios[ap.list.index] || {}).name || ""; } catch (e) { return ""; }
  };
  const sync = () => syncBg(curName());

  sync();
  /* 多路兜底确保切歌必联动：APlayer 事件 / audio 事件 / 轮询 */
  try { ap.on("listswitch", sync); } catch (e) {}
  try { ap.on("play", sync); } catch (e) {}
  try { ap.audio.addEventListener("play", sync); } catch (e) {}
  setInterval(sync, 1000);

  /* 深链：#歌曲名 或 ?song=歌曲名 定位到具体歌曲 */
  const want = decodeURIComponent((location.hash || "").replace(/^#/, "")) ||
    new URLSearchParams(location.search).get("song") || "";
  if (want && want !== "top") {
    try {
      const i = ap.list.audios.findIndex((a) => normName(a.name).indexOf(normName(want)) >= 0);
      if (i >= 0) ap.list.switch(i);
    } catch (e) {}
  }
}

/* 主题切换（明 / 暗，localStorage 持久化） */
const themeToggle = document.getElementById("themeToggle");
if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme === "dark";
    if (dark) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = "dark";
    try {
      if (dark) localStorage.removeItem("gem-theme");
      else localStorage.setItem("gem-theme", "dark");
    } catch (e) {}
  });
}

hookPlayer(0);
