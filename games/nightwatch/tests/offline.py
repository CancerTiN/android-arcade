"""Run the same HTML, JS and CSS as the WebView in an offline, touch-enabled browser."""
import json
import sys
import tomllib
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1])
HOME = "https://nightwatch.invalid/"
KEY = "arcade.nightwatch.dev.run.1"
META = tomllib.loads((GAME / "game.toml").read_text())


def play_round(page, snap):
    """An accelerated keyboard patrol with upgrade choices through the actual UI."""
    page.tap("#start")
    first_boss = None
    current = None
    selected = 0
    for i in range(330):
        if page.is_visible("#shade"):
            if current:
                page.keyboard.up(current)
                current = None
            cards = page.locator(".card")
            if not cards.count():
                break
            names = cards.locator("b").all_inner_texts()
            hp = int(page.inner_text("#hp").split("/")[0])
            priorities = ["重箭", "连射", "齐射", "穿林", "暖炉", "逐风"]
            if hp <= 3:
                priorities.insert(0, "暖炉")
            cards.nth(min(range(3), key=lambda n: priorities.index(names[n]))).tap()
            selected += 1
        direction = ("ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp")[((i + 2) // 5) % 4]
        if direction != current:
            if current:
                page.keyboard.up(current)
            page.keyboard.down(direction)
            current = direction
        page.clock.run_for(450)
        if i == 99:
            snap("midnight")
        if first_boss is None and page.is_visible("#boss"):
            first_boss = i
        if first_boss is not None and i == first_boss + 4:
            snap("boss")
    heading = page.inner_text("#heading")
    assert selected and first_boss is not None and heading in ("夜巡结束", "守到黎明"), (heading, selected, first_boss)
    assert page.evaluate("(key) => localStorage.getItem(key)", KEY) is None
    snap("result")
    print("APK 资源整局演练", heading, page.inner_text("#summary"), "强化", selected)
    page.tap("#actions .gold")
    assert page.inner_text("#lv") == "Lv. 1" and not page.is_visible("#shade")


def exercise(browser):
    errors, requests = [], []
    context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                                  has_touch=True, offline=True, service_workers="block")
    files = {HOME + ("" if p.name == "index.html" else p.name): p
             for p in (GAME / "assets").iterdir() if p.is_file()}

    packaged = "--apk" in sys.argv
    if packaged:
        with zipfile.ZipFile(OUT / "nightwatch-dev.apk") as apk:
            resources = {url: apk.read("assets/" + p.name) for url, p in files.items()}
            assert all(resources[url] == p.read_bytes() for url, p in files.items())

    def asset(route):
        url = route.request.url
        requests.append(url)
        if url in files:
            if packaged:
                mime = {".js": "application/javascript", ".html": "text/html", ".css": "text/css"}
                route.fulfill(body=resources[url], content_type=mime[files[url].suffix] + "; charset=utf-8")
            else:
                route.fulfill(path=files[url])
        else:
            errors.append("unexpected request " + url)
            route.abort()

    context.route("**/*", asset)
    page = context.new_page()
    page.set_default_timeout(4000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.clock.install(time=datetime(2026, 1, 1, tzinfo=timezone.utc))
    page.clock.pause_at(datetime(2026, 1, 1, 0, 1, tzinfo=timezone.utc))
    page.goto(HOME)
    touch = context.new_cdp_session(page)

    def drag(event, x=0, y=0):
        points = [{"x": x, "y": y}] if event != "touchEnd" else []
        touch.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": points})

    def saved():
        return json.loads(page.evaluate("(key) => localStorage.getItem(key)", KEY))

    def snap(name):
        page.screenshot(path=OUT / (name + ".png"))

    assert page.evaluate("!navigator.onLine")
    assert set(requests) == set(files) and not errors, (requests, errors)
    page.clock.run_for(200)
    snap("camp")
    page.tap("#start")
    page.clock.run_for(1400)
    assert saved()["version"] == META["save"]["schema_version"]
    assert page.inner_text("#kills") == "3", (saved(), errors)
    drag("touchStart", 190, 660)
    drag("touchMove", 142, 708)
    page.clock.run_for(600)
    drag("touchEnd")
    choices = page.locator(".card")
    assert choices.count() == 3, (saved(), errors)
    before = saved()
    assert before["mode"] == "level"
    snap("choices")
    page.reload()
    page.tap("#start")
    assert saved() == before and choices.count() == 3
    choices.nth(1).tap()
    assert saved()["level"] == 2 and saved()["buffs"][before["choices"][1]] == 1
    drag("touchStart", 130, 500)
    drag("touchMove", 180, 500)
    page.clock.run_for(1100)
    snap("patrol")
    drag("touchEnd")
    page.tap("#pause")
    after = saved()
    assert after["player"]["x"] > before["player"]["x"] + 80
    assert page.is_visible("#shade")
    page.clock.run_for(1800)
    assert saved() == after
    page.reload()
    assert page.inner_text("#start") == "继续夜巡"
    page.tap("#start")
    page.clock.run_for(320)
    page.evaluate("window.pausePatrol()")
    assert abs(saved()["time"] - after["time"] - 0.32) < .05
    page.tap("#actions .dark")
    page.set_viewport_size({"width": 320, "height": 568})
    page.clock.run_for(220)
    snap("compact")
    assert page.locator("#tip").bounding_box()["y"] < 554
    page.set_viewport_size({"width": 390, "height": 844})
    page.clock.run_for(240)
    snap("resized")
    assert 735 < page.locator("#tip").bounding_box()["y"] < 812
    if packaged:
        page.evaluate("localStorage.clear()")
        page.reload()
        play_round(page, snap)
        page.tap("#pause")  # Freeze normal pagehide saving before injecting a damaged slot.
    page.evaluate("(key) => localStorage.setItem(key, 'broken')", KEY)
    page.reload()
    assert page.is_visible("#warning")
    page.tap("#start")
    assert page.evaluate("(key) => localStorage.getItem(key)", KEY) == "broken"
    assert not errors, errors
    context.close()
    print("离线冷启动、单指移动、升级选择、暂停续玩、坏档保护通过，外部请求 0")


with sync_playwright() as pw:
    with pw.chromium.launch(channel="chrome") as chrome:
        exercise(chrome)
