"""Exercise the built file in an isolated, offline context. No server."""
import argparse
import csv
import json
import shutil
import tempfile
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".test-output"
ROWS = list(csv.DictReader((ROOT / "docs/derived/Laser_Observations.csv").open(encoding="utf-8-sig")))
args = argparse.ArgumentParser()
args.add_argument("--engine", choices=["chromium", "firefox", "webkit"], default="chromium")


def check_stations(page, row, click):
    at = page.locator
    expect(at("#stationInfo a")).to_have_count(0)
    expect(at("#mapDistance")).to_have_text(f"{float(row['wgs84_geodesic_m'])/1000:.3f} km WGS84")
    # Read the rendered tip and direction from the arrow's transform. Its tip
    # should stop just outside the camera icon, along the line between the pins.
    geometry = at("#mapSurface").evaluate("""surface => {
        const box = surface.getBoundingClientRect()
        const [a,b] = [...surface.querySelectorAll('.pin')].map(pin => {
            const p = pin.getBoundingClientRect()
            const label = pin.querySelector('.pinName').getBoundingClientRect()
            for (const rect of [p, label]) {
                if (rect.left < box.left || rect.right > box.right ||
                    rect.top < box.top || rect.bottom > box.bottom) throw Error('Station clipped')
            }
            return [p.left + p.width/2 - box.left, p.top + p.height/2 - box.top]
        })
        const tip = surface.querySelector('#arrowhead').getCTM()
        const dx = b[0] - a[0], dy = b[1] - a[1]
        const along = (dx*tip.a + dy*tip.b) / Math.hypot(dx,dy)
        const end = Math.hypot(tip.e - b[0], tip.f - b[1])
        return {a,b,along,end}
    }""")
    assert geometry["along"] > .999 and 17 < geometry["end"] < 25, geometry
    for role, key, height in [("Laser", "source", "source_height_m"),
                              ("Camera", "observer", "observer_height_narrative_m")]:
        code = row[key + "_id"]
        name = row[key + "_site"].split(" / ")[0]
        if code.startswith("T"):
            name = "Kornwerderzand" if code == "T4" else "IJsselmeer target " + code[1]
        pin = "#" + role.lower() + "Pin"
        expect(at(pin)).to_contain_text(role + " · " + code)
        expect(at(pin)).to_contain_text(name)
        click(pin)
        expect(at(pin)).to_have_attribute("aria-pressed", "true")
        lat, lon = row[key + "_latitude_deg"], row[key + "_longitude_deg"]
        info = at("#stationInfo")
        for value in [role, name, lat, lon, "above water"]:
            expect(info).to_contain_text(value)
        if row["heights_approximate"] == "True":
            expect(info).to_contain_text("≈ 5 ft (1.524 m)")
        else:
            expect(info).to_contain_text(f"{float(row[height]):.2f} m")
        url = urlsplit(info.get_by_role("link", name="Open in Google Maps").get_attribute("href"))
        assert (url.scheme, url.netloc, url.path) == ("https", "www.google.com", "/maps/search/")
        assert parse_qs(url.query) == {"api": ["1"], "query": [lat + "," + lon]}
    return geometry["a"], geometry["b"]


def verify(browser, url, width, gpu, worker):
    context = browser.new_context(viewport={"width": width, "height": 900}, offline=True,
                                  reduced_motion="reduce", has_touch=width <= 390)
    if not worker:
        context.add_init_script('window.Worker = undefined')
    if not gpu:
        context.add_init_script("""const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function(type,...rest) {
          return type.startsWith("webgl") ? null : original.call(this,type,...rest)
        }""")
    page = context.new_page()
    page.set_default_timeout(10000)
    errors, external = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: external.append(req.url) if req.url.startswith("http") else None)
    page.goto(url)
    page.evaluate("document.fonts.ready")
    at = page.locator
    click = page.tap if width <= 390 else page.click

    def settled():
        expect(at("#pair")).to_have_attribute("aria-busy", "false", timeout=25000)
        assert not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width

    def run(i):
        at("#run").select_option(str(i))
        settled()

    def download(name):
        with page.expect_download() as saved:
            click("#" + name)
        dest = OUT / saved.value.suggested_filename
        saved.value.save_as(dest)
        return dest

    def close():
        page.keyboard.press("Escape")
        expect(at("dialog[open]")).to_have_count(0)

    settled()
    page.screenshot(path=OUT / f"opening-{width}.png")
    for i, row in enumerate(ROWS):
        run(i)
        laser, camera = check_stations(page, row, click)
        if i == 0:
            assert laser[0] < camera[0] and laser[1] > camera[1]
            m1 = laser, camera
            click("#mapIn")
        if i == 1:
            assert (camera, laser) == m1, (camera, laser, m1)
    run(5)
    original = at(".results").all_inner_texts()
    surface = at("#mapSurface")
    def route():
        return at("#mapRoute").get_attribute("points")

    fitted = route()
    surface.press("ArrowRight")
    assert route() != fitted
    surface.press("Home")
    assert route() == fitted
    surface.press("=")
    assert route() != fitted
    click("#mapFit")
    assert route() == fitted
    surface.press("Tab")
    expect(at("#laserPin")).to_be_focused()
    page.keyboard.press("Enter")
    expect(at("#stationInfo")).to_contain_text("Enkhuizen")
    click("#mapOut")
    assert route() != fitted
    click("#mapFit")
    box = surface.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 30, y + 15, steps=3)
    page.mouse.up()
    assert route() != fitted
    if width > 1000:
        dragged = route()
        page.mouse.wheel(0, -100)
        expect(at("#mapRoute")).not_to_have_attribute("points", dragged)
    click("#mapFit")
    assert fitted == route() and original == at(".results").all_inner_texts()
    click("#mapCredit")
    expect(at("#body")).to_contain_text("CC BY 4.0")
    close()
    if width > 1000:
        for i, row in enumerate(ROWS):
            run(i)
            expect(at("#report")).to_contain_text(row["observation"])
            expect(at("#card0 .chip")).to_have_text("Blocked")
            expect(at("#card1 .chip")).to_have_text("Clear path")
            for col in ["midpoint_obstruction_sphere_m", "far_shortfall_sphere_m"]:
                expect(at("#card0")).to_contain_text(f"{float(row[col]):.3f}")
            expect(at("#scale")).to_contain_text(f"{float(row['wgs84_geodesic_m'])/1000:.3f}")
            expect(at("#compare")).to_contain_text(f"{float(row['minimum_constant_k_approx']):.6f}", use_inner_text=False)
            click("#report button")
            expect(at("#body")).to_contain_text(row["wgs84_initial_deg_true"])
            close()
        run(5)
        click("#tour")
        for _ in range(4):
            click("#guide [data-act=next]")
        expect(at("#guide")).to_be_hidden()
        click("#reset")
    report = at("#report").inner_text()
    click("#try")
    settled()
    expect(at("#card2")).to_contain_text("0.549")
    expect(at("#card2")).to_contain_text("24.579")
    for k in ["0.9", "0.95"]:
        at("#quickk").fill(k)
        at("#quickk").press("Tab")
        settled()
        expect(at("#card2 .chip")).to_have_text("Blocked" if k == "0.9" else "Clear path")
    predictions = at(".results").all_inner_texts()
    click("#trueScale")
    assert predictions == at(".results").all_inner_texts()
    click("#orbit")
    if gpu:
        expect(at("#pair canvas")).to_have_count(2)
        at("#zoomNumber").fill("1.5")
        at("#zoomNumber").press("Tab")
        expect(at("#zoom")).to_have_value("1.5")
        for cam in ["Impact", "Source", "Receiver", "Orbit"]:
            at("#camera").select_option(cam)
            at("#zoom").press("ArrowRight")
        page.screenshot(path=OUT / f"orbit-{width}.png")
    else:
        expect(at("#scale")).to_contain_text("WebGL unavailable")
    assert predictions == at(".results").all_inner_texts()
    click("#resetView")
    if width > 1000:
        at("#compare details").nth(2).locator("summary").click()
        click("[data-reverse='2']")
        expect(at("#body")).to_contain_text("Height residual")
        close()
    click("#share")
    settings = download("json")
    fragment = at("#fragment").input_value()
    assert "file:" not in fragment and json.loads(settings.read_text())["run"] == "M6"
    sample_file = download("csv")
    results = list(csv.DictReader(sample_file.open(encoding="utf-8")))
    assert all(None not in row for row in results)
    assert abs(float(results[0]["shortfall_sphere_m"]) - 89.454) < .0005
    assert not results[0]["board_up_m"]
    arc = next(row for row in results if "Sphere" in row["model"] and "arc" in row["model"])
    assert abs(float(arc["min_height_m"]) - .549) < .0005
    assert abs(float(arc["min_at_m"]) - 24579) < .5
    assert download("png").read_bytes().startswith(b"\x89PNG")
    at("#import").set_input_files({"name": "bad.json", "mimeType": "application/json", "buffer": b"{}"})
    expect(at("#ioError")).to_contain_text("Current settings kept")
    close()
    assert predictions == at(".results").all_inner_texts()
    click("#reset")
    click("#share")
    at("#import").set_input_files(settings)
    expect(at("#info")).to_be_hidden()
    settled()
    assert predictions == at(".results").all_inner_texts()
    click("#try")
    click("#fixed")
    click("button[data-act=level]")
    for value in ["129.388", "127.888", "2.920", "1.420"]:
        expect(at("#pair")).to_contain_text(value)
    click("#find")
    at("#card1 button[data-aim]").press("Enter")
    expect(at("#card0")).to_contain_text("126.468")
    expect(at("#card1")).to_contain_text("At camera center")
    click("button[data-cell='1']")
    expect(at("#pair article").first).to_contain_text("Plane")
    assert at("#report").inner_text() == report
    run(4)
    observed = at("#report").inner_text()
    click("#cameraPin")
    reported = at("#stationInfo").inner_text()
    assert "1.60 m (narrative)" in reported and "0.85 m (summary)" in reported
    click("[data-height='0.85']")
    assert reported == at("#stationInfo").inner_text()
    expect(at("#history")).to_contain_text("10.924")
    click("#trueScale")
    click("#resetView")
    expect(at("#card0")).to_contain_text("11.674")
    run(0)
    run(4)
    click("#reset")
    expect(at("#card0")).to_contain_text("10.924")
    click("#undo")
    expect(at("#card0")).to_contain_text("11.674")
    assert at("#report").inner_text() == observed
    page.goto(url + fragment)
    page.reload()
    settled()
    expect(at("#card2")).to_contain_text("0.549")
    click("#inspect")
    click("#air summary")
    at("#leftLayers").fill("0,15,10\n0,10,105")
    click("#config button[type=submit]")
    expect(at("#fieldError")).to_contain_text("Source row 2")
    click("#inversion")
    click("#config button[type=submit]")
    settled()
    expect(at("#card2 .chip")).to_have_text("Clear path")
    click("[data-tab=profiles]")
    at("#quantity").select_option("n")
    at("#rangeNumber").fill("40")
    at("#rangeNumber").press("Tab")
    at("#range").press("ArrowRight")
    expect(at("#rangeNumber")).to_have_value("41")
    expect(at("#charts")).to_contain_text("1.000")
    click("[data-tab=method]")
    click("[data-step='2']")
    expect(at("#method")).to_contain_text("10.9")
    click("#card2 button[data-aim]")
    settled()
    click("[data-tab=beam]")
    click("button[data-act=optics]")
    click("#exampleBeam")
    click("#config button[type=submit]")
    settled()
    expect(at("#beam")).to_contain_text("Sampled aperture overlap")
    click("[data-tab=sensitivity]")
    at("#sCell").select_option("2")
    at("#sKey").select_option("vertical")
    click("#sweep")
    at("#run").select_option("1")
    at("#run").select_option("8")
    click("#reset")
    settled()
    expect(at("#card0")).to_contain_text("66.513")
    expect(at("#report")).to_contain_text("UT-S")
    expect(at("#sweepResult")).to_be_empty()
    click("#share")
    assert json.loads(download("json").read_text())["run"] == "UT-S"
    assert not external and not errors, (external, errors)
    context.close()
    print(f"{width}px offline, WebGL={gpu}, worker={worker} passed", flush=True)


if __name__ == "__main__":
    engine = args.parse_args().engine
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        path = Path(shutil.copy(ROOT / "Laser_Experiments.html", tmp))
        browser = getattr(pw, engine).launch(args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [])
        print(engine, browser.version, flush=True)
        try:
            verify(browser, path.as_uri(), 1440, engine == "chromium", True)
            verify(browser, path.as_uri(), 320, False, False)
            if engine == "chromium":
                verify(browser, path.as_uri(), 320, True, True)
        finally:
            browser.close()
