# Local development only: the site deploys as a Cloudflare Worker.
FROM node:22-bookworm-slim

# For workerd, a native binary.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates libstdc++6 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

EXPOSE 3000 4173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
