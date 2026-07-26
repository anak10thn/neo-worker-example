FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY worker.js ./
# Default CMD is intentionally a no-op sentinel; the NEO worker start command
# ("node worker.js") overrides it — proving the command wiring works.
CMD ["node","-e","console.log('[default-cmd] should be overridden by start command'); setInterval(()=>{},1e9)"]
