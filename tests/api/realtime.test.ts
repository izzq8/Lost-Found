import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { subscribeToChanges } from "../../src/lib/supabase/realtime";

test("Realtime menyaring notifikasi, menggabungkan peristiwa, dan melepas langganan", async () => {
  const filters: object[] = [];
  const callbacks: Array<() => void> = [];
  let calls = 0;
  let closed = false;
  const channel = {
    on(event: string, filter: object, notify: () => void) {
      assert.equal(event, "postgres_changes");
      filters.push(filter);
      callbacks.push(notify);
      return channel;
    },
    subscribe() {},
  };
  const client = {
    channel: () => channel,
    removeChannel(value: object) {
      assert.equal(value, channel);
      closed = true;
    },
  };
  const dispose = subscribeToChanges(client as unknown as Parameters<typeof subscribeToChanges>[0], {
    tables: ["claims", "notifications", { table: "reports", event: "UPDATE" }],
    notificationUserId: "pengguna",
    onEvent: () => { calls++; },
    debounceMs: 1,
  });
  assert.deepEqual(filters, [
    { event: "*", schema: "public", table: "claims" },
    { event: "*", schema: "public", table: "notifications", filter: "user_id=eq.pengguna" },
    { event: "UPDATE", schema: "public", table: "reports" },
  ]);
  callbacks.forEach(emit => emit());
  await delay(15);
  assert.equal(calls, 1);
  callbacks[0]();
  dispose();
  await delay(15);
  assert.equal(calls, 1);
  assert.ok(closed);
});
