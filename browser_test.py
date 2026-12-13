from playwright.sync_api import sync_playwright
import os, json, tempfile
from pathlib import Path

engine = os.getenv("ENGINE", "chromium")
where = Path(os.getenv("SHOTS", tempfile.mkdtemp()))
where.mkdir(exist_ok=True, parents=True)
print("Browser:", engine, "screenshots:", where, flush=True)
with sync_playwright() as pw:
    b = getattr(pw, engine).launch(
        headless=engine != "firefox",
        executable_path=os.getenv("BROWSER_PATH"),
        args=(
            ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
            if engine == "chromium"
            else []
        ),
    )
    print(b.version, flush=True)
    page = b.new_page(viewport={"width": 1120, "height": 680})
    err = []
    requests = []
    page.on("pageerror", lambda e: err.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    page.on(
        "console",
        lambda m: (
            print(m.type, m.text[:300], flush=True) if m.type == "error" else None
        ),
    )
    page.goto("http://127.0.0.1:8765/")
    page.wait_for_selector("#loading", state="detached", timeout=60000)

    def snap(name):
        page.wait_for_timeout(350)
        page.screenshot(path=str(where / (name + ".jpg")), quality=93, timeout=45000)

    def check(ok, label):
        print(label, "PASS" if ok else "FAIL", flush=True)
        assert ok, label

    def click(s):
        page.locator(s).first.evaluate("el=>el.click()")

    def text(s):
        return page.locator(s).first.text_content()

    check(int(text("#good")) > 0, "boot")
    snap("overview")
    click("#night")
    snap("night")
    click("#night")
    page.keyboard.press("x")
    check("active" in page.locator("#cut").get_attribute("class"), "cutaway")
    page.keyboard.press("x")
    click("[data-panel=settings]")
    click("#bench")
    page.wait_for_function(
        "document.querySelector('#result').innerText.includes('FPS')", timeout=30000
    )
    print("measured", text("#result"), flush=True)
    click("#close")
    click("#pause")
    check("تشغيل" in text("#pause"), "pause")
    click("#trip")
    check(page.locator("#pause").is_disabled(), "emergency")
    click("#trip")
    check("تشغيل" in text("#pause"), "latched")
    click("#pause")
    click(".pin:nth-child(4)")
    click("#fail")
    check("عطل" in text("#current"), "station fault")
    snap("fault")
    click("#all")
    click("[data-panel=lab]")
    check("المخزّن الجديد" in text("#comparison"), "lab")
    snap("lab")
    click("[data-panel=machines]")
    click("#unit3")
    click("#fail")
    check("عطل" not in text("#current"), "repair")
    click("#off")
    check("معزولة" in text("#current"), "isolation")
    click("#off")
    click("#all")
    click("#unit0")
    snap("arm")
    page.keyboard.press("Escape")
    page.mouse.click(535, 337)
    check(bool(text("#panel") or "AX-" in text("#tracking")), "canvas pick")
    page.keyboard.press("Escape")
    click("[data-panel=settings]")
    page.select_option("#quality", index=0)
    page.select_option("#scale", index=3)
    page.locator("#speed").evaluate(
        'e=>{e.value=0.6;e.dispatchEvent(new Event("input"))}'
    )
    check("0.6" in text("#speedOut"), "speed")
    click("#close")
    page.keyboard.press("2")
    page.keyboard.down("w")
    page.wait_for_timeout(700)
    page.keyboard.up("w")
    snap("walk")
    page.keyboard.press("3")
    page.keyboard.down("e")
    page.wait_for_timeout(700)
    page.keyboard.up("e")
    snap("fly")
    page.keyboard.press("4")
    page.wait_for_timeout(600)
    check("AX-" in text("#tracking"), "tracking")
    snap("track")
    page.keyboard.press("5")
    snap("cine")
    page.keyboard.press("Escape")
    click("#reset")
    click("#confirm")
    check(text("#good") == "0" and text("#bad") == "0", "reset")
    page.keyboard.press("Space")
    check("تشغيل" in text("#pause"), "space")
    click("[data-panel=events]")
    with page.expect_download() as file:
        click("#export")
    report = json.load(open(file.value.path()))
    data = report["line"]
    check(report["benchmark"]["meanFPS"] > 0, "benchmark export")
    check(
        data["created"] == data["good"] + data["bad"] + len(data["jobs"]),
        "export & conservation",
    )
    check(
        all(
            url.startswith(("http://127.0.0.1:8765", "data:", "blob:"))
            for url in requests
        ),
        "local-only",
    )
    print(err, flush=True)
    check(not err, "browser errors")
    b.close()
