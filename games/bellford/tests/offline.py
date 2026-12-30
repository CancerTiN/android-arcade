"""Drive the production landscape page with touch events in an offline Chrome."""
import json
import math
from pathlib import Path
import sys
import time
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]).resolve()
APK = "--apk" in sys.argv
ORIGIN = "https://bellford.invalid/"
SLOT = "bellford.adventure.v1"
OUT.mkdir(exist_ok=True, parents=True)


def resources():
    names = ("assets/index.html", "res/raw/bridge.js")
    files = [(ROOT / n).read_bytes() for n in names]
    if APK:
        with ZipFile(OUT / "bellford-dev.apk") as apk:
            packed = [apk.read(n) for n in names]
            assert packed == files, "游戏或文件适配器已更新，请重新构建 APK"
            files = packed
    html, bridge = (f.decode("utf-8") for f in files)
    assert "data-handheld" in html and "window.playtest" not in html
    assert html.count("<script>") == 1
    # Mirror MainActivity.preparePage. Use a MessageChannel instead of the
    # Android document picker, so both adapters run without a device.
    policy = ("<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; "
              "frame-src 'none'; base-uri 'none'; form-action 'none'; img-src data: blob:; "
              "style-src 'unsafe-inline'; script-src 'nonce-YmVsbGZvcmQ='\">")
    tag = '<script nonce="YmVsbGZvcmQ=">'
    return html.replace("<head>", "<head>" + policy).replace("<script>", tag + bridge + "</script>" + tag)


def check(browser):
    content = resources()
    ctx = browser.new_context(viewport={"width": 844, "height": 390}, has_touch=True,
                              is_mobile=True, offline=True, device_scale_factor=1.5)
    page = ctx.new_page()
    cdp = ctx.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("request", lambda r: errors.append("远程请求 " + r.url) if
            r.url.startswith(("http:", "https:")) and r.url != ORIGIN else None)
    page.route(ORIGIN, lambda route: route.fulfill(body=content, content_type="text/html; charset=utf-8"))
    page.set_default_timeout(12000)

    def expect(expression):
        # Playwright's wait_for_function calls eval, disabled by the app CSP.
        deadline = time.monotonic() + 6
        while not page.evaluate(expression):
            assert time.monotonic() < deadline, (expression, errors)
            page.wait_for_timeout(60)

    def load():
        page.goto(ORIGIN)
        page.wait_for_selector("#start .primary")
        assert page.evaluate('!window.playtest && !!document.querySelector("#scene").getContext("webgl2")')
        page.evaluate("""() => {
            const ports = new MessageChannel()
            window.files = ports.port1
            window.requests = []
            window.pulses = 0
            files.onmessage = event => {
                if (event.data === 'pulse') pulses++
                else requests.push(JSON.parse(event.data))
            }
            window.postMessage("bellford:files", location.origin, [ports.port2])
        }""")

    def snap(name):
        page.screenshot(path=OUT / ("mobile-" + name + ".png"), animations="disabled")

    def selector(action):
        return action if action.startswith("#") else f'[data-action="{action}"]'

    def tap(action):
        page.locator(selector(action) + ":visible").first.tap()

    def center(action):
        box = page.locator(selector(action) + ":visible").first.bounding_box()
        return (box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)

    def touches(event, *points, first=1):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch" + event, "touchPoints": [
            {"x": x, "y": y, "id": i + first} for i, (x, y) in enumerate(points)]})

    def save():
        return page.evaluate("key => JSON.parse(localStorage.getItem(key))", SLOT)

    def send(status, payload):
        page.evaluate("data => files.postMessage(JSON.stringify(data))", [status, payload])

    def hit_check():
        misses = page.evaluate("""() => Array.from(document.querySelectorAll(
          '#hud button, #popup .close, #start button')).filter(el => {
            const r=el.getBoundingClientRect()
            if (!r.width || !r.height || el.disabled || el.closest('[hidden]')) return false
            if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) return true
            return !el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))
        }).map(el => el.id || el.dataset.action)""")
        assert not misses, misses

    load()
    page.wait_for_timeout(850)
    hit_check()
    snap("title")
    tap("new")
    page.fill("#heroName", "小渡")
    tap("start-1")
    tap("begin")
    page.wait_for_selector("#pad")
    page.wait_for_timeout(650)
    hit_check()
    snap("village")
    initial = save()
    assert initial["version"] == 3 and initial["hero"]["charm"] == 1

    # Check movement in real save coordinates, including a finger lifted by the OS.
    x, y = center("#pad")
    touches("Start", (x, y))
    touches("Move", (x + 49, y))
    page.wait_for_selector("#pad.tracking")
    page.wait_for_timeout(570)
    touches("Cancel")
    page.evaluate("bellfordPause()")
    page.wait_for_selector(".rest")
    moved = save()["hero"]
    assert moved["x"] > initial["hero"]["x"] + .3 and not page.locator(".tracking").count()
    tap("quality-low")
    tap("style")
    tap("close")
    page.wait_for_timeout(350)
    page.evaluate("bellfordPause()")
    stopped = save()["hero"]
    assert math.dist([stopped[k] for k in "xz"], [moved[k] for k in "xz"]) < .02
    tap("quality-medium")
    tap("style")
    snap("pause")
    tap("export")
    expect("requests.length === 1")
    op, filename, contents = page.evaluate("requests[0]")
    assert op == "export" and filename.isascii() and filename.endswith(".json")
    assert json.loads(contents)["hero"] == stopped
    send("export", filename)
    tap("import")
    expect("requests[1]?.[0] === 'import'")
    send("import", '{"version": 4}')
    page.wait_for_selector("#notice div:text('原旅程已保留')")
    assert save()["hero"] == stopped
    tap("import")
    expect("requests.length === 3")
    send("import", contents)
    page.wait_for_selector('[data-action="replace"]')
    tap("replace")
    page.wait_for_selector("#jobButton")
    assert save()["hero"]["x"] == stopped["x"]
    tap("#jobButton")
    tap("job-mage")
    snap("career")
    before = save()
    # A genuine input sequence, including a second attempt without coaching.
    tap("drill")
    page.wait_for_selector('[data-action="cast-0"].next-cast')
    tap("cast-0")
    page.wait_for_selector('[data-action="cast-2"].next-cast')
    snap("ice")
    tap("cast-2")
    page.wait_for_selector("#cue:text('碎冰成功')")
    # Wait for the three later bounces as well as the first impact.
    expect("document.querySelector('#score').innerText.includes('累计伤害 481')")
    expect("document.querySelector('#score').innerText.includes('碎冰 1 次')")
    snap("shatter")
    tap("solo")
    assert page.locator(".next-cast").count() == 0
    assert "累计伤害 0" in page.locator("#score").inner_text()
    tap("cast-0")
    tap("cast-2")
    page.wait_for_selector("#cue:text('独立完成')")
    assert page.evaluate("bellfordBack()")
    assert page.evaluate("bellfordBack()")
    assert not page.locator("#popup").is_visible()
    assert save() == before
    tap("#jobButton")
    tap("job-mage")
    tap("train")
    page.wait_for_selector("#hud.practice")
    page.wait_for_timeout(400)
    hit_check()
    snap("training")

    # Hold the stick and attack, switch the right finger to a spell without
    # releasing the left finger, then go to the background during the drag.
    x, y = center("#pad")
    left = (x + 15, y)
    touches("Start", (x, y))
    touches("Move", left)
    touches("Start", left, center("bolt"))
    page.wait_for_selector('#pad.tracking')
    page.wait_for_selector('[data-action="bolt"].pressed')
    expect(r"/累计伤害\s*[1-9]/.test(document.querySelector('#score').innerText)")
    touches("End", center("bolt"), first=2)
    touches("Start", left, center("cast-0"))
    page.wait_for_selector("#cool-0:visible")
    assert page.locator("#pad.tracking").count()
    touches("End")
    expect("!document.querySelector('.tracking,.pressed')")
    tap("cycle")
    assert "2 / 3" in page.locator(".page-turn").inner_text()
    touches("Start", (x, y))
    touches("Start", (x, y), center("#assist"))
    touches("End")
    expect("pulses > 0")
    assert page.get_attribute("#assist", "aria-pressed") == "true"
    tap("exit-train")
    tap("close")
    assert save() == before and page.get_attribute("#assist", "aria-pressed") == "false"

    page.set_viewport_size({"width": 640, "height": 320})
    page.wait_for_timeout(350)
    hit_check()
    # A manual mark may coexist with the main quest. Tapping switches eras,
    # whereas cancelling a held preview returns to the original scene.
    tap("#mini")
    tap("letters")
    page.locator('[data-mail="lake"]').tap()
    page.locator('[data-mail="vale"]').tap()
    assert page.locator('[data-mail][aria-pressed="true"]').count() == 1
    assert page.get_attribute('[data-mail="vale"]', "aria-pressed") == "true"
    snap("mail")
    page.locator("[data-ferry]").tap()
    snap("pier")
    era = page.locator("[data-era]")
    box = era.bounding_box()
    touches("Start", (box["x"] + box["width"]/2, box["y"] + box["height"]/2))
    page.wait_for_selector(".ferry-panel.rainy")
    page.wait_for_timeout(400)
    snap("flood")
    touches("Cancel")
    assert era.get_attribute("aria-pressed") == "false"
    era.tap()
    assert era.get_attribute("aria-pressed") == "true"
    page.locator("[data-inbox]").tap()
    assert page.get_attribute('[data-mail="vale"]', "aria-pressed") == "true"
    tap("#popup [data-action=map]")
    page.wait_for_selector("#atlas")
    snap("map")
    tap("ride-vale")
    page.wait_for_selector("#zone:text('旧垦谷')")
    hit_check()
    page.wait_for_timeout(500)
    snap("valley")
    tap("#assist")
    tap("bloom")
    page.wait_for_selector("#cd-bloom:visible")
    tap("dash")
    page.wait_for_selector("#cd-dash:visible")
    touches("Start", center("#pad"))
    page.evaluate("bellfordPause()")
    page.wait_for_selector(".rest")
    touches("End")
    assert not page.locator(".tracking,.pressed").count()
    last = save()["hero"]
    assert "vale" in last["visited"]
    assert page.evaluate("bellfordBack()")
    page.wait_for_selector("#popup", state="hidden")
    load()
    page.wait_for_selector('[data-action="continue"]')
    page.wait_for_timeout(800)
    hit_check()
    tap("continue")
    page.wait_for_selector("#zone:text('旧垦谷')")
    assert save()["hero"]["name"] == last["name"]
    # Reimport the village save. This keeps the carriage check independent
    # of whether there are still enemies fighting the player in the field.
    tap("#menu")
    tap("import")
    expect("requests[0]?.[0] === 'import'")
    send("import", contents)
    tap("replace")
    page.set_viewport_size({"width": 844, "height": 390})
    page.wait_for_timeout(350)
    tap("#mini")
    tap("letters")
    assert page.locator('[data-mail][aria-pressed="true"]').count() == 0
    tap("close")
    # The rail practice suspends the regular table and never pays a reward.
    coins = save()["hero"]["coin"]
    tap("#leisureButton")
    page.locator("[data-fair=billiards]").tap()
    page.locator("[data-fair=bank]").tap()
    table = page.locator(".lf-pool").bounding_box()
    page.touchscreen.tap(table["x"] + table["width"]*295/696, table["y"] + table["height"]*40/352)
    snap("bank")
    page.locator("[data-fair=shoot]").tap()
    page.wait_for_selector('[data-fair="reset-bank"]')
    assert "借库成功" in page.locator(".lf-room [role=status]").inner_text()
    page.locator("[data-fair=reset-bank]").tap()
    page.locator("[data-fair=bank]").tap()
    assert "杆数 0" in page.locator(".lf-room [role=status]").inner_text()
    page.locator("[data-fair=leave]").tap()
    assert save()["hero"]["coin"] == coins and save()["hero"]["community"] == stopped["community"]
    # Navigate and complete the first combat objective without a keyboard.
    tap("#quest")
    tap("guide")
    tap("#assist")
    page.wait_for_selector("#chapter:text('林间')", timeout=30000)
    tap("#assist")
    snap("field")
    page.evaluate("bellfordPause()")
    assert save()["hero"]["wind"] == 3
    page.evaluate("""() => {
      window.restoreStorage = Storage.prototype.setItem
      Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
    }""")
    tap("title")
    assert page.locator(".rest").is_visible()
    page.evaluate("() => { Storage.prototype.setItem = restoreStorage }")
    tap("title")
    page.wait_for_selector('[data-action="continue"]')
    page.evaluate("key => localStorage.setItem(key, 'invalid-save')", SLOT)
    load()
    assert page.evaluate("key => localStorage.getItem(key)", SLOT) == "invalid-save"
    tap("new")
    tap("begin")
    expect("Object.keys(localStorage).some(k => k.includes('.damaged.') && localStorage[k] === 'invalid-save')")
    assert save()["hero"]["wind"] == 0
    assert not errors, errors
    ctx.close()
    print("离线 Chrome 通过", "APK 内嵌单页与文件适配器" if APK else "横屏单页与文件适配器",
          "· 双指施法、碎冰教学及独立试招、驿信标记、渡口旧影、借库、驿车、第一章、导入导出、暂停续玩和坏档保护")


if __name__ == "__main__":
    with sync_playwright() as pw:
        with pw.chromium.launch(channel="chrome", args=["--enable-gpu", "--use-angle=metal", "--mute-audio"]) as chrome:
            check(chrome)
