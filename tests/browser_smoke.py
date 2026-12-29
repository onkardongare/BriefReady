"""Optional browser integration smoke test: python3 tests/browser_smoke.py.
Set BRIEFREADY_CHROMIUM to a custom Chromium executable; otherwise Playwright's
installed browser is used. No external API is called: server behavior is mocked.
"""
from contextlib import contextmanager
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import os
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
    executable = os.environ.get("BRIEFREADY_CHROMIUM")
    kwargs = {"executable_path": executable} if executable else {}
    browser = p.chromium.launch(headless=True, args=["--no-sandbox"], **kwargs)
    context = browser.new_context(viewport={"width":1360, "height":1000}, permissions=["clipboard-read", "clipboard-write"])
    page = context.new_page()
    errors, api_calls = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())
    def health(route):
        api_calls.append(("GET",None))
        route.fulfill(json={"status":"ok","ai_available":True})
    def analyze(route):
        api_calls.append(("POST",route.request.post_data_json))
        route.fulfill(status=503, json={"error":"test fallback"})
    page.route("**/healthz",health)
    page.route("**/api/v1/analyze",analyze)
    page.goto(url)
    page.get_by_role("button", name="Analyse request").click()
    assert "Paste a client request" in page.locator("#error").inner_text()
    page.get_by_role("button", name="Bakery website").click()
    page.locator("#result-content").wait_for()
    assert not api_calls, "Local mode must not contact backend"
    assert "₹20,000" in page.locator("#brief").input_value()
    page.get_by_role("button", name="“contact form”").click()
    assert page.locator("#source-text mark").inner_text() == "contact form"
    page.get_by_role("button", name="Missing", exact=True).click()
    assert all(n.inner_text() == "MISSING" for n in page.locator(".requirement .tag").all())
    page.get_by_role("button", name="All", exact=True).click()
    page.get_by_role("button",name="Next: work through client questions").click()
    assert page.locator("#clarify").is_visible()
    initial=page.locator("#request").input_value()
    prior_question=page.locator("#q-text").inner_text()
    page.locator("#answer").fill("Launch by 15 January 2027")
    assert page.locator("#apply-answers").is_disabled()
    page.locator("#answer-confirmed").check()
    assert page.locator("#apply-answers").is_enabled()
    page.get_by_role("button",name="Save & next").click()
    page.locator("#answer").fill("This is a draft note, not verified.")
    page.get_by_role("button",name="Save & next").click()
    assert "1 ready" in page.locator("#answer-count").inner_text()
    page.locator("#brief").fill("Reviewed brief")
    page.locator("#apply-answers").click()
    page.locator("#applied-section").wait_for()
    assert page.locator("#request").input_value()==initial
    assert "Launch by 15 January 2027" in page.locator("#source-text").inner_text()
    assert "not verified" not in page.locator("#source-text").inner_text()
    assert "Launch by 15 January 2027" in page.locator("#applied-history").inner_text()
    assert page.locator("#brief").input_value()=="Reviewed brief"
    assert page.locator("#regenerate").is_visible()
    page.locator("#questions button").filter(has_text=prior_question).click()
    assert page.locator("#prior-answer").is_visible()
    assert "Launch by 15 January 2027" in page.locator("#prior-answer-text").inner_text()
    page.locator("#deliverables input").first.check()
    page.get_by_role("button", name="Copy checklist").click()
    assert "[x]" in page.evaluate("navigator.clipboard.readText()")
    page.get_by_role("button", name="Copy all questions").click()
    assert "P1" in page.evaluate("navigator.clipboard.readText()")
    page.get_by_role("button", name="Copy brief").click()
    assert page.evaluate("navigator.clipboard.readText()") == "Reviewed brief"
    with page.expect_download() as dl:
        page.get_by_role("button", name="Download .txt").click()
    assert dl.value.suggested_filename == "briefready-draft.txt"
    page.locator("#regenerate").click()
    assert "CLIENT-CONFIRMED CLARIFICATIONS" in page.locator("#brief").input_value()
    assert "Reply: Launch by 15 January 2027" in page.locator("#brief").input_value()
    assert "not verified" not in page.locator("#brief").input_value()
    page.get_by_role("button",name="Withdraw reply 1").click()
    page.locator("#applied-section").wait_for(state="hidden")
    assert page.locator("#request").input_value()==initial
    assert "Launch by 15 January 2027" not in page.locator("#source-text").inner_text()
    assert "Reply: Launch by 15 January 2027" not in page.locator("#brief").input_value()

    page.get_by_role("button", name="Clinic appointment app").click()
    page.wait_for_function("document.querySelector('#requirements').textContent.includes('Multiple different deadline mentions')")
    assert "Reviewed brief" != page.locator("#brief").input_value()
    assert page.locator("#applied-section").is_hidden()
    page.locator('input[value="server"]').check()
    page.locator("#ai-option").wait_for()
    assert api_calls==[("GET",None)]
    assert not page.locator("#use-ai").is_checked()
    page.get_by_role("button",name="Analyse request").click()
    page.wait_for_function("document.querySelector('#mode-result').textContent.includes('fallback')")
    assert api_calls[-1][1]["use_ai"] is False
    page.locator("#use-ai").check()
    page.get_by_role("button",name="Analyse request").click()
    page.wait_for_function("!document.querySelector('#analyze').disabled")
    assert api_calls[-1][1]["use_ai"] is True
    page.locator('input[value="local"]').check()
    calls_before=len(api_calls)
    page.locator("#request").fill("Need a website. <img src=x onerror=alert(1)>")
    page.get_by_role("button",name="Analyse request").click()
    page.wait_for_function("document.querySelector('#source-text').textContent.includes('<img')")
    assert page.locator("#source-text img").count()==0
    assert len(api_calls)==calls_before
    page.get_by_role("button", name="Clear", exact=True).click()
    assert page.locator("#empty").is_visible()
    page.set_viewport_size({"width":375,"height":812})
    page.get_by_role("button", name="Bakery website").click()
    page.locator("#result-content").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
print("Browser smoke passed: local privacy, optional server/AI modes, fallback, source highlights, guided replies, draft preservation/reset, clipboard, download, and mobile layout.")
