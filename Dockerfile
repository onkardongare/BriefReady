FROM python:3.12-slim-bookworm
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PORT=10000
RUN apt-get update && apt-get install -y --no-install-recommends nodejs && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt && useradd --system --no-create-home briefready
COPY index.html styles.css app.js engine.js package.json ./
COPY backend/main.py backend/bridge.mjs backend/__init__.py backend/
USER briefready
EXPOSE 10000
CMD ["sh", "-c", "exec uvicorn backend.main:app --host 0.0.0.0 --port \"${PORT:-10000}\" --no-access-log --no-proxy-headers --limit-concurrency 20"]
