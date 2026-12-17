"""Follow the signed walkway with real key events in a windowed Firefox.
Run with the same local server as browser_test.py. Virtual timestamps are
used to specify the exact held-key interval, independent of frame rate.
"""

from pathlib import Path
from tempfile import TemporaryDirectory
import json, subprocess
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, TemporaryDirectory() as folder:
    browser = pw.firefox.launch(headless=False)
    page = browser.new_page(viewport={"width": 720, "height": 480})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""
      window.clockMs = 100
      performance.now = () => window.clockMs
      requestAnimationFrame = fn => {window.animate = fn; return 1}
    """)
    page.goto("http://127.0.0.1:8765/")

    def step(count):
        page.evaluate(
            """count => {
          for(let i=0;i<count;i++)window.animate(window.clockMs+=80)
        }""",
            count,
        )

    step(1)

    def travel(stop, target):
        page.keyboard.press(stop)
        page.keyboard.down("Shift")
        page.keyboard.down("w")
        step(95)
        page.keyboard.up("w")
        page.keyboard.up("Shift")
        step(2)
        assert target in page.locator("#campusTitle").text_content()
        page.keyboard.press("m")

    travel("6", "التعبئة")
    travel("9", "التجميع")
    # A complete movement impulse between display frames.
    page.keyboard.down("w")
    page.evaluate("window.clockMs+=70")
    page.keyboard.up("w")
    step(1)
    page.keyboard.press("j")
    with page.expect_download() as file:
        page.locator("#saveSession").evaluate("el=>el.click()")
    report_path = Path(folder) / "test.json"
    file.value.save_as(report_path)
    report = json.loads(report_path.read_text())
    places = [e["to"] for e in report["events"] if e["type"] == "site-crossing"]
    assert places == ["yard", "packing", "yard", "assembly"], places
    assert abs(report["summary"]["distanceM"]["walk"] - 91.41) < 0.02
    assert [m["display"]["area"] for m in report["marks"]] == ["packing", "assembly"]
    assert len(set(p["segment"] for p in report["route"])) == 2
    assert not errors, errors
    subprocess.run(["node", "check-session.mjs", str(report_path)], check=True)
    print(
        "PASS / two connected walks, four crossings, two markers, 91.2 m + 0.21 m between frames, JSON replay"
    )
    browser.close()
