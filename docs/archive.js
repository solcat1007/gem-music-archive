/* ============================================================
   G.E.M. 音乐档案馆 · 档案区脚本
   播放由 HeoMusic / APlayer（js/）负责，本文件只做：
   专辑时间线 / 全部歌曲库（搜索·排序·收藏）/ 里程碑动效 /
   紫色律动可视化 / 从曲库与外链点播
   ============================================================ */

const FAV_KEY = "gem-favs";

/* ---------- 专辑元数据（与 docs/memp.json 的 albumSlug 对应） ---------- */
const ALBUMS = [
  { slug: "gem2008", name: "G.E.M.", year: 2008, type: "EP", blurb: "首张同名 EP，蜂鸟音乐发行，收录《睡公主》《回忆的沙漏》等 5 首作品。" },
  { slug: "18", name: "18...", year: 2009, type: "录音室专辑", blurb: "首张录音室专辑，《A.I.N.Y.》即出自此碟，唱出十八岁的锋芒。" },
  { slug: "mysecret", name: "MySecret", year: 2010, type: "录音室专辑", blurb: "第二张录音室专辑，《寂寞星球的玫瑰》《我的秘密》写下少女心事。" },
  { slug: "xposed", name: "Xposed", year: 2012, type: "录音室专辑", blurb: "第三张录音室专辑，凭此入围金曲奖最佳国语女歌手，《泡沫》成代表作。" },
  { slug: "newheartbeat", name: "新的心跳", year: 2015, type: "录音室专辑", blurb: "第五张录音室专辑，《来自天堂的魔鬼》《查克靠近》《再见》传唱度极高。" },
  { slug: "cityzoo", name: "摩天动物园", year: 2019, type: "录音室专辑", blurb: "获第 31 届金曲奖评审团奖，《句号》《多美丽》构筑都市寓言。" },
  { slug: "revelation", name: "启示录", year: 2022, type: "录音室专辑", blurb: "第八张全创作专辑，十四封「信件」串起连续剧式概念叙事。" },
  { slug: "time", name: "T.I.M.E.", year: 2023, type: "EP", blurb: "2023 迷你专辑，翻唱《唯一》《情人》并向经典致敬。" },
  { slug: "revelacion", name: "Revelación", year: 2023, type: "专辑", blurb: "《启示录》西语版企划，向西语世界发出的一封回信（曲目陆续收录中）。" },
  { slug: "iamgloria", name: "I AM GLORIA", year: 2025, type: "重录专辑", blurb: "重录专辑，标志创作自主阶段的全新起点（曲目陆续收录中）。" },
  { slug: "covers", name: "翻唱 / 现场", year: 2014, type: "翻唱精选", blurb: "《我是歌手第二季》舞台与演唱会现场的高光翻唱时刻。" },
  { slug: "singles", name: "单曲 / OST 精选", year: 2026, type: "单曲合辑", blurb: "跨越电影、电视剧、综艺的高传唱度单曲与影视 OST。" },
];

/* ---------- 状态 ---------- */
const state = {
  favs: new Set(),
  libFilter: "all",
  libSort: "year",
  libDir: 1,
  query: "",
  current: 0,
};
try {
  state.favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
} catch (e) {
  state.favs = new Set();
}

const $ = (id) => document.getElementById(id);
const albumTrack = $("albumTrack");
const libRows = $("libRows");
const searchInput = $("searchInput");
const sortSelect = $("sortSelect");
const sortDirBtn = $("sortDirBtn");

let songs = [];

/* ---------- 播放（交给 APlayer） ---------- */
function playSong(index) {
  if (!window.ap) return;
  state.current = index;
  try { window.ap.list.switch(index); } catch (e) {}
  try { window.ap.play(); } catch (e) {}
  highlightCurrent();
}

function highlightCurrent() {
  document.querySelectorAll("#libRows .song-row.current").forEach((n) => n.classList.remove("current"));
  const row = libRows.querySelector('[data-idx="' + state.current + '"]');
  if (row) row.classList.add("current");
}

/* ---------- 收藏 ---------- */
function saveFavs() {
  localStorage.setItem(FAV_KEY, JSON.stringify([...state.favs]));
}

function toggleFav(id) {
  if (state.favs.has(id)) state.favs.delete(id);
  else state.favs.add(id);
  saveFavs();
  renderLibrary();
}

/* ---------- 曲库 ---------- */
function renderLibrary() {
  const q = state.query.trim().toLowerCase();
  let rows = songs.map((s, i) => ({ s, i }));
  rows = rows.filter(({ s }) => {
    if (state.libFilter === "fav" && !state.favs.has(s.id)) return false;
    if (!q) return true;
    return (s.name + " " + s.album).toLowerCase().includes(q);
  });

  const dir = state.libDir;
  rows.sort((a, b) => {
    let r = 0;
    if (state.libSort === "year") r = a.s.year - b.s.year || a.s.name.localeCompare(b.s.name, "zh");
    else if (state.libSort === "album") r = a.s.album.localeCompare(b.s.album, "zh") || a.s.year - b.s.year;
    else r = a.s.name.localeCompare(b.s.name, "zh");
    return r * dir;
  });

  if (!rows.length) {
    libRows.innerHTML = '<div class="lib-empty"><span class="empty-icon">♪</span>没有符合条件的歌曲，换个关键词试试</div>';
    return;
  }

  libRows.innerHTML = rows
    .map(({ s, i }, k) =>
      '<div class="lib-row song-row' + (state.current === i ? " current" : "") + '" data-idx="' + i + '" tabindex="0" role="button" aria-label="播放 ' + s.name + '">' +
      '<span class="cell-idx">' + (k + 1) + "</span>" +
      '<span class="cell-name"><b>' + s.name + "</b><small>" + s.artist + "</small></span>" +
      '<span class="cell-album">' + s.album + '</span><span class="cell-year">' + s.year + "</span>" +
      '<button class="fav-mini' + (state.favs.has(s.id) ? " on" : "") + '" title="收藏" aria-label="收藏 ' + s.name + '" aria-pressed="' + (state.favs.has(s.id) ? "true" : "false") + '">♥</button></div>'
    )
    .join("");
}

/* ---------- 专辑时间线 ---------- */
function renderAlbums() {
  const counts = {};
  songs.forEach((s) => (counts[s.albumSlug] = (counts[s.albumSlug] || 0) + 1));
  albumTrack.innerHTML = ALBUMS.map(
    (a) =>
      '<article class="album-card reveal" data-name="' + a.name + '">' +
      '<img src="images/covers/' + a.slug + '.jpg" alt="' + a.name + ' 封面" width="800" height="800" loading="lazy">' +
      "<h3>" + a.name + "</h3>" +
      '<div class="album-meta"><span>' + a.year + " · " + a.type + "</span><span>档案收录 " + (counts[a.slug] || 0) + " 首</span></div>" +
      '<p class="album-blurb">' + a.blurb + "</p></article>"
  ).join("");
}

/* ---------- 里程碑入场动效 ---------- */
function observeReveals() {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("visible");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  document.querySelectorAll(".reveal").forEach((n) => io.observe(n));
}

/* ---------- 紫色律动可视化（Web Audio 分析，失败自动降级） ---------- */
const viz = {
  analyser: null,
  ctx: null,
  data: null,
  mode: "idle", // idle | analyser | fallback
  fallbackT: 0,
};

function initViz() {
  if (viz.mode !== "idle") return;
  const canvas = $("waveCanvas");
  const a = window.ap && window.ap.audio;
  if (!a) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    viz.ctx = new AC();
    const src = viz.ctx.createMediaElementSource(a);
    viz.analyser = viz.ctx.createAnalyser();
    viz.analyser.fftSize = 512;
    viz.data = new Uint8Array(viz.analyser.frequencyBinCount);
    src.connect(viz.analyser);
    viz.analyser.connect(viz.ctx.destination);
    viz.ctx.resume();
    viz.mode = "analyser";
  } catch (e) {
    viz.mode = "fallback"; // 无法取频谱时用律动动画代替
  }
  drawViz();
}

function drawViz() {
  const canvas = $("waveCanvas");
  const ctx2d = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const playing = window.ap && !window.ap.paused;

  const loop = () => {
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2d.clearRect(0, 0, W, H);

    const n = 56;
    const barW = W / n;
    const grad = ctx2d.createLinearGradient(0, H, 0, 0);
    grad.addColorStop(0, "rgba(124,58,237,0.8)");
    grad.addColorStop(0.65, "rgba(168,85,247,0.9)");
    grad.addColorStop(1, "rgba(217,70,239,1)");
    ctx2d.fillStyle = grad;

    if (playing && viz.mode === "analyser") {
      viz.analyser.getByteFrequencyData(viz.data);
      const step = Math.floor(viz.data.length / n) || 1;
      for (let i = 0; i < n; i++) {
        const v = viz.data[i * step] / 255;
        const h = Math.max(3, v * H * 0.94);
        ctx2d.fillRect(i * barW + 1, H - h, barW - 3, h);
      }
    } else if (playing && viz.mode === "fallback") {
      viz.fallbackT += 0.08;
      for (let i = 0; i < n; i++) {
        const v = 0.25 + 0.55 * Math.abs(Math.sin(viz.fallbackT + i * 0.55)) * (0.55 + 0.45 * Math.sin(viz.fallbackT * 0.7 + i));
        const h = Math.max(3, v * H * 0.9);
        ctx2d.fillRect(i * barW + 1, H - h, barW - 3, h);
      }
    } else {
      ctx2d.fillStyle = "rgba(168,85,247,0.3)";
      for (let i = 0; i < n; i++) {
        const h = 4 + ((i * 7919) % 11);
        ctx2d.fillRect(i * barW + 1, H - h, barW - 3, h);
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------- 事件绑定 ---------- */
function bindEvents() {
  libRows.addEventListener("click", (e) => {
    const row = e.target.closest(".song-row");
    if (!row) return;
    const i = parseInt(row.dataset.idx, 10);
    if (e.target.closest(".fav-mini")) toggleFav(songs[i].id);
    else playSong(i);
  });

  albumTrack.addEventListener("click", (e) => {
    const card = e.target.closest(".album-card");
    if (!card) return;
    searchInput.value = card.dataset.name;
    state.query = card.dataset.name;
    renderLibrary();
    document.getElementById("library").scrollIntoView({ behavior: "smooth" });
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    renderLibrary();
  });
  sortSelect.addEventListener("change", () => {
    state.libSort = sortSelect.value;
    renderLibrary();
  });
  sortDirBtn.addEventListener("click", () => {
    state.libDir *= -1;
    sortDirBtn.textContent = state.libDir === 1 ? "升序" : "降序";
    renderLibrary();
  });
  document.querySelectorAll("[data-libfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.libFilter = btn.dataset.libfilter;
      document.querySelectorAll("[data-libfilter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderLibrary();
    });
  });

  /* 键盘：歌曲行 Enter / 空格播放 */
  libRows.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const row = e.target.closest(".song-row");
    if (!row) return;
    e.preventDefault();
    playSong(parseInt(row.dataset.idx, 10));
  });

  /* 深浅色主题切换（localStorage 持久化） */
  const themeToggle = $("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const dark = document.documentElement.dataset.theme === "dark";
      if (dark) delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = "dark";
      try { localStorage.setItem("gem-theme", dark ? "light" : "dark"); } catch (e) {}
    });
  }

  /* 回到顶部 */
  const backTop = $("backTop");
  if (backTop) {
    const onScroll = () => backTop.classList.toggle("show", window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  /* 「音乐档案」悬浮入口：进入档案区后隐藏，避免遮挡右侧内容 */
  const jump = document.querySelector(".archive-jump");
  if (jump) {
    const onJump = () => jump.classList.toggle("hide", window.scrollY > 420);
    window.addEventListener("scroll", onJump, { passive: true });
    onJump();
  }

  /* 导航高亮当前分区 */
  const navLinks = document.querySelectorAll(".nav-links a");
  const secIo = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
      });
    },
    { threshold: 0.35 }
  );
  ["lyrics", "albums", "library", "mv", "milestones"].forEach((id) => {
    const el = $(id);
    if (el) secIo.observe(el);
  });

  /* 首次用户手势时初始化音频图（可视化 + 确保 AudioContext 恢复） */
  document.addEventListener("pointerdown", initViz, { once: true });
  document.addEventListener("keydown", initViz, { once: true });
}

/* ---------- 同步歌词面板 ---------- */
const lyricBox = { lines: [], idx: -1 };

function parseLrc(text) {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const m = line.match(/\[(\d+):(\d+)(?:\.(\d+))?\](.*)/);
      if (!m) return null;
      return {
        t: parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + (m[3] ? parseFloat("0." + m[3]) : 0),
        text: m[4].trim(),
      };
    })
    .filter((x) => x && x.text);
}

function loadLrc(song) {
  const wrap = $("lyricLines");
  if (!wrap || !song) return;
  wrap.innerHTML = '<div class="lyric-line muted">歌词加载中…</div>';
  lyricBox.lines = [];
  lyricBox.idx = -1;
  fetch(song.lrc)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error("no lrc"))))
    .then((text) => {
      const lines = parseLrc(text);
      lyricBox.lines = lines;
      wrap.innerHTML = lines.length
        ? lines.map((l) => '<p class="lyric-line">' + l.text + "</p>").join("")
        : '<div class="lyric-line muted">LRC 文件暂无有效歌词行</div>';
    })
    .catch(() => {
      wrap.innerHTML = '<div class="lyric-line muted">暂无歌词 · 将完整 LRC 保存为 ' + (song.lrc || "lrc/…") + " 即可显示</div>";
    });
}

function syncLyrics(time) {
  const wrap = $("lyricLines");
  const box = $("lyricScroll");
  if (!wrap || !box || !lyricBox.lines.length) return;
  let idx = -1;
  for (let i = 0; i < lyricBox.lines.length; i++) {
    if (lyricBox.lines[i].t <= time + 0.15) idx = i;
    else break;
  }
  if (idx === lyricBox.idx) return;
  lyricBox.idx = idx;
  const nodes = wrap.querySelectorAll(".lyric-line");
  nodes.forEach((n, i) => n.classList.toggle("cur", i === idx));
  const cur = nodes[idx];
  if (cur) box.scrollTo({ top: cur.offsetTop - box.clientHeight / 2 + cur.clientHeight / 2, behavior: "smooth" });
}

function updateNowPlaying() {
  const s = songs[state.current];
  if (!s) return;
  const cover = $("npCover"), name = $("npName"), meta = $("npMeta");
  if (cover) { cover.src = s.cover; cover.alt = s.name + " 专辑封面"; }
  if (name) name.textContent = s.name;
  if (meta) meta.textContent = "《" + s.album + "》 · " + s.year + " · " + s.artist;
  loadLrc(s);
}

/* ---------- MV 影像 ---------- */
const MV_LIST = [
  { id: "paomo", name: "泡沫", album: "Xposed", year: 2012, video: "videos/paomo.mp4", poster: "images/covers/xposed.jpg", desc: "官方 MV（2012）：玻璃与泡沫意象演绎一触即碎的失恋心事。" },
  { id: "xindexintiao", name: "新的心跳", album: "新的心跳", year: 2015, video: "videos/xindexintiao.mp4", poster: "images/covers/newheartbeat.jpg", desc: "官方 MV（2015）：以心跳般的律动宣告沉睡之后的重新出发。" },
  { id: "duoyuan", name: "多远都要在一起", album: "单曲 / OST 精选", year: 2015, video: "videos/duoyuan.mp4", poster: "images/covers/singles.jpg", desc: "官方 MV（2015）：跨越距离的思念告白，太空视角的经典长镜。" },
  { id: "guangnian", name: "光年之外", album: "单曲 / OST 精选", year: 2016, video: "videos/guangnian.mp4", poster: "images/covers/singles.jpg", desc: "官方 MV（2016）：电影《太空潜航者》中文主题曲，星海相望的浪漫叙事。" },
];

function selectMv(i, autoplay) {
  const m = MV_LIST[i];
  const v = $("mvVideo");
  if (!v || !m) return;
  v.src = m.video;
  v.poster = m.poster;
  v.setAttribute("aria-label", m.name + " 概念影像视频");
  $("mvTitle").textContent = m.name;
  $("mvMeta").textContent = "《" + m.album + "》 · " + m.year + " · 官方 MV";
  $("mvDesc").textContent = m.desc;
  document.querySelectorAll(".mv-item").forEach((el, k) => el.classList.toggle("active", k === i));
  if (autoplay) v.play().catch(() => {});
}

function renderMv() {
  const list = $("mvList");
  if (!list) return;
  list.innerHTML = MV_LIST.map(
    (m, i) =>
      '<button class="mv-item' + (i === 0 ? " active" : "") + '" data-i="' + i + '" aria-label="播放 ' + m.name + ' 概念影像">' +
      '<img src="' + m.poster + '" alt="' + m.name + ' MV 封面" loading="lazy">' +
      '<span class="mv-item-info"><b>' + m.name + "</b><small>" + m.year + " · " + m.album + "</small></span>" +
      '<span class="mv-play" aria-hidden="true">▶</span></button>'
  ).join("");
  selectMv(0, false);
}

function bindMv() {
  const list = $("mvList");
  if (!list) return;
  const activate = (e) => {
    const btn = e.target.closest(".mv-item");
    if (!btn) return;
    selectMv(parseInt(btn.dataset.i, 10), true);
  };
  list.addEventListener("click", activate);
}

/* ---------- 与 APlayer 实例挂钩（异步就绪） ---------- */
function hookPlayer(attempt) {
  if (window.ap) {
    const ap = window.ap;
    ap.on("listswitch", (e) => {
      if (e && typeof e.index === "number") state.current = e.index;
      else state.current = ap.list.index;
      highlightCurrent();
      updateNowPlaying();
    });
    ap.on("play", () => {
      if (viz.ctx && viz.ctx.state === "suspended") viz.ctx.resume();
    });
    ap.audio.addEventListener("timeupdate", () => syncLyrics(ap.audio.currentTime));

    /* 深链：#song-id 或 ?song=id 定位到具体歌曲 */
    const want = decodeURIComponent((location.hash || "").replace(/^#/, "")) ||
      new URLSearchParams(location.search).get("song");
    if (want) {
      const idx = songs.findIndex((s) => s.id === want);
      if (idx >= 0) {
        state.current = idx;
        try { ap.list.switch(idx); } catch (e) {}
        highlightCurrent();
      }
    }
    return;
  }
  if (attempt < 100) setTimeout(() => hookPlayer(attempt + 1), 100);
}

/* ---------- 启动 ---------- */
fetch("docs/memp.json")
  .then((r) => r.json())
  .then((data) => {
    songs = data;
    renderAlbums();
    renderLibrary();
    renderMv();
    bindMv();
    updateNowPlaying();
    bindEvents();
    observeReveals();
    hookPlayer(0);
    drawViz();
  })
  .catch((err) => {
    console.error("memp.json 加载失败", err);
  });
