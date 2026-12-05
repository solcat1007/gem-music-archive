/* ============================================================
   G.E.M. 音乐档案馆 · 藏品编年视图 v1.0
   - 目标：把「档案馆」的收藏属性与文化氛围重新带回站点
   - 数据：docs/memp.json（与播放器同一份曲库，不另造数据）
   - 零依赖；不改动播放器及其 MV 联动逻辑
   ============================================================ */
(function () {
  'use strict';

  var DATA_URL = './docs/memp.json?v=2';
  var btn = document.getElementById('gemArchiveBtn');
  var panel = document.getElementById('gemArchive');
  var closeBtn = document.getElementById('gemArchiveClose');
  var ledger = document.getElementById('gaLedger');
  var foot = document.getElementById('gaFoot');
  if (!btn || !panel || !closeBtn || !ledger) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '').replace(/[（(].*?[）)]/g, '').replace(/\s+/g, '').toLowerCase();
  }
  function mmss(sec) {
    var n = Number(sec) || 0;
    return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2);
  }

  var groups = null; // [{slug, album, date, year, cover, songs:[]}]

  function build(data) {
    var map = {};
    (data || []).forEach(function (s) {
      var k = s.albumSlug || s.album || 'misc';
      if (!map[k]) map[k] = {
        slug: k, album: s.album || '未命名馆藏', date: s.date || '', year: s.year || '',
        cover: s.cover || '', songs: []
      };
      map[k].songs.push(s);
    });
    groups = Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    return groups;
  }

  function render() {
    var html = '';
    groups.forEach(function (g, i) {
      var cat = 'CAT. ' + ('00' + (i + 1)).slice(-3);
      html += '<article class="ga-era">' +
        '<div class="ga-year"><b>' + esc(g.year) + '</b><span>' + esc(g.date) + '</span><div class="ga-cat">' + cat + '</div></div>' +
        '<img class="ga-cover" src="' + esc(g.cover) + '" alt="' + esc(g.album) + ' 专辑封面" loading="lazy" ' +
        'onerror="this.onerror=null;this.src=\'images/covers/covers.jpg\'">' +
        '<div class="ga-body"><h3>' + esc(g.album) + '</h3>' +
        '<p class="ga-meta">' + esc(g.date) + ' · 馆藏 ' + g.songs.length + ' 首</p><ul class="ga-tracks">';
      g.songs.forEach(function (s, j) {
        html += '<li><span class="ga-tno">' + ('0' + (j + 1)).slice(-2) + '</span>' +
          '<span class="ga-tinfo"><span class="ga-tname">' + esc(s.name) + '</span>' +
          '<span class="ga-blurb">' + esc(s.blurb || '') + ' · ' + mmss(s.duration) + '</span></span>' +
          '<button type="button" class="ga-play" data-name="' + esc(s.name) + '" aria-label="试听 ' + esc(s.name) + '">▶ 试听</button></li>';
      });
      html += '</ul></div></article>';
    });
    ledger.innerHTML = html;
    var total = groups.reduce(function (n, g) { return n + g.songs.length; }, 0);
    foot.innerHTML = '本编年按曲库中的发行日期整理，共 ' + groups.length + ' 辑 · ' + total +
      ' 首馆藏录音；曲目说明取自曲库元数据。音频与影像版权归原版权方及艺人所有，本页仅作非商业收藏整理。' +
      '<br>播放器与 MV 背景保持独立，点击「▶ 试听」将返回播放台并定位到对应曲目。';
  }

  function waitPlayer(cb, attempt) {
    attempt = attempt || 0;
    if (window.ap && window.ap.list && window.ap.list.audios) { cb(window.ap); return; }
    if (attempt < 60) setTimeout(function () { waitPlayer(cb, attempt + 1); }, 100);
  }

  function listen(name) {
    close();
    waitPlayer(function (ap) {
      var name2 = decodeURIComponent(name);
      var i = ap.list.audios.findIndex(function (a) { return norm(a.name) === norm(name2); });
      if (i < 0) i = ap.list.audios.findIndex(function (a) { return norm(a.name).indexOf(norm(name2)) >= 0; });
      if (i >= 0) {
        try { ap.list.switch(i); } catch (e) {}
        try { ap.play(); } catch (e) {}
      }
    });
  }

  function open() {
    panel.hidden = false;
    document.body.classList.add('ga-open');
    btn.setAttribute('aria-expanded', 'true');
    panel.scrollTop = 0;
    closeBtn.focus();
    try {
      var u = new URL(location.href);
      u.searchParams.set('view', 'archive');
      history.replaceState(null, '', u.toString());
    } catch (e) {}
  }

  function close() {
    panel.hidden = true;
    document.body.classList.remove('ga-open');
    btn.setAttribute('aria-expanded', 'false');
    try {
      var u = new URL(location.href);
      u.searchParams.delete('view');
      history.replaceState(null, '', u.toString());
    } catch (e) {}
    btn.focus();
  }

  btn.addEventListener('click', function () { panel.hidden ? open() : close(); });
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) close();
  });
  ledger.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.ga-play') : null;
    if (t) listen(encodeURIComponent(t.getAttribute('data-name')));
  });

  fetch(DATA_URL).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(function (d) {
    if (!Array.isArray(d) || !d.length) throw new Error('empty');
    build(d);
    render();
  }).catch(function (err) {
    ledger.innerHTML = '<p class="ga-error">曲库元数据加载失败（' + esc(err.message) + '），请刷新页面重试。</p>';
  });

  // 深链：?view=archive 直接进入编年视图
  try {
    if (new URLSearchParams(location.search).get('view') === 'archive') open();
  } catch (e) {}
})();
