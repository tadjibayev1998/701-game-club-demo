import test from "node:test";
import assert from "node:assert/strict";
import { api, resetDemoData } from "./api.ts";

const call = (path, method = "GET", body) =>
  api(path, "701-DEMO", {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

test("demo seeds 64 PCs and four zones without a server", async () => {
  resetDemoData();
  const [pcs, zones] = await Promise.all([call("/venue/pcs"), call("/venue/zones")]);
  assert.equal(pcs.length, 64);
  assert.deepEqual(zones.map((zone) => zone.monitor_hz), [165, 320, 420, 500]);
  assert.equal(pcs.find((pc) => pc.pc_number === 41).zone_id, 3);
  assert.equal(pcs.find((pc) => pc.pc_number === 51).zone_id, 2);
  assert.equal(pcs.find((pc) => pc.pc_number === 61).zone_id, 4);
});

test("cashier shift can close and reopen", async () => {
  resetDemoData();
  const initial = await call("/cashier-shifts/current");
  assert.equal(initial.status, "open");
  await call(`/cashier-shifts/${initial.id}/close`, "POST", { actual_cash: 500000, actual_card: 240000 });
  assert.equal(await call("/cashier-shifts/current"), null);
  const reopened = await call("/cashier-shifts", "POST", { opening_cash: 200000 });
  assert.equal(reopened.status, "open");
  assert.equal(reopened.opening_cash, 200000);
});

test("10-PC session marks exactly one complimentary PC", async () => {
  resetDemoData();
  const pcIds = [1, 3, 5, 7, 9, 11, 13, 15, 19, 21];
  const result = await call("/session-groups", "POST", { pc_ids: pcIds, duration_minutes: 60 });
  assert.equal(result.group_size, 10);
  assert.ok(pcIds.includes(result.complimentary_pc_id));
  const sessions = await call("/sessions/active");
  assert.equal(sessions.filter((session) => session.group_id === result.id && session.is_complimentary).length, 1);
});

test("complimentary PC cannot receive an add-on service sale", async () => {
  resetDemoData();
  const result = await call("/session-groups", "POST", {
    pc_ids: [1, 3, 5, 7, 9, 11, 13, 15, 19, 21],
    duration_minutes: 60,
  });
  const sessions = await call("/sessions/active");
  const freeSession = sessions.find((session) => session.group_id === result.id && session.is_complimentary);
  const productsBefore = await call("/services/products");
  await assert.rejects(
    call("/services/sales", "POST", {
      lines: [{ product_id: 1, quantity: 1 }],
      pc_session_id: freeSession.id,
      payment_method: "cash",
    }),
    /bepul PC/,
  );
  const productsAfter = await call("/services/products");
  assert.equal(productsAfter.find((product) => product.id === 1).stock_quantity,
    productsBefore.find((product) => product.id === 1).stock_quantity);
});

test("customer bonus is spent before paid balance", async () => {
  resetDemoData();
  await call("/customers/3/top-ups", "POST", { paid_amount: 100000, payment_method: "cash" });
  await call("/services/sales", "POST", {
    lines: [{ product_id: 1, quantity: 1 }],
    customer_id: 3,
    payment_method: "balance",
  });
  const customers = await call("/customers");
  const customer = customers.find((item) => item.id === 3);
  assert.equal(customer.bonus_balance, 18000);
  assert.equal(customer.paid_balance, 100000);
});


test("ordinary 30k top-up receives 6k bonus and 50k receives 15k", async () => {
  resetDemoData();
  await call("/customers/3/top-ups", "POST", { paid_amount: 30000, payment_method: "cash" });
  let customer = (await call("/customers")).find((item) => item.id === 3);
  assert.equal(customer.paid_balance, 30000);
  assert.equal(customer.bonus_balance, 6000);
  await call("/customers/3/top-ups", "POST", { paid_amount: 50000, payment_method: "cash" });
  customer = (await call("/customers")).find((item) => item.id === 3);
  assert.equal(customer.paid_balance, 80000);
  assert.equal(customer.bonus_balance, 21000);
  await call("/customers/3/top-ups", "POST", { paid_amount: 100000, payment_method: "cash" });
  customer = (await call("/customers")).find((item) => item.id === 3);
  assert.equal(customer.bonus_balance, 51000);
});

test("VIP 50k, 100k and 200k top-ups use approved bonuses", async () => {
  resetDemoData();
  await call("/customers/1/top-ups", "POST", { paid_amount: 50000, payment_method: "card" });
  let customer = (await call("/customers")).find((item) => item.id === 1);
  assert.equal(customer.bonus_balance, 65000);
  await call("/customers/1/top-ups", "POST", { paid_amount: 100000, payment_method: "card" });
  customer = (await call("/customers")).find((item) => item.id === 1);
  assert.equal(customer.bonus_balance, 105000);
  await call("/customers/1/top-ups", "POST", { paid_amount: 200000, payment_method: "card" });
  customer = (await call("/customers")).find((item) => item.id === 1);
  assert.equal(customer.bonus_balance, 205000);
});

test("paid-only service sale does not spend bonus", async () => {
  resetDemoData();
  const before = (await call("/customers")).find((item) => item.id === 1);
  const beforePaid = before.paid_balance;
  const beforeBonus = before.bonus_balance;
  await call("/services/sales", "POST", {
    lines: [{ product_id: 1, quantity: 1 }],
    customer_id: 1,
    payment_method: "balance",
    balance_source: "paid",
  });
  const after = (await call("/customers")).find((item) => item.id === 1);
  assert.equal(after.paid_balance, beforePaid - 12000);
  assert.equal(after.bonus_balance, beforeBonus);
});

test("manual debit subtracts only from paid balance", async () => {
  resetDemoData();
  const before = (await call("/customers")).find((item) => item.id === 1);
  const beforePaid = before.paid_balance;
  const beforeBonus = before.bonus_balance;
  await call("/customers/1/debit", "POST", { amount: 10000, source: "paid_balance" });
  const after = (await call("/customers")).find((item) => item.id === 1);
  assert.equal(after.paid_balance, beforePaid - 10000);
  assert.equal(after.bonus_balance, beforeBonus);
});

test("session start supports paid-balance billing", async () => {
  resetDemoData();
  const before = (await call("/customers")).find((item) => item.id === 1);
  const beforePaid = before.paid_balance;
  const beforeBonus = before.bonus_balance;
  const result = await call("/session-groups", "POST", {
    pc_ids: [1],
    customer_id: 1,
    duration_minutes: 60,
    payment_method: "balance",
    balance_source: "bonus_first",
  });
  const after = (await call("/customers")).find((item) => item.id === 1);
  assert.ok(result.total_amount > 0);
  const bonusUsed = Math.min(beforeBonus, result.total_amount);
  assert.equal(after.bonus_balance, beforeBonus - bonusUsed);
  assert.equal(after.paid_balance, beforePaid - (result.total_amount - bonusUsed));
});

test("PC lock, unlock, restart, shutdown and wake commands update demo state", async () => {
  resetDemoData();
  const readPc = async () => (await call("/venue/pcs")).find((item) => item.id === 1);
  await call("/venue/pcs/1/commands", "POST", { command_type: "lock" });
  let pc = await readPc();
  assert.equal(pc.operational_status, "locked");
  await call("/venue/pcs/1/commands", "POST", { command_type: "unlock" });
  pc = await readPc();
  assert.equal(pc.operational_status, "active");
  await call("/venue/pcs/1/commands", "POST", { command_type: "restart" });
  pc = await readPc();
  assert.equal(pc.connection_status, "online");
  assert.equal(pc.operational_status, "active");
  await call("/venue/pcs/1/commands", "POST", { command_type: "shutdown" });
  pc = await readPc();
  assert.equal(pc.connection_status, "offline");
  await call("/venue/pcs/1/wake", "POST");
  pc = await readPc();
  assert.equal(pc.connection_status, "online");
  assert.equal(pc.operational_status, "active");
});


test("session group accepts more than ten PCs and supports pay-after-play", async () => {
  resetDemoData();
  const pcIds = [1, 3, 5, 7, 9, 11, 13, 15, 19, 21, 23, 25];
  const result = await call("/session-groups", "POST", {
    pc_ids: pcIds,
    duration_minutes: 60,
    payment_method: "pay_after_play",
  });
  assert.equal(result.group_size, 12);
  const active = await call("/sessions/active");
  const group = active.filter((item) => item.group_id === result.id);
  assert.equal(group.length, 12);
  assert.ok(group.every((item) => item.payment_method === "pay_after_play"));
  assert.ok(group.every((item) => item.prepaid_amount === 0));
  assert.ok(group.every((item) => item.expires_at === null));
  assert.equal(group.filter((item) => item.is_complimentary).length, 1);
  assert.ok(group.some((item) => item.is_complimentary));
});

test("9+1 complimentary PCs scale by each complete group of ten", async () => {
  resetDemoData();
  const twelve = [1, 3, 5, 7, 9, 11, 13, 15, 19, 20, 21, 22];
  const result12 = await call("/session-groups", "POST", { pc_ids: twelve, duration_minutes: 60, payment_method: "cash" });
  const sessions12 = (await call("/sessions/active")).filter((item) => item.group_id === result12.id);
  assert.equal(sessions12.filter((item) => item.is_complimentary).length, 1);
  assert.equal(result12.complimentary_pc_ids.length, 1);
  assert.equal(result12.total_amount, sessions12.filter((item) => !item.is_complimentary).reduce((sum, item) => sum + item.prepaid_amount, 0));

  resetDemoData();
  const twenty = [1, 3, 5, 7, 9, 11, 13, 15, 19, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31];
  const result20 = await call("/session-groups", "POST", { pc_ids: twenty, duration_minutes: 60, payment_method: "cash" });
  const sessions20 = (await call("/sessions/active")).filter((item) => item.group_id === result20.id);
  assert.equal(sessions20.filter((item) => item.is_complimentary).length, 2);
  assert.equal(result20.complimentary_pc_ids.length, 2);
  assert.equal(sessions20.filter((item) => item.prepaid_amount > 0).length, 18);
});

test("transferring a session to an empty PC preserves its timer and group", async () => {
  resetDemoData();
  const started = await call("/session-groups", "POST", { pc_ids: [1], duration_minutes: 120, payment_method: "pay_after_play" });
  const [session] = (await call("/sessions/active")).filter((item) => item.group_id === started.id);
  const startedAt = session.started_at;
  const expiry = session.expires_at;
  const groupId = session.group_id;
  const moved = await call(`/sessions/${session.id}/transfer`, "POST", { target_pc_id: 50 });
  assert.equal(moved.pc_id, 50);
  assert.equal(moved.pc_number, 50);
  assert.equal(moved.billing_zone_id, 1);
  assert.equal(moved.started_at, startedAt);
  assert.equal(moved.expires_at, expiry);
  assert.equal(moved.group_id, groupId);
  const active = await call("/sessions/active");
  const movedGroup = active.filter((item) => item.group_id === groupId);
  assert.equal(movedGroup.length, 1);
  assert.equal(movedGroup[0].pc_id, 50);
  await assert.rejects(() => call(`/sessions/${session.id}/transfer`, "POST", { target_pc_id: 4 }), /band|tayyor/);
});

test("timed group session sets an expiry for every selected PC", async () => {
  resetDemoData();
  const pcIds = [1, 3, 5, 7, 9, 11, 13, 15, 19, 21, 23, 25, 29, 31, 33];
  const startedAt = Date.now();
  const result = await call("/session-groups", "POST", {
    pc_ids: pcIds,
    duration_minutes: 120,
    payment_method: "cash",
  });
  const group = (await call("/sessions/active")).filter((item) => item.group_id === result.id);
  assert.equal(group.length, 15);
  assert.ok(group.every((item) => item.payment_method === "cash"));
  assert.ok(group.every((item) => item.expires_at !== null));
  assert.ok(group.every((item) => Math.abs(new Date(item.expires_at).getTime() - (startedAt + 120 * 60000)) < 5000));
  assert.equal(group.filter((item) => item.is_complimentary).length, 1);
  assert.equal(group.filter((item) => item.prepaid_amount > 0).length, 14);
});

test("bar sale linked to an active session is added to the close bill only", async () => {
  resetDemoData();
  const started = await call("/session-groups", "POST", {
    pc_ids: [1],
    customer_id: 2,
    duration_minutes: 60,
    payment_method: "pay_after_play",
  });
  const session = (await call("/sessions/active")).find((item) => item.group_id === started.id);
  const shiftBefore = await call("/cashier-shifts/current");
  const sale = await call("/services/sales", "POST", {
    lines: [{ product_id: 1, quantity: 2 }],
    pc_session_id: session.id,
    customer_id: 2,
    payment_method: "cash",
  });
  assert.equal(sale.total_amount, 24000);
  assert.equal(sale.deferred_to_session_close, true);
  const shiftAfter = await call("/cashier-shifts/current");
  assert.equal(shiftAfter.expected_cash, shiftBefore.expected_cash);
  const active = (await call("/sessions/active")).find((item) => item.id === session.id);
  assert.equal(active.service_items[0].total, 24000);
});

test("zone tariff can be updated from the demo editor", async () => {
  resetDemoData();
  await call("/venue/zone-rates/11", "PATCH", { hourly_rate: 11000 });
  const rates = await call("/venue/zone-rates");
  assert.equal(rates.find((rate) => rate.id === 11).hourly_rate, 11000);
});


test("closing a session settles linked bar items exactly once", async () => {
  resetDemoData();
  const started = await call("/session-groups", "POST", {
    pc_ids: [1],
    customer_id: 2,
    duration_minutes: 60,
    payment_method: "pay_after_play",
  });
  const session = (await call("/sessions/active")).find((item) => item.group_id === started.id);
  await call("/services/sales", "POST", {
    lines: [{ product_id: 1, quantity: 1 }],
    pc_session_id: session.id,
    customer_id: 2,
    payment_method: "cash",
  });
  const closed = await call("/sessions/" + session.id + "/close", "POST", { payment_method: "cash" });
  assert.ok(closed.settled_amount >= 12000);
  const shift = await call("/cashier-shifts/current");
  assert.ok(shift.expected_cash >= 185000 + closed.settled_amount);
  assert.equal((await call("/sessions/active")).some((item) => item.id === session.id), false);
});


test("daytime package is restricted to Main Zone and costs 40k per PC", async () => {
  resetDemoData();
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tashkent", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  if (hour < 10 || hour >= 18) return;
  const started = await call("/session-groups", "POST", {
    pc_ids: [1, 3],
    duration_minutes: 480,
    payment_method: "cash",
    day_package: true,
  });
  assert.equal(started.total_amount, 80000);
  const active = await call("/sessions/active");
  const group = active.filter((item) => item.group_id === started.id);
  assert.equal(group.length, 2);
  assert.ok(group.every((item) => item.is_day_package === true));
  assert.ok(group.every((item) => item.prepaid_amount === 40000));
  assert.ok(group.every((item) => new Date(item.expires_at).getUTCHours() === 13));
});

test("daytime package rejects non-Main Zone PCs", async () => {
  resetDemoData();
  await assert.rejects(() => call("/session-groups", "POST", {
    pc_ids: [41],
    duration_minutes: 480,
    payment_method: "cash",
    day_package: true,
  }), /faqat Main Zone/);
});

test("customer credentials accept one character, are unique, and remain visible to admin records", async () => {
  resetDemoData();
  await assert.rejects(call("/customers", "POST", { login: "", password: "x" }), /Login/);
  await assert.rejects(call("/customers", "POST", { login: "x", password: "" }), /Parol/);
  const created = await call("/customers", "POST", { login: "7", password: "a" });
  assert.equal(created.customer.full_name, "");
  assert.equal(created.customer.phone, "");
  assert.deepEqual(created.credentials, { login: "7", password: "a" });
  await assert.rejects(call("/customers", "POST", { login: "7", password: "b" }), /login band/);
  const listed = await call("/customers");
  assert.equal(listed[0].id, created.customer.id);
  assert.equal(listed[0].username, "7");
  assert.equal(listed[0].password, "a");
});

test("admin reservation requires a future slot and existing customer, blocks duplicate PC bookings and active sessions", async () => {
  resetDemoData();
  const pcId = 1;
  const startAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const reservation = await call("/reservations", "POST", { pc_id: pcId, customer_id: 2, start_at: startAt });
  assert.equal(reservation.pc_number, 1);
  assert.equal(reservation.customer_id, 2);
  assert.equal(reservation.status, "reserved");
  assert.equal((await call("/reservations")).length, 1);
  await assert.rejects(() => call("/reservations", "POST", { pc_id: pcId, customer_id: 3, start_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString() }), /faol bron/);
  await assert.rejects(() => call("/session-groups", "POST", { pc_ids: [pcId], duration_minutes: 60 }), /band|tayyor/);
  await assert.rejects(() => call("/reservations", "POST", { pc_id: 3, customer_id: 999, start_at: startAt }), /mijoz hisobini/);
  await assert.rejects(() => call("/reservations", "POST", { pc_id: 3, customer_id: 2, start_at: new Date(Date.now() - 1000).toISOString() }), /kelajak/);
});

test("cancelling an admin reservation releases the PC for a session", async () => {
  resetDemoData();
  const reservation = await call("/reservations", "POST", {
    pc_id: 1, customer_id: 2, start_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });
  await call("/reservations/" + reservation.id + "/cancel", "POST");
  assert.equal((await call("/reservations")).length, 0);
  const started = await call("/session-groups", "POST", { pc_ids: [1], duration_minutes: 60 });
  assert.equal(started.group_size, 1);
});
