# El build es estático: corre en la arquitectura de quien construye.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN corepack enable
RUN pnpm install --frozen-lockfile

COPY index.html ./
COPY src ./src
COPY public ./public

ARG BASE_PATH=/
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm build --base=$BASE_PATH

FROM nginx:stable-alpine

ARG NGINX_CONF=nginx.conf
COPY $NGINX_CONF /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80 8000
