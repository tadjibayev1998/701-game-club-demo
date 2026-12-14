import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_DEMO_HTML } from "./adminDemoHtml";

test("mobile bundle contains the complete admin login and role entry", () => {
  assert.match(ADMIN_DEMO_HTML, /id="loginScreen"/);
  assert.match(ADMIN_DEMO_HTML, /id="loginUsername"/);
  assert.match(ADMIN_DEMO_HTML, /id="loginPassword"/);
  assert.match(ADMIN_DEMO_HTML, /function loginDemo\(\)/);
  assert.match(ADMIN_DEMO_HTML, /window\.findDemoStaff/);
  assert.doesNotMatch(ADMIN_DEMO_HTML, /VAQTINCHALIK DEMO LOGINLARI|Login: <strong>yusuf|Parol: <strong>0701demo|Login: <strong>caesar|Parol: <strong>12701demo/);
});

test("mobile bundle contains all approved admin sections", () => {
  const pages = [...ADMIN_DEMO_HTML.matchAll(/<section class="page[^"]*" id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(pages, ["page-overview", "page-sessions", "page-bookings", "page-customers", "page-cashier", "page-bar", "page-finance", "page-network", "page-settings", "page-superadmin"]);
});

test("mobile bundle preserves the approved 64-PC interactive floor map", () => {
  const hotspots = [...ADMIN_DEMO_HTML.matchAll(/\[\d+,\s*\d+\.\d+,\s*\d+\.\d+\]/g)];
  assert.equal(hotspots.length, 64);
  assert.match(ADMIN_DEMO_HTML, /function mapMarkup\(\)/);
  assert.match(ADMIN_DEMO_HTML, /function pcClick\(/);
  assert.match(ADMIN_DEMO_HTML, /clubMapImageUrl/);
});

test("mobile bundle includes responsive layout and shift modal", () => {
  assert.match(ADMIN_DEMO_HTML, /@media\(max-width:700px\)\{\.app\{grid-template-columns:1fr\}/);
  assert.match(ADMIN_DEMO_HTML, /@media\(max-width:760px\)/);
  assert.match(ADMIN_DEMO_HTML, /\.map-image-stage\{width:760px;min-width:760px/);\n  assert.match(ADMIN_DEMO_HTML, /touch-action:pan-x/);\n  assert.match(ADMIN_DEMO_HTML, /function beginMapDrag\\(/);
  assert.match(ADMIN_DEMO_HTML, /id="cashierShiftModal"/);
  assert.match(ADMIN_DEMO_HTML, /function startCashierShift\(/);
  assert.match(ADMIN_DEMO_HTML, /function closeCashierShift\(/);
});
