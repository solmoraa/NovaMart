FROM node:24-alpine AS frontend-build

WORKDIR /frontend
COPY frontend/package.json frontend/pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY frontend/index.html ./
COPY frontend/src ./src
COPY frontend/public ./public
ENV VITE_API_URL=/api/v1
RUN pnpm build

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PYTHONPATH=/app/backend \
    NOVAMART_API_URL=http://127.0.0.1:8000

RUN apt-get update && apt-get install -y --no-install-recommends nginx gettext-base \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app ./app
COPY backend/mcp_server.py ./
COPY render /app/render
COPY --from=frontend-build /frontend/dist /usr/share/nginx/html
RUN rm -f /etc/nginx/sites-enabled/default

EXPOSE 10000
CMD ["bash", "/app/render/start.sh"]
