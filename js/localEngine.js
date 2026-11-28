// [GEM档案站适配] 多源音频路由：同源 media/ 优先（GitHub Pages 随站发布），
// 国内镜像 / jsDelivr / GitHub raw 依次兜底，解决部分地区 CDN 不可达导致无法播放的问题
var AUDIO_SOURCES = [
  "media/",
  "https://cdn.jsdmirror.com/gh/solcat1007/gem-music-archive@v1.1.0/media/",
  "https://cdn.jsdelivr.net/gh/solcat1007/gem-music-archive@v1.1.0/media/",
  "https://raw.githubusercontent.com/solcat1007/gem-music-archive/v1.1.0/media/"
];

var songSources = localMusic.map(item => {
  var file = item.url.split("/").pop();
  return AUDIO_SOURCES.map(base => base + file);
});

var encodedLocalMusic = localMusic.map((item, i) => ({
  name: item.name,
  artist: item.artist,
  url: encodeNonAscii(songSources[i][0]),
  cover: encodeNonAscii(item.cover),
  lrc: encodeNonAscii(item.lrc)
}));

document.getElementById('heoMusic-page').classList.add('localMusic');

function encodeNonAscii(str) {
  return str.replace(/[^\x00-\x7F]/g, function(c) {
    return encodeURIComponent(c);
  });
}

const ap = new APlayer({
  container: document.getElementById('heoMusic-page'),
  lrcType: 3,
  preload: 'metadata', // [GEM档案站适配] 不整首预载，避免拖垮首屏
  audio: encodedLocalMusic,
  listFolded: window.innerWidth < 768 ? true : false
});

// [GEM档案站适配] 暴露实例给档案区脚本；crossOrigin 供 Web Audio 可视化使用
window.ap = ap;
try { ap.audio.crossOrigin = "anonymous"; } catch (e) {}

// [GEM档案站适配] 音源容错：当前来源加载失败时自动切换下一个来源重试
var srcTries = localMusic.map(() => 0);
ap.audio.addEventListener("error", function () {
  var i = ap.list.index;
  if (!songSources[i]) return;
  var next = ++srcTries[i];
  if (next >= AUDIO_SOURCES.length) return; // 所有来源均失败，交给播放器默认提示
  ap.list.audios[i].url = encodeNonAscii(songSources[i][next]);
  ap.list.switch(i);
  ap.play();
});

heo.setupMediaSessionHandlers(ap);