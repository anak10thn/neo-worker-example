// Background worker: connects to NEO Queue (NATS) via the injected NATS_URL,
// subscribes to "jobs", processes messages. Publishes a self-test job on start
// so the round-trip is visible in logs. No HTTP server (not public).
const { connect, StringCodec } = require("nats");
const sc = StringCodec();
const url = process.env.NATS_URL || "";

// nats.js does not accept credentials embedded in the servers URL; split them.
function parseNats(u) {
  const m = u.match(/^nats:\/\/([^:]+):([^@]+)@(.+)$/);
  if (m) return { servers: m[3], user: decodeURIComponent(m[1]), pass: decodeURIComponent(m[2]) };
  return { servers: u.replace(/^nats:\/\//, "") };
}

async function main() {
  console.log("[worker] starting — NATS_URL present:", Boolean(url));
  if (!url) {
    console.log("[worker] no NATS_URL bound; idling as a background worker");
    setInterval(() => console.log("[worker] heartbeat"), 5000);
    return;
  }
  const opts = parseNats(url);
  console.log("[worker] connecting to NEO Queue at", opts.servers);
  const nc = await connect({ servers: opts.servers, user: opts.user, pass: opts.pass, name: "neo-worker-example" });
  console.log("[worker] connected to NEO Queue:", nc.getServer());
  const sub = nc.subscribe("jobs");
  console.log("[worker] subscribed to subject 'jobs' — waiting for messages…");
  setTimeout(() => { nc.publish("jobs", sc.encode(JSON.stringify({ hello: "from neo-worker", ts: Date.now() }))); console.log("[worker] published self-test job"); }, 2000);
  let n = 0;
  for await (const m of sub) {
    n++;
    console.log(`[worker] job #${n} received:`, sc.decode(m.data));
  }
}
main().catch((e) => { console.error("[worker] fatal:", e.message); process.exit(1); });
