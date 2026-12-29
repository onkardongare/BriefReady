# BriefReady

Turn a vague client request into an evidence-backed, editable project brief. BriefReady is an interactive requirements workspace for freelancers, project teams and small businesses, built for HackTheFuture by Human AI.

[Open the live web app](https://onkardongare.github.io/BriefReady/?release=0.2.2) · [Demo guide](docs/ROUND2-DEMO.md)

## What it does

1. Paste a client message, or try a provided example.
2. Review confirmed requirements, ambiguous wording, unavailable details and exact source evidence.
3. Work through prioritized client questions. Record answers, mark the ones confirmed by the client, and explicitly reanalyse with these new statements. The original message stays intact.
4. Review the deliverables and edit, copy or download a draft brief.

**Confirmed** means explicitly detected from the supplied text; it does not mean the client has approved the entire scope. Check the original wording before agreeing to work. The app never contacts a client or submits the brief automatically.

## Run locally

Node 18+ and Python 3.12 are recommended.

### Browser-only (no dependencies or key)

```sh
npm test
npm start
# http://localhost:4173
```

The GitHub Pages version uses this route.

### Full-stack

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --no-access-log --no-proxy-headers
# http://127.0.0.1:8000
```

The server serves the same interactive frontend and the analysis API. Select server analysis explicitly; the browser-only mode remains available.

## Deploy on Render

1. Log into Render, create a **Web Service** and connect this GitHub repo (branch `main`).
2. Choose **Docker** runtime and the **Free** instance type. Leave Root Directory blank; use `./Dockerfile`.
3. Set Health Check Path to `/healthz`. The Docker image reads Render's supplied `PORT`; no custom build or start command is required.
4. Deploy, then open the assigned `onrender.com` URL. Select Server analysis and run a sample to verify it.
5. Keep the local GitHub Pages link available as a fallback. Free Render instances may sleep and take time to wake.

A `render.yaml` Blueprint is also included. See the [official deployment instructions](https://render.com/docs/docker), [health checks](https://render.com/docs/health-checks), and [free service limitations](https://render.com/docs/free).

### Optional AI assistance

The default workflow works without paid services, registration or credentials. A deployed service can enable AI-selected *additional source excerpts* for clarification using Gemini. Set these as **runtime environment variables** in the Render dashboard:

- `GEMINI_API_KEY`: key from [Google AI Studio](https://aistudio.google.com/apikey).
- `GEMINI_MODEL`: a supported structured-output text model in your project's available quota, for example `gemini-3.5-flash-lite` if eligible.

Use an unbilled, eligible free-tier project if you do not want charges. [Gemini pricing and availability](https://ai.google.dev/gemini-api/docs/pricing) can change; no free quota is guaranteed. Do not commit, publish or put keys in frontend code. Explicitly opt into sending the current input to the provider, and avoid private/confidential client information because free-tier content may be used to improve Google's products. See [Gemini terms](https://ai.google.dev/gemini-api/terms). If AI is unavailable or quotes fail validation, the system returns rules-based results with a clear notice. In-process limits reduce quota abuse but do not replace provider quotas or production authentication.

## Architecture

```text
Browser ────────────────→ Shared JS rules engine
   │ optional server
   └─→ FastAPI + Pydantic ─→ Bounded Node bridge ─→ Same engine
              │ optional user-approved AI
              └─→ Gemini → validate exact excerpts → unclear items only
```

The rules engine is shared, not duplicated. It checks exact UTF-16 character ranges, keeps negations and contradictions out of confirmed deliverables, and generates questions for missing decisions. The optional model cannot create confirmed requirements or automatically change scope. No persistent data store or account system is required. See [backend details](backend/README.md).

### Current limitations

This version uses pattern-based detection for common project terms. It may miss unfamiliar language, nuanced negation, complex contradictions, implicit requirements and OCR. Exact quote matching is evidence integrity, not proof of correct semantic interpretation. Human review remains essential. The proposal's full language-model orchestration and wider evaluation remain future work; only the implemented workflow is represented here.

### Verification

```sh
npm test
python -m pip install -r backend/requirements-dev.txt
python -m pytest -q backend/tests
```

Tests cover common examples, verified evidence, negation, ambiguous timing and budgets, source preservation, server/local consistency and model fallbacks (mock provider). See the Actions tab for test results. No live Gemini request is claimed without a configured key and real verification.

### AI assistance and ownership

Implementation and tests were created with AI assistance at Onkar's request during the Round 2 build window. This is not a claim that Onkar personally wrote or tested the code. The participant should review and validate the system, explain the architecture and his genuine contribution, and disclose assistance as required by event rules. No entry is submitted automatically.

### Clarification review and export (v0.2.2)
Applied client replies are separately included as reviewer-recorded clarifications in the editable brief, even when the rule engine does not recognize a reply as a known field. They never automatically become confirmed deliverables. Recurring questions display the previously applied answer for review. An incorrect or outdated reply can be withdrawn, triggering a fresh analysis without altering the original client message. If the draft was manually edited, BriefReady keeps it and explicitly flags that the underlying analysis has changed; review it or regenerate before sharing.
