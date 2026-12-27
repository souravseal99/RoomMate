# --- Stage 1: Base ---
FROM node:24-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package*.json ./

# --- Stage 2: Development (Vite HMR + Compose Watch) ---
FROM base AS development
RUN npm install
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]

# --- Stage 3: Build (Production static bundle) ---
FROM base AS build
RUN npm ci
COPY . .
RUN npm run build

# --- Stage 4: Production (Lean Nginx static server) ---
FROM nginx:alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
RUN printf 'server {\n  listen 80;\n  root /usr/share/nginx/html;\n  index index.html;\n  location / {\n    try_files $uri $uri/ /index.html;\n  }\n}\n' > /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
