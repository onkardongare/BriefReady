"""Optional browser integration smoke test: python3 tests/browser_smoke.py."""
from contextlib import contextmanager
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

@contextmanager
def serve():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
    worker = threading.Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/"
    finally:
        server.shutdown()
        worker.join()

with serve() as url, sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    context = browser.new_context(viewport={"width":1360, "height":1000}, permissions=["clipboard-read", "clipboard-write"])
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    page.get_by_role("button", name="Analyse request").click()
    assert "Paste a client request" in page.locator("#error").inner_text()
    page.get_by_role("button", name="Bakery website").click()
    assert page.locator("#result-content").is_visible()
    assert "₹20,000" in page.locator("#brief").input_value()
    page.get_by_role("button", name="“contact form”").click()
    assert page.locator("#source-text mark").inner_text() == "contact form"
    page.get_by_role("button", name="Missing", exact=True).click()
    assert all(n.inner_text() == "MISSING" for n in page.locator(".requirement .tag").all())
    page.get_by_role("button", name="All", exact=True).click()
    page.locator("#deliverables input").first.check()
    page.get_by_role("button", name="Copy checklist").click()
    assert "[x]" in page.evaluate("navigator.clipboard.readText()")
    page.get_by_role("button", name="Copy questions").click()
    assert "P1" in page.evaluate("navigator.clipboard.readText()")
    page.locator("#brief").fill("Reviewed brief")
    page.get_by_role("button", name="Copy brief").click()
    assert page.evaluate("navigator.clipboard.readText()") == "Reviewed brief"
    with page.expect_download() as dl:
        page.get_by_role("button", name="Download .txt").click()
    assert dl.value.suggested_filename == "briefready-draft.txt"
    page.get_by_role("button", name="Clinic appointment app").click()
    assert "Multiple different deadline mentions" in page.locator("#requirements").inner_text()
    page.locator("#request").fill("Need a website. <img src=x onerror=alert(1)>")
    page.get_by_role("button",name="Analyse request").click()
    assert page.locator("#source-text").inner_text().find("<img")>=0
    assert page.locator("#source-text img").count()==0
    page.get_by_role("button", name="Clear", exact=True).click()
    assert page.locator("#empty").is_visible()
    page.set_viewport_size({"width":375,"height":812})
    page.get_by_role("button", name="Bakery website").click()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
print("Browser smoke passed: empty input, bakery/clinic, highlights, filters, checkboxes, clipboard, editor, download, markup safety, clear, mobile layout.")
