// Background worker: connects to NEO Queue (NATS) via the injected NATS_URL,
// subscribes to "jobs", and processes messages. Publishes a self-test message
// on startup so the round-trip is visible in logs. No HTTP server (not public).
const { connect, StringCodec } = require("nats");
const sc = StringCodec();
const url = process.env.NATS_URL || "";

async function main() {
  console.log("[worker] starting — NATS_URL present:", Boolean(url));
  if (!url) {
    console.log("[worker] no NATS_URL bound; idling as a background worker");
    setInterval(() => console.log("[worker] heartbeat"), 5000);
    return;
  }
  const nc = await connect({ servers: url, name: "neo-worker-example" });
  console.log("[worker] connected to NEO Queue at", nc.getServer());
  const sub = nc.subscribe("jobs");
  console.log("[worker] subscribed to subject 'jobs' — waiting for messages…");
  // Self-test: publish one job so consumption is demonstrable in logs.
  setTimeout(() => { nc.publish("jobs", sc.encode(JSON.stringify({ hello: "from neo-worker", ts: Date.now() }))); console.log("[worker] published self-test job"); }, 2000);
  let n = 0;
  for await (const m of sub) {
    n++;
    console.log(`[worker] job #${n} received:`, sc.decode(m.data));
  }
}
main().catch((e) => { console.error("[worker] fatal:", e.message); process.exit(1); });
