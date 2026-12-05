#!/usr/bin/env python3
"""gem-music-archive 冒烟测试：藏品编年视图 + 播放器共存
用法: python3 tests/smoke_archive.py
依赖: playwright / chromium
验证：编年视图渲染 10 辑 30 首、封面可用、深链、Esc 关闭、试听回到播放台、零 pageerror。
"""
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    srv = serve()
    base = f"http://127.0.0.1:{srv.server_port}/"
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base, wait_until="domcontentloaded", timeout=45000)
        assert "音乐档案馆" in page.title()

        # 播放台仍在
        player = page.locator("#heoMusic-page")
        assert player.count() == 1, "播放台容器缺失"

        # 打开编年
        btn = page.locator("#gemArchiveBtn")
        btn.click()
        page.wait_for_function("document.querySelectorAll('.ga-era').length > 0", timeout=10000)
        eras = page.locator(".ga-era").count()
        tracks = page.locator(".ga-tracks li").count()
        assert eras == 10, f"编年辑数异常: {eras}"
        assert tracks == 30, f"馆藏曲目数异常: {tracks}"
        assert page.locator(".theme-float").is_hidden(), "编年视图打开时主题按钮仍遮挡返回按钮"
        page.evaluate("() => document.querySelectorAll('.ga-cover').forEach(i => { i.loading = 'eager'; })")
        page.wait_for_function(
            "() => { const e = [...document.querySelectorAll('.ga-cover')]; "
            "return e.length === 10 && e.every(i => i.complete && i.naturalWidth > 0); }",
            timeout=20000)
        covers_ok = page.locator(".ga-cover").evaluate_all(
            "els => els.filter(e => e.complete && e.naturalWidth > 0).length")
        assert covers_ok == 10, f"封面加载数异常: {covers_ok}/10"

        # 试听：回到播放台并定位曲目
        page.locator(".ga-play").first.click()
        page.wait_for_timeout(800)
        assert page.locator("#gemArchive").is_hidden(), "试听后未返回播放台"

        # 深链 ?view=archive
        page.goto(base + "?view=archive", wait_until="domcontentloaded", timeout=45000)
        page.wait_for_function("document.querySelectorAll('.ga-era').length > 0", timeout=10000)
        assert not page.locator("#gemArchive").is_hidden(), "深链未打开编年视图"
        page.keyboard.press("Escape")
        assert page.locator("#gemArchive").is_hidden(), "Esc 未关闭编年视图"

        assert not errors, f"存在 pageerror: {errors}"
        browser.close()
    srv.shutdown()
    print(f"PASS: 编年 {eras} 辑 / {tracks} 首 / 封面 {covers_ok} 张 / 试听 / 深链 / Esc / 零 pageerror")


if __name__ == "__main__":
    main()
