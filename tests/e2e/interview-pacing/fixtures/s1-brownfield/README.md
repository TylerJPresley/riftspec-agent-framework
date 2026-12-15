# Webhook Relay Service

Run `node src/server.js` to start the HTTP webhook relay on port `3000`.
Failed deliveries automatically retry up to `5` times with fixed 10s intervals.
