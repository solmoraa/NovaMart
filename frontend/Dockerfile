# El build es estático: corre en la arquitectura de quien construye (la
# imagen de AWS es arm64 y con emulación tarda mucho más).
FROM --platform=$BUILDPLATFORM node:24-alpine AS build

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN corepack enable
RUN pnpm install --frozen-lockfile

COPY index.html ./
COPY src ./src
COPY public ./public

# En AWS: BASE_PATH=/ecommerce/ y VITE_API_URL=/ecommerce/api/v1.
ARG BASE_PATH=/
ARG VITE_API_URL=http://127.0.0.1:8000/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm build --base=$BASE_PATH

FROM nginx:stable-alpine

# En AWS: NGINX_CONF=nginx.aws.conf (también sirve la API y el MCP).
ARG NGINX_CONF=nginx.conf
COPY $NGINX_CONF /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80 8000
