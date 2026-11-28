var encodedLocalMusic = localMusic.map(item => ({
  name: item.name,
  artist: item.artist,
  url: encodeNonAscii(item.url),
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

heo.setupMediaSessionHandlers(ap);