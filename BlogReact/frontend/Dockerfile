# Stage 1: Build the React application
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# Stage 2: Serve the application using unprivileged Nginx
FROM nginxinc/nginx-unprivileged:stable-alpine

# Upgrade Alpine packages and replace pinned NGINX packages
USER root

RUN apk update && \
    apk upgrade --no-cache busybox busybox-binsh ssl_client && \
    apk del nginx-module-geoip nginx-module-image-filter nginx-module-njs nginx-module-xslt && \
    sed -i '/^nginx=/d' /etc/apk/world && \
    apk del nginx && \
    apk add --no-cache nginx=1.30.9-r0

# Restore unprivileged execution
USER nginx

ENV BACKEND_HOST=blogapp-backend
ENV BACKEND_PORT=5000

COPY --from=builder /app/dist/ /usr/share/nginx/html/

COPY default.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
