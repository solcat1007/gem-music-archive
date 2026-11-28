/* ============================================================
   G.E.M. 音乐档案馆 · 播放器
   底座：Gmemp (Meekdai/Gmemp) + Howler.js
   扩展：LRC 同步 / 收藏(localStorage) / 曲库搜索排序 / 紫色可视化 / 快捷键 / 移动端
   ============================================================ */

const MEMP_JSON = "docs/memp.json";
const FAV_KEY = "gem-favs";
const HOWLER_SRC = "https://cdn.jsdelivr.net/npm/howler@2.2.4/dist/howler.min.js";

/* Howler 懒加载：首次播放才拉取，缩短首屏阻塞 */
let howlerPromise = null;
function loadHowler() {
  if (window.Howl) return Promise.resolve();
  if (howlerPromise) return howlerPromise;
  howlerPromise = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = HOWLER_SRC;
    s.onload = resolve;
    s.onerror = resolve;
    document.head.appendChild(s);
  });
  return howlerPromise;
}

/* ---------- 专辑元数据（与 memp.json 共用 albumSlug） ---------- */
const ALBUMS = [
  { slug: "gem2008", name: "G.E.M.", year: 2008, type: "EP", blurb: "首张同名 EP，蜂鸟音乐发行，收录《睡公主》《回忆的沙漏》等 5 首作品。" },
  { slug: "18", name: "18...", year: 2009, type: "录音室专辑", blurb: "首张录音室专辑，《A.I.N.Y.》即出自此碟，唱出十八岁的锋芒。" },
  { slug: "mysecret", name: "MySecret", year: 2010, type: "录音室专辑", blurb: "第二张录音室专辑，《寂寞星球的玫瑰》《我的秘密》写下少女心事。" },
  { slug: "xposed", name: "Xposed", year: 2012, type: "录音室专辑", blurb: "第三张录音室专辑，凭此入围金曲奖最佳国语女歌手，《泡沫》成代表作。" },
  { slug: "newheartbeat", name: "新的心跳", year: 2015, type: "录音室专辑", blurb: "同名主打与《来自天堂的魔鬼》传唱度极高的全创作专辑。" },
  { slug: "cityzoo", name: "摩天动物园", year: 2019, type: "录音室专辑", blurb: "获第 31 届金曲奖评审团奖，《句号》《多美丽》构筑都市寓言。" },
  { slug: "revelation", name: "启示录", year: 2022, type: "录音室专辑", blurb: "第八张全创作专辑，十四封「信件」串起连续剧式概念叙事。" },
  { slug: "revelacion", name: "Revelación", year: 2023, type: "专辑", blurb: "《启示录》西语版企划，向西语世界发出的一封回信。" },
  { slug: "iamgloria", name: "I AM GLORIA", year: 2025, type: "重录专辑", blurb: "重录专辑，标志创作自主阶段的全新起点。" },
  { slug: "singles", name: "单曲 / OST 精选", year: 2026, type: "单曲合辑", blurb: "跨越电影、动画、电竞与综艺的高传唱度单曲与影视 OST。" },
];

/* ---------- 状态 ---------- */
const state = {
  favs: new Set(),
  libFilter: "all",
  libSort: "year",
  libDir: 1,
  query: "",
  plFilter: "all",
  dragging: false,
};

try {
  state.favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
} catch (e) {
  state.favs = new Set();
}

/* ---------- DOM ---------- */
const $ = (id) => document.getElementById(id);
const elms = ["npCover", "npAlbum", "npYear", "npName", "npArtist", "npBlurb", "favBtn",
  "lrcBox", "lrcInner", "waveCanvas",
  "playBtn", "pauseBtn", "prevBtn", "nextBtn", "playlistBtn", "waveBtn", "plClose",
  "progressTrack", "progress", "progressThumb", "timer", "duration",
  "volume", "playlist", "list",
  "searchInput", "sortSelect", "sortDirBtn", "libRows",
  "albumTrack", "miniBar", "miniCover", "miniName", "miniAlbum", "miniPlay", "miniNext", "miniList"];
elms.forEach((e) => (window[e] = $(e)));

let songs = [];
let player = null;

/* ============================================================
   播放器（基于 Gmemp Player 改造）
   ============================================================ */
const Player = function (playlist, index) {
  this.playlist = playlist;
  this.index = index;
  this.lrc = [];
  this.lrcIdx = -1;
  this._raf = null;
  this._analyserReady = false;
};

Player.prototype = {
  play(index) {
    const self = this;
    index = typeof index === "number" ? index : self.index;
    const data = self.playlist[index];
    if (!data) return;

    if (typeof Howl === "undefined") {
      loadHowler().then(() => {
        if (window.Howler) Howler.volume(state.vol || 0.8);
        self.play(index);
      });
      return;
    }

    let sound = data.howl;
    if (!sound) {
      sound = data.howl = new Howl({
        src: [data.mp3],
        html5: false, // Web Audio：保证可视化 + CORS(jsDelivr 全开放)
        onplay() {
          duration.innerHTML = formatTime(Math.round(sound.duration()));
          self._startStep();
          self._setupAnalyser();
          drawWave();
          playBtn.style.display = "none";
          pauseBtn.style.display = "grid";
          miniPlay.classList.add("playing");
        },
        onend() {
          self.skip("next");
        },
        onpause() {
          playBtn.style.display = "grid";
          pauseBtn.style.display = "none";
          miniPlay.classList.remove("playing");
        },
        onstop() {
          playBtn.style.display = "grid";
          pauseBtn.style.display = "none";
        },
        onseek() {
          self._startStep();
        },
        onloaderror(_id, err) {
          toast("音频加载失败：" + err);
        },
        onplayerror(_id, err) {
          toast("播放失败：" + err);
        },
      });
    }

    sound.play();
    self.index = index;
    self._loadLrc(data);
    self._renderNow(data);
    self._highlightRows();
    self._mediaSession(data);
  },

  pause() {
    const sound = this.playlist[this.index].howl;
    if (sound) sound.pause();
  },

  toggle() {
    const sound = this.playlist[this.index] && this.playlist[this.index].howl;
    if (sound && sound.playing()) this.pause();
    else this.play();
  },

  /* 音乐语义：next = 下一首（index+1） */
  skip(direction) {
    let index = this.index + (direction === "next" ? 1 : -1);
    if (index >= this.playlist.length) index = 0;
    if (index < 0) index = this.playlist.length - 1;
    this.skipTo(index);
  },

  skipTo(index) {
    const cur = this.playlist[this.index];
    if (cur && cur.howl) cur.howl.stop();
    progress.style.width = "0%";
    progressThumb.style.left = "0%";
    this.play(index);
  },

  volume(val) {
    state.vol = val;
    if (window.Howler) Howler.volume(val);
    volume.value = Math.round(val * 100);
  },

  seek(per) {
    const sound = this.playlist[this.index] && this.playlist[this.index].howl;
    if (!sound || !sound.duration()) return;
    const pos = sound.duration() * per;
    sound.seek(pos);
    this._updateProgress(pos, sound.duration());
    this._syncLrc(pos);
  },

  /* ---------- 内部 ---------- */
  _startStep() {
    const self = this;
    if (self._raf) return;
    const loop = () => {
      const sound = self.playlist[self.index] && self.playlist[self.index].howl;
      if (!sound) { self._raf = null; return; }
      const seek = sound.seek() || 0;
      if (!state.dragging) {
        self._updateProgress(seek, sound.duration());
        self._syncLrc(seek);
      }
      if (sound.playing()) {
        self._raf = requestAnimationFrame(loop);
      } else {
        self._raf = null;
      }
    };
    self._raf = requestAnimationFrame(loop);
  },

  _updateProgress(seek, dur) {
    timer.innerHTML = formatTime(Math.round(seek));
    if (dur) {
      const per = (seek / dur) * 100 || 0;
      progress.style.width = per + "%";
      progressThumb.style.left = per + "%";
    }
  },

  _renderNow(data) {
    npCover.src = data.pic;
    npCover.alt = data.name + " 封面";
    npAlbum.textContent = data.album;
    npYear.textContent = data.year;
    npName.textContent = data.name;
    npArtist.textContent = data.artist;
    npBlurb.textContent = data.blurb || "";
    favBtn.classList.toggle("on", state.favs.has(data.id));
    favBtn.textContent = state.favs.has(data.id) ? "♥" : "♡";

    miniCover.src = data.pic;
    miniName.textContent = data.name;
    miniAlbum.textContent = data.album + " · " + data.year;

    document.title = data.name + " - G.E.M. 音乐档案馆";
    if (history.replaceState) history.replaceState(null, "", "#" + data.id);
  },

  _highlightRows() {
    document.querySelectorAll(".list-song.current").forEach((n) => n.classList.remove("current"));
    document.querySelectorAll(".lib-row.song-row.current").forEach((n) => n.classList.remove("current"));
    const row = document.querySelector('#list [data-idx="' + this.index + '"]');
    if (row) {
      row.classList.add("current");
      const box = list;
      if (row.offsetTop < box.scrollTop || row.offsetTop > box.scrollTop + box.clientHeight - 60) {
        box.scrollTo({ top: row.offsetTop - box.clientHeight / 2 + 20, behavior: "smooth" });
      }
    }
    const libRow = document.querySelector('#libRows [data-idx="' + this.index + '"]');
    if (libRow) libRow.classList.add("current");
  },

  /* LRC */
  _loadLrc(data) {
    const self = this;
    self.lrc = [];
    self.lrcIdx = -1;
    lrcInner.innerHTML = "";
    if (!data.lrc) return;
    fetch(data.lrc)
      .then((r) => (r.ok ? r.text() : ""))
      .then((text) => {
        if (self.playlist[self.index].id !== data.id) return;
        self.lrc = parseLrc(text);
        self.lrc.forEach((line, i) => {
          const div = document.createElement("div");
          div.className = "lrc-line";
          div.textContent = line.text;
          div.dataset.i = i;
          lrcInner.appendChild(div);
        });
        const sound = data.howl;
        self._syncLrc(sound ? sound.seek() || 0 : 0);
      })
      .catch(() => {});
  },

  _syncLrc(seek) {
    if (!this.lrc.length) return;
    let idx = -1;
    for (let i = 0; i < this.lrc.length; i++) {
      if (this.lrc[i].t <= seek) idx = i;
      else break;
    }
    if (idx === this.lrcIdx) return;
    this.lrcIdx = idx;
    const lines = lrcInner.children;
    for (let i = 0; i < lines.length; i++) lines[i].classList.toggle("active", i === idx);
    if (idx >= 0 && lines[idx]) {
      const boxRect = lrcBox.getBoundingClientRect();
      const elRect = lines[idx].getBoundingClientRect();
      const top = lrcBox.scrollTop + (elRect.top - boxRect.top) - lrcBox.clientHeight / 2 + elRect.height / 2;
      lrcBox.scrollTo({ top, behavior: "smooth" });
    }
  },

  /* 紫色可视化 */
  _setupAnalyser() {
    if (this._analyserReady || typeof Howler === "undefined" || !Howler.ctx) return;
    this.analyser = Howler.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(this.bufferLength);
    Howler.masterGain.connect(this.analyser);
    this._analyserReady = true;
    drawWave();
  },

  /* 手机系统媒体控制 */
  _mediaSession(data) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: data.name,
      artist: data.artist,
      album: data.album,
      artwork: [{ src: data.pic, sizes: "600x600", type: "image/svg+xml" }],
    });
    navigator.mediaSession.setActionHandler("play", () => this.play());
    navigator.mediaSession.setActionHandler("pause", () => this.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => this.skip("prev"));
    navigator.mediaSession.setActionHandler("nexttrack", () => this.skip("next"));
  },
};

/* ============================================================
   工具
   ============================================================ */
function formatTime(secs) {
  const m = Math.floor(secs / 60) || 0;
  const s = Math.floor(secs - m * 60) || 0;
  return m + ":" + (s < 10 ? "0" : "") + s;
}

function parseLrc(text) {
  const out = [];
  text.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);
    if (m) out.push({ t: parseInt(m[1], 10) * 60 + parseFloat(m[2]), text: m[3].trim() });
  });
  return out.filter((x) => x.text).sort((a, b) => a.t - b.t);
}

function loadingDone() { /* 预留：加载指示 */ }

function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.style.cssText =
      "position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:99;" +
      "background:rgba(124,58,237,.92);color:#fff;padding:10px 18px;border-radius:12px;font-size:13px;" +
      "box-shadow:0 10px 30px rgba(0,0,0,.4);transition:opacity .4s";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = "1";
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.style.opacity = "0"), 2600);
}

function saveFavs() {
  localStorage.setItem(FAV_KEY, JSON.stringify([...state.favs]));
}

function toggleFav(id) {
  if (state.favs.has(id)) state.favs.delete(id);
  else state.favs.add(id);
  saveFavs();
  renderPlaylist();
  renderLibrary();
  if (player) {
    const cur = songs[player.index];
    favBtn.classList.toggle("on", state.favs.has(cur.id));
    favBtn.textContent = state.favs.has(cur.id) ? "♥" : "♡";
  }
}

/* ============================================================
   可视化绘制（紫色律动条）—— 仅播放时逐帧绘制
   ============================================================ */
let waveRAF = null;

function drawWave() {
  if (waveRAF) return;
  const canvas = waveCanvas;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const loop = () => {
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cur = player && player.playlist[player.index];
    const playing = !!(cur && cur.howl && cur.howl.playing());

    ctx.clearRect(0, 0, W, H);

    if (playing && player.analyser) {
      player.analyser.getByteFrequencyData(player.dataArray);
      const data = player.dataArray;
      const n = 64;
      const step = Math.floor(data.length / n) || 1;
      const barW = W / n;
      const grad = ctx.createLinearGradient(0, H, 0, 0);
      grad.addColorStop(0, "rgba(124,58,237,0.85)");
      grad.addColorStop(0.6, "rgba(168,85,247,0.9)");
      grad.addColorStop(1, "rgba(217,70,239,1)");
      ctx.fillStyle = grad;
      for (let i = 0; i < n; i++) {
        const v = data[i * step] / 255;
        const h = Math.max(3, v * H * 0.92);
        ctx.fillRect(i * barW + 1, H - h, barW - 3, h);
      }
      waveRAF = requestAnimationFrame(loop);
    } else {
      /* 空闲：画一条静态基线后停表，节省主线程 */
      ctx.fillStyle = "rgba(168,85,247,0.35)";
      for (let i = 0; i < 48; i++) {
        const h = 4 + ((i * 7919) % 13);
        ctx.fillRect((W / 48) * i + 1, H - h, W / 48 - 3, h);
      }
      waveRAF = null;
    }
  };
  waveRAF = requestAnimationFrame(loop);
}

/* ============================================================
   渲染：播放列表 / 曲库 / 专辑
   ============================================================ */
function renderPlaylist() {
  const rows = [];
  songs.forEach((s, i) => {
    if (state.plFilter === "fav" && !state.favs.has(s.id)) return;
    rows.push(
      '<div class="list-song' + (player && player.index === i ? " current" : "") + '" data-idx="' + i + '">' +
      '<span class="s-name">' + s.name + '</span><span class="s-album">' + s.album + '</span>' +
      '<button class="fav-mini' + (state.favs.has(s.id) ? " on" : "") + '" title="收藏">♥</button></div>'
    );
  });
  list.innerHTML = rows.join("");
}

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
    libRows.innerHTML = '<div class="lib-empty">没有符合条件的歌曲</div>';
    return;
  }

  libRows.innerHTML = rows
    .map(({ s, i }, k) =>
      '<div class="lib-row song-row' + (player && player.index === i ? " current" : "") + '" data-idx="' + i + '">' +
      '<span class="cell-idx">' + (k + 1) + "</span>" +
      '<span class="cell-name"><b>' + s.name + "</b><small>" + s.artist + "</small></span>" +
      '<span class="cell-album">' + s.album + '</span><span class="cell-year">' + s.year + "</span>" +
      '<button class="fav-mini' + (state.favs.has(s.id) ? " on" : "") + '" title="收藏">♥</button></div>'
    )
    .join("");
}

function renderAlbums() {
  const counts = {};
  songs.forEach((s) => (counts[s.albumSlug] = (counts[s.albumSlug] || 0) + 1));
  albumTrack.innerHTML = ALBUMS.map(
    (a) =>
      '<article class="album-card reveal" data-name="' + a.name + '">' +
      '<img src="images/covers/' + a.slug + '.svg" alt="' + a.name + ' 封面" width="600" height="600">' +
      "<h3>" + a.name + "</h3>" +
      '<div class="album-meta"><span>' + a.year + " · " + a.type + "</span><span>档案收录 " + (counts[a.slug] || 0) + " 首</span></div>" +
      '<p class="album-blurb">' + a.blurb + "</p></article>"
  ).join("");
  observeReveals();
}

/* ============================================================
   入场动效
   ============================================================ */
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

/* ============================================================
   事件绑定
   ============================================================ */
function bindEvents() {
  /* 列表事件委托 */
  list.addEventListener("click", (e) => {
    const row = e.target.closest(".list-song");
    if (!row) return;
    const i = parseInt(row.dataset.idx, 10);
    if (e.target.closest(".fav-mini")) toggleFav(songs[i].id);
    else player.skipTo(i);
  });
  libRows.addEventListener("click", (e) => {
    const row = e.target.closest(".song-row");
    if (!row) return;
    const i = parseInt(row.dataset.idx, 10);
    if (e.target.closest(".fav-mini")) toggleFav(songs[i].id);
    else player.skipTo(i);
  });
  albumTrack.addEventListener("click", (e) => {
    const card = e.target.closest(".album-card");
    if (!card) return;
    searchInput.value = card.dataset.name;
    state.query = card.dataset.name;
    renderLibrary();
    document.getElementById("library").scrollIntoView({ behavior: "smooth" });
  });

  playBtn.addEventListener("click", () => player.play());
  pauseBtn.addEventListener("click", () => player.pause());
  prevBtn.addEventListener("click", () => player.skip("prev"));
  nextBtn.addEventListener("click", () => player.skip("next"));

  favBtn.addEventListener("click", () => toggleFav(songs[player.index].id));

  playlistBtn.addEventListener("click", () => playlist.classList.toggle("open"));
  plClose.addEventListener("click", () => playlist.classList.remove("open"));
  miniList.addEventListener("click", () => playlist.classList.toggle("open"));

  waveBtn.addEventListener("click", () => {
    const wrap = document.querySelector(".wave-wrap");
    const hidden = wrap.style.display === "none";
    wrap.style.display = hidden ? "block" : "none";
    waveBtn.classList.toggle("active", hidden);
  });

  /* 进度条拖拽 */
  const ratio = (e) => {
    const r = progressTrack.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };
  progressTrack.addEventListener("pointerdown", (e) => {
    state.dragging = true;
    progressTrack.setPointerCapture(e.pointerId);
    player.seek(ratio(e));
  });
  progressTrack.addEventListener("pointermove", (e) => {
    if (state.dragging) player.seek(ratio(e));
  });
  progressTrack.addEventListener("pointerup", (e) => {
    state.dragging = false;
    try { progressTrack.releasePointerCapture(e.pointerId); } catch (err) {}
    player._startStep();
  });
  progressTrack.addEventListener("pointercancel", () => (state.dragging = false));

  /* 音量 */
  volume.addEventListener("input", () => player.volume(volume.value / 100));

  /* 播放列表筛选 */
  document.querySelectorAll("[data-plfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.plFilter = btn.dataset.plfilter;
      document.querySelectorAll("[data-plfilter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderPlaylist();
    });
  });

  /* 曲库 */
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

  /* 迷你条 */
  miniPlay.addEventListener("click", () => player.toggle());
  miniNext.addEventListener("click", () => player.skip("next"));

  /* 键盘快捷键 */
  document.addEventListener("keydown", (e) => {
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea") return;

    switch (e.key) {
      case " ":
        e.preventDefault();
        player.toggle();
        break;
      case "ArrowLeft":
        e.preventDefault();
        player.skip("prev");
        break;
      case "ArrowRight":
        e.preventDefault();
        player.skip("next");
        break;
      case "ArrowUp":
        e.preventDefault();
        player.volume(Math.min(1, (parseInt(volume.value, 10) + 5) / 100));
        break;
      case "ArrowDown":
        e.preventDefault();
        player.volume(Math.max(0, (parseInt(volume.value, 10) - 5) / 100));
        break;
      case "l":
      case "L":
        playlist.classList.toggle("open");
        break;
      case "w":
      case "W":
        waveBtn.click();
        break;
      default:
        break;
    }
  });
}

/* ============================================================
   启动
   ============================================================ */
fetch(MEMP_JSON)
  .then((r) => r.json())
  .then((data) => {
    songs = data;

    let start = 0;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash) {
      const byId = songs.findIndex((s) => s.id === hash);
      const byNum = parseInt(hash, 10);
      if (byId >= 0) start = byId;
      else if (!isNaN(byNum) && byNum >= 0 && byNum < songs.length) start = byNum;
    }

    player = new Player(songs, start);
    state.vol = 0.8;
    volume.value = 80;

    renderPlaylist();
    bindEvents();
    /* 分片渲染，减少主线程长任务 */
    setTimeout(() => {
      renderLibrary();
      renderAlbums();
    }, 0);

    /* 初始化展示（不自动播放，等待用户手势） */
    const s = songs[start];
    player._renderNow(s);
    player._loadLrc(s);
    duration.textContent = formatTime(s.duration || 0);
    drawWave();
  })
  .catch((err) => {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<div style="padding:20px;text-align:center;color:#f5d0fe">memp.json 加载失败：' + err + "</div>"
    );
  });
