import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// Jalankan hanya terhadap hasil build lokal tanpa mengirim kredensial.
const listener = createServer();
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const { port } = listener.address();
await new Promise(resolve => listener.close(resolve));
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, [
  resolve("node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", String(port),
], { stdio: "inherit", windowsHide: true });

async function check(url, expected, method = "GET") {
  const response = await fetch(base + url, {
    method, redirect: "manual", signal: AbortSignal.timeout(6000),
  });
  assert.equal(response.status, expected, method + " " + url);
  return response;
}

try {
  for (let attempt = 0; attempt < 50; attempt++) {
    assert.equal(server.exitCode, null, "Server berhenti sebelum siap");
    try {
      const res = await fetch(base + "/login", { signal: AbortSignal.timeout(1200) });
      assert.match(await res.text(), /type="password"/);
      break;
    } catch (err) {
      if (attempt === 49 || err instanceof assert.AssertionError) throw err;
      await delay(200);
    }
  }
  for (const route of ["/register", "/forgot-password", "/logo.png"]) {
    await (await check(route, 200)).body?.cancel();
  }
  const routes = readdirSync("src/app", { recursive: true }).map(file => file.replaceAll("\\", "/"));
  let pages = 0;
  let methods = 0;
  for (const file of routes) {
    if (/^\((admin|user)\)\/.*\/page\.tsx$/.test(file)) {
      const url = file.replace(/^\([^)]+\)/, "").replace(/\/page\.tsx$/, "").replace(/\[\w+\]/g, "test");
      const response = await check(url, 307);
      const target = new URL(response.headers.get("location"), base);
      assert.equal(target.pathname, "/login");
      assert.equal(target.searchParams.get("redirect"), url);
      await response.body?.cancel();
      pages++;
    }
    if (!file.startsWith("api/") || !file.endsWith("/route.ts")) continue;
    const src = readFileSync(resolve("src/app", file), "utf8");
    const url = "/" + file.slice(0, -9).replace("[id]", "00000000-0000-4000-8000-000000000000");
    for (const [, method] of src.matchAll(/export (?:const |async function )(GET|POST|PATCH|DELETE)/g)) {
      const response = await check(url, 401, method);
      const body = await response.json();
      if (!url.includes("/cron/")) assert.equal(body.error.code, "UNAUTHORIZED");
      methods++;
    }
  }
  assert.ok(pages >= 33 && methods >= 70, "Jumlah rute berkurang");
  console.log("Lulus untuk", pages, "halaman terlindungi dan", methods, "metode API tanpa sesi.");
} finally {
  if (server.exitCode === null) server.kill();
}
