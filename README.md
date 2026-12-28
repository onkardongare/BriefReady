# BriefReady

**Round 2 working prototype · Human AI · HackTheFuture 2026–27**

BriefReady turns an ambiguous client message into a structured requirements review. A user can paste a request or choose a sample, inspect exact source quotes and status groups, review priority questions, and edit or copy a draft project brief.

[Open the live prototype](https://onkardongare.github.io/BriefReady/)

## Run

No dependencies, API keys, account or server-side storage. Uses standard browser ES modules; serve the folder over HTTP rather than opening a file URL.

```sh
npm test
npm start
# Open http://localhost:4173
```

Deploy the repository root as a static site (e.g. GitHub Pages, branch root). All links use relative paths. No build step.

## Implemented workflow

- Paste a client request; keep source text unchanged.
- Extract recognized types, features, costs, dates, responsibilities and subjective terms with deterministic rules.
- Classify evidence-backed concrete statements as confirmed, conditional/negated or subjective statements as unclear, and absent/unrecognized key decisions as missing.
- Click source quotes to highlight exact character ranges; evidence is verified against the untouched input.
- Separate confirmed work from budget/deadline; checklist and P1/P2 questions support clarification.
- Edit the draft; copy the brief, questions or checklist, or download text.
- Two Round 1 demo scenarios included (bakery, clinic), plus one additional sample. Design remains a mockup only in Round 1; this is the implemented MVP.

## Architecture and limitations

```
Browser UI (HTML/CSS/ES modules)
    -> engine.js: extract -> classify -> validate exact offsets -> gap detection
    -> prioritized questions -> editable brief -> clipboard / local download
```

The proposal envisioned Next.js/React, FastAPI/Pydantic, LangGraph and an LLM with one retry. This first working build deliberately uses a dependency-free local deterministic fallback so judges can use it without cost, keys, connectivity beyond loading the static page or a login. **No live LLM, backend, or LangGraph integration is implemented or claimed.** The core engine result schema uses source, items, quotes with offsets, questions and deliverables; a future optional FastAPI/LLM adapter can return the same structure and revalidate every quote before displaying it.

Exact text matching demonstrates evidence integrity, not perfect understanding. Regular expressions cover common website/app terms and date/currency forms; unusual paraphrases, multiple languages, nuanced negation, OCR, implicit intent or complex conflicts can be missed. "Confirmed" means explicit detected wording, not client approval or a complete specification. Absence means not explicitly detected, not proven absent. Manual review remains essential. No price, schedule, acceptance promise or client communication is generated automatically. Don't paste sensitive information you cannot disclose; no request is transmitted or persisted by the app; copying/downloading is user-initiated.

### Testing

`npm test` tests exact evidence offsets, bakery and clinic examples, missing decisions, conflicts, negation, invalid input, and source preservation. A planned later evaluation against a larger labeled dataset will measure extraction precision and missed gaps; no performance targets or improvements from the proposal are claimed to have been achieved yet.

### AI assistance and ownership

This prototype source and tests were produced with AI assistance at Onkar's request during the Round 2 build window. It is not represented as personally authored or tested by Onkar. Onkar must inspect and validate it, be able to explain the implementation, and disclose AI assistance according to organizer instructions. No automatic external submission. No third-party dependencies or copied project code; the examples reflect the proposal and one newly drafted example.

Proposed next steps: clarify conflicting requirements more deeply, add user-approved reply revisions, evaluate accessibility and extraction coverage, and integrate an optional model only if permitted and available.

Optional Chromium end-to-end check with Python Playwright and installed Chromium:

```sh
python3 tests/browser_smoke.py
```

The smoke test starts a local HTTP server and checks the actual web interface, including examples, source highlighting, status filtering, editing, copy/download, invalid input, and a narrow mobile viewport.
