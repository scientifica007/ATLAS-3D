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
    page.keyboard.press("g")
    check(page.locator(".way").count() == 5, "five campus stops")
    click('[data-stop="7"]')
    page.wait_for_function(
        "document.querySelector('#campusTitle').textContent.includes('ساحة')"
    )
    snap("yard")
    click("#night")
    snap("crescent")
    click("#night")
    page.keyboard.press("8")
    page.wait_for_function(
        "document.querySelector('#campusTitle').textContent.includes('التعبئة')"
    )
    snap("warehouse")
    click("#campus")
    page.wait_for_function(
        "document.querySelector('#packStats').innerText.includes('طرود')"
    )
    check("قطع" in text("#packStats"), "packing counts")
    click('[data-stop="9"]')
    snap("back")
    page.keyboard.press("0")
    snap("aerial")
    page.keyboard.press("6")
    snap("gateway")
    page.keyboard.press("Escape")
    page.locator("#full").click()
    page.wait_for_timeout(900)
    fullscreen = page.evaluate("!!document.fullscreenElement")
    if fullscreen:
        page.locator("#full").click()
        page.wait_for_function("!document.fullscreenElement")
        page.wait_for_timeout(500)
    print("fullscreen supported", fullscreen, flush=True)
    click("#sunset")
    check("active" in page.locator("#sunset").get_attribute("class"), "sunset")
    click("#night")
    check(not page.locator("#sunset.active").count(), "mutually exclusive lighting")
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
    page.locator("#trialSpeed").evaluate(
        'e=>{e.value=1.4;e.dispatchEvent(new Event("input"))}'
    )
    page.locator("#trialLimit").evaluate(
        'e=>{e.value=0.21;e.dispatchEvent(new Event("input"))}'
    )
    check("0.21" in text("#limitNote"), "threshold ceiling")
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
    page.select_option("#quality", index=2)
    page.select_option("#lightMode", index=1)
    page.wait_for_timeout(700)
    check(
        page.locator("#gloss").is_checked() and page.locator("#sunset.active").count(),
        "high reflections and lighting",
    )
    click("#gloss")
    check(not page.locator("#gloss").is_checked(), "reflections disabled")
    page.select_option("#lightMode", index=0)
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
    page.keyboard.press("m")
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
    page.keyboard.press("p")
    check(
        page.locator("#director").is_visible()
        and "متابعة" in page.locator("#holdShot").get_attribute("title"),
        "hold shot",
    )
    click("#prevShot")
    check(text("#shotCount") == "09 / 09", "previous wraps")
    page.keyboard.press("]")
    check(text("#shotCount") == "01 / 09", "next wraps")
    for n in range(2, 10):
        click("#nextShot")
        page.wait_for_timeout(160)
        assert text("#shotCount") == f"{n:02} / 09"
    check("مدار" in text("#shotTitle"), "all nine shots")
    click("#holdShot")
    snap("cine")
    page.keyboard.press("Escape")
    check(not page.locator("#director").is_visible(), "return to manual camera")
    click("#reset")
    click("#confirm")
    check(text("#good") == "0" and text("#bad") == "0", "reset")
    page.keyboard.press("Space")
    check("تشغيل" in text("#pause"), "space")
    click("[data-panel=events]")
    with page.expect_download() as file:
        click("#export")
    file.value.save_as(where / "shift.json")
    report = json.loads((where / "shift.json").read_text())
    data = report["line"]
    check(report["benchmark"]["meanFPS"] > 0, "benchmark export")
    check(
        data["created"] == data["good"] + data["bad"] + len(data["jobs"]),
        "export & conservation",
    )
    click("#toSession")
    check(page.locator("#saveSession").count() == 1, "journal via events")
    page.select_option("#rating", index=4)
    page.fill("#notes", "تجربة آلية للتحقق من الملف")
    page.keyboard.type(" mJ 2 ")
    check(page.locator(".markerNote").count() == 1, "notes ignore hotkeys")
    page.fill(".markerNote textarea", "الحركة في الممر")
    page.keyboard.press("Escape")
    page.locator("#experience").click()
    check(page.input_value("#notes").endswith(" mJ 2 "), "note retention")
    snap("journal")
    page.locator("#route summary").click()
    snap("route")
    check(page.locator("#route svg polyline").count() >= 2, "map segments")

    click("#markNow")
    page.fill("#markNote2", "نص مؤقت للحذف")
    check(page.locator(".markerNote").count() == 2, "two markers")
    click(".deleteMark[data-id='1']")
    check(
        page.locator("#route[open] svg circle[r='4']").count() == 0
        and text("#markCount") == "(1)",
        "remove marker from open map",
    )
    click(".deleteMark[data-id='2']")
    check(
        text("#markCount") == "(0)" and page.locator("#undoMark").is_visible(),
        "delete both",
    )
    snap("removed")
    click("#close")
    click("#experience")
    click("#undoMark")
    check(page.input_value("#markNote2") == "نص مؤقت للحذف", "undo after reopening")
    click("#undoMark")
    check(
        page.input_value("#markNote1") == "الحركة في الممر"
        and page.locator("#route svg circle[r='4']").count() == 1,
        "restore annotation and map",
    )
    click(".deleteMark[data-id='2']")
    check(
        page.input_value("#notes").endswith(" mJ 2 ")
        and page.locator("#rating").evaluate("e=>e.selectedIndex") == 4,
        "feedback survives marker edits",
    )
    snap("undo")

    def save():
        with page.expect_download() as d:
            click("#saveSession")
        check(
            d.value.suggested_filename.startswith("ATLAS-Experience-v0.6.1-"),
            "filename",
        )
        d.value.save_as(where / "session.json")
        return json.loads((where / "session.json").read_text())

    session = save()
    check(
        session["summary"]["markerCount"] == 1
        and [e["id"] for e in session["events"] if e["type"] == "marker"] == [1]
        and "نص مؤقت للحذف" not in json.dumps(session, ensure_ascii=False),
        "deleted marker omitted from JSON",
    )
    check(
        [e["id"] for e in session["events"] if e["type"] == "site-stop"]
        == [7, 8, 9, 0, 6],
        "campus stop trace",
    )
    check(session["final"]["packing"]["count"] == 0, "warehouse reset")
    check(
        session["summary"]["distanceM"]["walk"] < 20,
        "fast travel excluded from walking distance",
    )
    check(session["schema"] == "atlas3d.experience/1", "schema")
    events = session["events"]
    actions = [e["type"] for e in events]
    check(
        ["emergency", "unlock", "resume"]
        == actions[actions.index("emergency") : actions.index("emergency") + 3],
        "emergency timeline",
    )
    check(
        session["feedback"]["ratingOutOf5"] == 4
        and len(session["marks"]) == 1
        and session["marks"][0]["note"] == "الحركة في الممر",
        "feedback & marker",
    )
    check(
        session["summary"]["distanceM"]["walk"] > 0
        and session["summary"]["distanceM"]["flight"] > 0,
        "camera distances",
    )
    check(
        {p["view"] for p in session["route"]} == {"walk", "flight"}, "route coordinates"
    )
    if fullscreen:
        check(
            [e["enabled"] for e in events if e["type"] == "fullscreen"]
            == [True, False],
            "fullscreen changes",
        )
    else:
        check("fullscreen-denied" in actions, "fullscreen denied event")
    check(all(session["summary"]["viewMs"].values()), "view durations")
    check(
        session["summary"]["shiftCount"] == 2
        and session["completedShifts"][0]["end"]["balanced"],
        "previous shift",
    )
    check(
        len(session["performance"]["benchmarks"]) == 1
        and len(session["performance"]["samples"]) > 0,
        "metrics",
    )
    check(
        any(
            e["type"] == "lab-trial"
            and e["proposal"]["speed"] == 1.4
            and len(e["after"]["series"]) == 12
            for e in events
        ),
        "alternative speed & forecast",
    )
    check(
        any(e["type"] == "quality" and e["quality"] == "high" for e in events),
        "high quality",
    )
    check(
        all(
            key in actions
            for key in ["night", "cutaway", "fault", "isolation", "pause", "time-scale"]
        ),
        "controls",
    )
    check(
        not any(
            v in json.dumps(session)
            for v in [
                "127.0.0.1",
                "Mozilla/",
                "KeyW",
                "KeyM",
                "localhost",
                "userAgent",
                "file://",
            ]
        ),
        "metadata minimization",
    )
    import subprocess

    subprocess.run(
        [
            "node",
            "check-session.mjs",
            str(where / "session.json"),
            str(where / "shift.json"),
        ],
        check=True,
    )
    check(True, "replay & matched earlier shift export")
    check(
        "reflections" in actions
        and "cinematic-hold" in actions
        and sum(k == "cinematic-shot" for k in actions) >= 9
        and any(e.get("preset") == "sunset" for e in events),
        "new controls in session",
    )
    click("#close")
    page.keyboard.press("j")
    second = save()
    check(
        second["summary"]["actions"] > session["summary"]["actions"]
        and second["marks"] == session["marks"],
        "repeat export",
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
