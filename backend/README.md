# FastAPI backend & Render deployment

BriefReady is a stateless research prototype. The API invokes the same deterministic JavaScript engine as the browser via a fixed, bounded Node subprocess; no shell is used for analysis. A request can contain up to 10,000 UTF-16 code units, with a 100 KB JSON transport limit. The server never stores request text or writes it to logs. Access logging and proxy-header trust are disabled by the supplied launch command. Do not submit confidential or personal client data to any hosted service without authorization.

## Local development

Prerequisites: Python 3.12, Node.js 18+.

```sh
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --no-access-log --no-proxy-headers
```

Open http://127.0.0.1:8000. To run tests without any external provider requests:

```sh
pip install -r backend/requirements-dev.txt
python -m pytest -q backend/tests
npm test
```

## API

- `GET /healthz`: `{"status":"ok","ai_available":false}`. AI availability indicates configuration only, not a verified provider connection.
- `POST /api/v1/analyze`: JSON `{"request":"Build a website. No login.","use_ai":false}` returns `{"result":{...},"mode":"rules","notice":null}`. `result` uses the existing browser engine schema with UTF-16 offsets. Validation errors never echo supplied text.
- `use_ai` defaults to false; explicit opt-in is necessary. Cross-origin browser requests are rejected; no CORS policy is enabled. Only the four named frontend routes are served; no directory listing, source backend, or credentials are exposed.

## Deploy to Render (free prototype)

Use the root `render.yaml` blueprint or create a **Web Service**, choose Docker runtime and **Free** compute plan. Connect the repository, use the root Dockerfile, and configure the health check at `/healthz`. The Docker command binds to the platform `PORT`. No persistent disk, database, worker, API key or paid compute is required for the deterministic service. Confirm free plan selection and account spend settings before deploying. Free services have usage limits and idle sleep; the next request can take time to wake the service. See [Render free limits](https://render.com/docs/free) and [Blueprint specification](https://render.com/docs/blueprint-spec). Deployment and container build are not yet verified against a real Render account.

## Optional Gemini augmentation

The service operates entirely in rules mode unless both settings are provided in Render's **Environment** panel:

- `GEMINI_API_KEY`: an authorized Google AI Studio/Gemini Developer API key, never commit or share in chat.
- `GEMINI_MODEL`: the exact text-generation model identifier shown in the operator's project, currently available with structured JSON output. Choose a model with free-tier access if eligible. Do not enable billing for this prototype.

Model availability, quotas, pricing and data handling vary by model and account. Check [Gemini models](https://ai.google.dev/gemini-api/docs/models), [pricing](https://ai.google.dev/gemini-api/docs/pricing), [API terms](https://ai.google.dev/gemini-api/terms) and [structured outputs](https://ai.google.dev/gemini-api/docs/structured-output). No model is hardcoded because availability changes. Free-tier access does not imply confidential processing or unlimited calls. AI mode sends the supplied raw request to Google only when expressly enabled by the caller; review third-party terms and remove private information before opt-in.

The model is asked for up to four exact, complete source excerpts. The backend rejects fabricated, ambiguous, truncated or invalid quotes; overlapping deterministic evidence is ignored. Accepted excerpts only add **unclear** items and deterministic clarifying questions. Original requirements, confirmed count and deliverables never change. A provider error, timeout, invalid response, blank suggestions or a quota limit yields the unchanged deterministic result with a notice. No external tools or code execution are granted to the model. Tests use mocks; live Gemini access is unverified.

To limit abuse, AI requests are serialized and capped at six per rolling hour, twenty per rolling 24 hours, two per direct peer per hour and ten seconds between model calls, including failed attempts. Direct peer addresses are salted/hashes retained only in bounded process memory, not logged or persisted; forwarded addresses are not trusted. Behind Render a shared proxy may cause all users to share the stricter peer limit. Process restarts reset limits, so they are **not** a provider billing guarantee. Use a no-billing provider project with hard provider-side quotas, disable the key if any exposure is unacceptable, and add authentication/distributed quota enforcement before offering public AI access at scale. The deterministic path has its own concurrency bound.
