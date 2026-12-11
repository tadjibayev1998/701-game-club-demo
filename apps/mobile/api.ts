export const DEFAULT_API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim() ?? "";

type DemoRecord = Record<string, any>;
type DemoState = {
  zones: DemoRecord[];
  pcs: DemoRecord[];
  sessions: DemoRecord[];
  reservations: DemoRecord[];
  customers: DemoRecord[];
  customerLogins: string[];
  products: DemoRecord[];
  shift: DemoRecord;
  nextId: DemoRecord;
  rates: DemoRecord[];
  tiers: DemoRecord[];
  expenses: DemoRecord[];
  staff: DemoRecord[];
  audit: DemoRecord[];
};

const demoSeed = (): DemoState => {
  const now = Date.now();
  const zones = [
    { id: 1, code: "main", name: "Main Zone", monitor_hz: 165 },
    { id: 2, code: "top", name: "Top Zone", monitor_hz: 320 },
    { id: 3, code: "pro", name: "Pro Zone", monitor_hz: 420 },
    { id: 4, code: "elite", name: "Elite Zone", monitor_hz: 500 },
  ];
  const pcs = Array.from({ length: 64 }, (_, index) => {
    const pcNumber = index + 1;
    const zone = pcNumber <= 40 ? zones[0] : pcNumber <= 50 ? zones[2] : pcNumber <= 60 ? zones[1] : zones[3];
    return {
      id: pcNumber, pc_number: pcNumber, display_name: `PC ${pcNumber}`, zone_id: zone.id,
      connection_status: pcNumber % 17 === 0 ? "offline" : "online",
      operational_status: pcNumber === 8 || pcNumber === 27 ? "locked" : "active",
    };
  });
  const customers = [
    { id: 1, username: "aziz", password: "1", full_name: "Azizbek Karimov", phone: "+998901112233", customer_type: "vip", paid_balance: 250000, bonus_balance: 45000, is_active: true },
    { id: 2, username: "javohir", password: "2", full_name: "Javohir Sobirov", phone: "+998935556677", customer_type: "ordinary", paid_balance: 85000, bonus_balance: 10000, is_active: true },
    { id: 3, username: "sardor", password: "3", full_name: "Sardor Aliyev", phone: "+998977778899", customer_type: "ordinary", paid_balance: 0, bonus_balance: 0, is_active: true },
    { id: 4, username: "bekzod", password: "4", full_name: "Bekzod Xasanov", phone: "+998909998877", customer_type: "vip", paid_balance: 510000, bonus_balance: 60000, is_active: true },
  ];
  const sessions = Array.from({ length: 9 }, (_, index) => {
    const pc = pcs[index * 2 + 1];
    return {
      id: index + 1, group_id: index + 1, pc_id: pc.id, pc_number: pc.pc_number,
      customer_id: customers[index % customers.length].id,
      started_at: new Date(now - (20 + index * 7) * 60000).toISOString(),
      expires_at: new Date(now + (35 + index * 8) * 60000).toISOString(),
      is_complimentary: index === 8, status: "active", payment_method: "pay_after_play", service_items: [],
    };
  });
  const products = [
    { id: 1, name: "Coca-Cola 0.5L", category: "drink", sale_price: 12000, purchase_cost: 8500, stock_quantity: 28, low_stock_threshold: 8, low_stock: false, is_active: true },
    { id: 2, name: "Flash Energy", category: "drink", sale_price: 10000, purchase_cost: 7000, stock_quantity: 5, low_stock_threshold: 8, low_stock: true, is_active: true },
    { id: 3, name: "Suv 0.5L", category: "drink", sale_price: 5000, purchase_cost: 2500, stock_quantity: 36, low_stock_threshold: 10, low_stock: false, is_active: true },
    { id: 4, name: "Snickers", category: "sweet", sale_price: 9000, purchase_cost: 6500, stock_quantity: 3, low_stock_threshold: 6, low_stock: true, is_active: true },
  ];
  return {
    zones, pcs, sessions, reservations: [], customers, customerLogins: customers.map((customer) => customer.username), products,
    shift: { id: 1, status: "open", opening_cash: 500000, expected_cash: 185000, expected_card: 240000, actual_cash: null, actual_card: null },
    nextId: { customer: 5, session: 10, reservation: 1, product: 5, expense: 4, staff: 4, rate: 17 },
    rates: zones.flatMap((zone) => [
      { id: zone.id * 10 + 1, zone_id: zone.id, period_code: "day", period_name: "10:00–18:00", hourly_rate: [10000, 15000, 20000, 25000][zone.id - 1], currency: "UZS", is_active: true },
      { id: zone.id * 10 + 2, zone_id: zone.id, period_code: "night", period_name: "18:00–10:00", hourly_rate: [12000, 17000, 22000, 30000][zone.id - 1], currency: "UZS", is_active: true },
    ]),
    tiers: [
      { id: 8, customer_type: "ordinary", paid_amount: 30000, bonus_amount: 6000, is_active: true },
      { id: 9, customer_type: "ordinary", paid_amount: 50000, bonus_amount: 15000, is_active: true },
      { id: 1, customer_type: "ordinary", paid_amount: 40000, bonus_amount: 8000, is_active: true },
      { id: 2, customer_type: "ordinary", paid_amount: 100000, bonus_amount: 30000, is_active: true },
      { id: 3, customer_type: "ordinary", paid_amount: 200000, bonus_amount: 80000, is_active: true },
      { id: 4, customer_type: "ordinary", paid_amount: 500000, bonus_amount: 250000, is_active: true },
      { id: 5, customer_type: "ordinary", paid_amount: 1000000, bonus_amount: 1000000, is_active: true },
      { id: 10, customer_type: "vip", paid_amount: 50000, bonus_amount: 20000, is_active: true },
      { id: 11, customer_type: "vip", paid_amount: 100000, bonus_amount: 40000, is_active: true },
      { id: 12, customer_type: "vip", paid_amount: 200000, bonus_amount: 100000, is_active: true },
    ],
    expenses: [
      { id: 1, category: "electricity", description: "Elektr energiyasi", amount: 1250000, payment_method: "cash", created_at: new Date(now - 86400000).toISOString() },
      { id: 2, category: "repairs", description: "Sichqoncha ta'miri", amount: 180000, payment_method: "card", created_at: new Date(now - 172800000).toISOString() },
      { id: 3, category: "other", description: "Tozalash vositalari", amount: 95000, payment_method: "cash", created_at: new Date(now - 259200000).toISOString() },
    ],
    staff: [
      { id: 1, username: "admin", full_name: "Club Administrator", role: "admin", is_active: true, created_at: new Date(now - 8640000000).toISOString() },
      { id: 2, username: "manager", full_name: "Sardor Manager", role: "manager", is_active: true, created_at: new Date(now - 6048000000).toISOString() },
      { id: 3, username: "cashier", full_name: "Dilshod Kassir", role: "cashier", is_active: true, created_at: new Date(now - 2592000000).toISOString() },
    ],
    audit: [] as DemoRecord[],
  };
};

let demoState = demoSeed();
function calculateSessionAmount(session: DemoRecord, end: Date): number {
  if (session.is_complimentary) return 0;
  const start = new Date(session.started_at);
  const stop = end < start ? start : end;
  let total = 0;
  let segmentMinutes = 0;
  let segmentRate = -1;
  const flush = () => { if (segmentMinutes > 0 && segmentRate >= 0) total += Math.ceil(segmentMinutes) * segmentRate / 60; };
  for (let t = start.getTime(); t < stop.getTime(); t += 60000) {
    const date = new Date(t);
    const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tashkent", hour: "2-digit", hourCycle: "h23" }).format(date));
    const period = hour >= 10 && hour < 18 ? "day" : "night";
    const billingZoneId = session.billing_zone_id ?? demoState.pcs.find((pc) => pc.id === session.pc_id)?.zone_id;
    const rate = demoState.rates.find((item) => item.zone_id === billingZoneId && item.period_code === period)?.hourly_rate ?? 0;
    if (rate !== segmentRate) { flush(); segmentMinutes = 0; segmentRate = rate; }
    segmentMinutes += 1;
  }
  flush();
  const services = (session.service_items ?? []).reduce((sum: number, item: DemoRecord) => sum + Number(item.total ?? 0), 0);
  if (session.is_day_package) return 40000 + services;
  return Math.round(total + services);
}
function settleSessionPayment(method: string, customerId: number | null | undefined, amount: number) {
  if (amount <= 0) return;
  if (method === "balance") {
    const customer = demoState.customers.find((item) => item.id === Number(customerId));
    if (!customer) throw new Error("Balansdan to'lash uchun mijoz biriktirilgan bo'lishi kerak.");
    if (customer.paid_balance + customer.bonus_balance < amount) throw new Error("Mijoz balansida mablag' yetarli emas.");
    const bonusUsed = Math.min(customer.bonus_balance, amount);
    customer.bonus_balance -= bonusUsed;
    customer.paid_balance -= amount - bonusUsed;
  } else {
    if (!demoState.shift || demoState.shift.status !== "open") throw new Error("Avval kassir smenasini oching.");
    const key = method === "card" ? "expected_card" : "expected_cash";
    demoState.shift[key] = Number(demoState.shift[key] ?? 0) + amount;
  }
}

export function resetDemoData() { demoState = demoSeed(); }

function demoRequest<T>(path: string, init: RequestInit = {}): T {
  const method = (init.method ?? "GET").toUpperCase();
  const cleanPath = path.split("?")[0];
  const body = init.body ? JSON.parse(String(init.body)) as DemoRecord : {};
  const now = new Date().toISOString();
  const log = (action: string, entity_type: string, entity_id?: string | number) => {
    demoState.audit.unshift({ id: Date.now(), actor_user_id: 1, action, entity_type, entity_id: String(entity_id ?? ""), details: "Demo rejimida bajarildi", created_at: now });
  };
  const report = () => ({
    actual_receipts: { cash: 185000, card: 240000, total: 425000, customer_top_up_receipts: 150000 },
    earned_revenue: { pc_sessions: 1380000, service_sales: 245000, service_gross_profit: 62000 },
    bonus_ledger: { granted: 25000, used: 10000 },
    expenses: { total: demoState.expenses.reduce((sum, item) => sum + item.amount, 0) },
    estimated_operating_profit: 1380000 + 62000 - demoState.expenses.reduce((sum, item) => sum + item.amount, 0),
  });
  if (cleanPath === "/auth/me") return { id: 1, username: "demo-admin", full_name: "Demo Administrator", role: "admin" } as T;
  if (cleanPath === "/auth/login") return { access_token: "701-DEMO" } as T;
  if (cleanPath === "/venue/zones") return demoState.zones as T;
  if (cleanPath === "/venue/pcs") return demoState.pcs as T;
  if (cleanPath === "/sessions/active") return demoState.sessions as T;
  if (cleanPath === "/cashier-shifts/current") return (demoState.shift?.status === "open" ? demoState.shift : null) as T;
  if (cleanPath === "/customers/top-up-tiers") return demoState.tiers as T;
  if (cleanPath === "/reservations") {
    if (method === "POST") {
      const pcId = Number(body.pc_id);
      const customerId = Number(body.customer_id);
      const startAt = new Date(String(body.start_at ?? ""));
      const pc = demoState.pcs.find((item) => item.id === pcId);
      const customer = demoState.customers.find((item) => item.id === customerId && item.is_active);
      if (!pc) throw new Error("PC raqami topilmadi.");
      if (!customer) throw new Error("Mavjud mijoz hisobini tanlang.");
      if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) throw new Error("Bron vaqti kelajakdagi sana va vaqt bo'lishi kerak.");
      if (pc.connection_status !== "online" || pc.operational_status !== "active") throw new Error("Bu PC hozir foydalanishga tayyor emas.");
      if (demoState.sessions.some((session) => session.pc_id === pcId)) throw new Error("Faol seansdagi PC ni bron qilib bo'lmaydi.");
      if (demoState.reservations.some((reservation) => reservation.pc_id === pcId && reservation.status === "reserved")) throw new Error("Bu PC uchun faol bron mavjud.");
      const item = {
        id: demoState.nextId.reservation++, pc_id: pc.id, pc_number: pc.pc_number,
        customer_id: customer.id, customer_name: customer.full_name || customer.username,
        customer_login: customer.username ?? "", start_at: startAt.toISOString(),
        status: "reserved", created_at: now,
      };
      demoState.reservations.unshift(item);
      log("reservation.create", "reservation", item.id);
      return item as T;
    }
    return demoState.reservations.filter((item) => item.status === "reserved").sort((a, b) => a.start_at.localeCompare(b.start_at)) as T;
  }
  const reservationCancel = cleanPath.match(/^\/reservations\/(\d+)\/cancel$/);
  if (reservationCancel && method === "POST") {
    const item = demoState.reservations.find((reservation) => reservation.id === Number(reservationCancel[1]) && reservation.status === "reserved");
    if (!item) throw new Error("Faol bron topilmadi.");
    item.status = "cancelled";
    item.cancelled_at = now;
    log("reservation.cancel", "reservation", item.id);
    return item as T;
  }
  if (cleanPath === "/customers") {
    if (method === "POST") {
      const login = String(body.login ?? "").trim();
      const password = String(body.password ?? "");
      if (!login) throw new Error("Loginni kiriting.");
      if (!password) throw new Error("Parolni kiriting.");
      if (demoState.customerLogins.some((entry) => entry.toLowerCase() === login.toLowerCase())) throw new Error("Bu login band. Boshqa login tanlang.");
      const item = { id: demoState.nextId.customer++, username: login, password, full_name: String(body.full_name ?? "").trim(), phone: String(body.phone ?? "").trim(), customer_type: "ordinary", paid_balance: 0, bonus_balance: 0, is_active: true };
      demoState.customers.unshift(item);
      demoState.customerLogins.push(login);
      log("customer.create", "customer", item.id);
      return { customer: item, credentials: { login, password } } as T;
    }
    return demoState.customers as T;
  }
  if (cleanPath === "/auth/users") {
    if (method === "POST") {
      const item = { id: demoState.nextId.staff++, username: body.username, full_name: body.full_name, role: body.role, is_active: true, created_at: now };
      demoState.staff.push(item); log("staff.create", "staff", item.id); return item as T;
    }
    return demoState.staff as T;
  }
  if (cleanPath === "/auth/audit") return demoState.audit as T;
  if (cleanPath === "/venue/zone-rates") return demoState.rates as T;
  if (cleanPath.startsWith("/venue/zone-rates/") && method === "PATCH") {
    const id = Number(cleanPath.split("/").pop()); const rate = demoState.rates.find((item) => item.id === id);
    if (rate) rate.hourly_rate = body.hourly_rate; log("tariff.update", "zone_rate", id); return rate as T;
  }
  if (cleanPath === "/services/products") {
    if (method === "POST") {
      const item = { id: demoState.nextId.product++, name: body.name, category: body.category, sale_price: body.sale_price, purchase_cost: body.purchase_cost, stock_quantity: 0, low_stock_threshold: 5, low_stock: true, is_active: true };
      demoState.products.push(item); log("product.create", "product", item.id); return item as T;
    }
    return demoState.products.filter((item) => item.is_active) as T;
  }
  if (cleanPath === "/services/alerts") return {
    low_stock: demoState.products.filter((item) => item.is_active && item.stock_quantity <= item.low_stock_threshold),
    expired: [], expiring_soon: [],
  } as T;
  const productMatch = cleanPath.match(/^\/services\/products\/(\d+)(?:\/(stock-receipts|adjustments))?$/);
  if (productMatch) {
    const product = demoState.products.find((item) => item.id === Number(productMatch[1]));
    if (!product) throw new Error("Demo mahsulot topilmadi.");
    if (!productMatch[2] && method === "PATCH") Object.assign(product, body, { low_stock: product.stock_quantity <= (body.low_stock_threshold ?? product.low_stock_threshold) });
    if (productMatch[2] === "stock-receipts") product.stock_quantity += Number(body.quantity ?? 0);
    if (productMatch[2] === "adjustments") product.stock_quantity += Number(body.quantity_delta ?? 0);
    log("product.update", "product", product.id); return product as T;
  }
  if (cleanPath === "/services/sales" && method === "POST") {
    let total = 0;
    const linkedSession = body.pc_session_id ? demoState.sessions.find((item) => item.id === Number(body.pc_session_id)) : null;
    if (body.pc_session_id && !linkedSession) throw new Error("Demo faol seansi topilmadi.");
    if (linkedSession?.is_complimentary) throw new Error("9+1 bepul PC uchun qo'shimcha xizmat savdosi demo rejimida taqiqlangan.");
    const saleLines: DemoRecord[] = [];
    for (const line of body.lines ?? []) {
      const product = demoState.products.find((item) => item.id === line.product_id);
      if (!product || product.stock_quantity < line.quantity) throw new Error("Demo omborida mahsulot yetarli emas.");
      product.stock_quantity -= line.quantity; total += product.sale_price * line.quantity;
      saleLines.push({ product_id: product.id, name: product.name, quantity: line.quantity, unit_price: product.sale_price, total: product.sale_price * line.quantity });
    }
    if (linkedSession) linkedSession.service_items = [...(linkedSession.service_items ?? []), ...saleLines];
    if (!linkedSession && body.payment_method === "balance" && body.customer_id) {
      const customer = demoState.customers.find((item) => item.id === Number(body.customer_id));
      if (!customer) throw new Error("Demo mijoz topilmadi.");
      if (body.balance_source === "paid") {
        if (customer.paid_balance < total) throw new Error("Mijozning asosiy balansida mablag' yetarli emas.");
        customer.paid_balance -= total;
      } else {
        if (customer.paid_balance + customer.bonus_balance < total) throw new Error("Demo mijoz balansida mablag' yetarli emas.");
        const bonusUsed = Math.min(customer.bonus_balance, total);
        customer.bonus_balance -= bonusUsed;
        customer.paid_balance -= total - bonusUsed;
      }
    }
    if (!linkedSession && body.payment_method !== "balance" && demoState.shift) {
      const key = body.payment_method === "card" ? "expected_card" : "expected_cash";
      demoState.shift[key] = Number(demoState.shift[key] ?? 0) + total;
    }
    log("service.sale", "sale"); return { total_amount: total, deferred_to_session_close: Boolean(linkedSession), replayed: false } as T;
  }
  if (cleanPath === "/cashier-shifts" && method === "POST") {
    demoState.shift = { id: 1, status: "open", opening_cash: Number(body.opening_cash ?? 0), expected_cash: 0, expected_card: 0, actual_cash: null, actual_card: null };
    log("shift.open", "cashier_shift", 1); return demoState.shift as T;
  }
  if (cleanPath.match(/^\/cashier-shifts\/\d+\/close$/)) {
    demoState.shift = { ...demoState.shift, status: "closed", actual_cash: body.actual_cash, actual_card: body.actual_card };
    log("shift.close", "cashier_shift", 1); return demoState.shift as T;
  }
  if (cleanPath === "/session-groups" && method === "POST") {
    const groupId = demoState.nextId.session;
    const pcIds = Array.isArray(body.pc_ids) ? body.pc_ids as number[] : [];
    if (pcIds.length < 1 || pcIds.length > 64 || new Set(pcIds).size !== pcIds.length) {
      throw new Error("1 dan 64 tagacha takrorlanmaydigan PC tanlang.");
    }
    const selectedPcs = pcIds.map((pcId) => demoState.pcs.find((item) => item.id === pcId));
    if (selectedPcs.some((pc) => !pc || pc.connection_status !== "online" || pc.operational_status !== "active" || demoState.sessions.some((session) => session.pc_id === pc!.id) || demoState.reservations.some((reservation) => reservation.pc_id === pc!.id && reservation.status === "reserved"))) {
      throw new Error("Tanlangan PC mavjud emas, band yoki hozir ishlatib bo'lmaydi.");
    }
    const complimentaryPcIds = Array.from({ length: Math.floor(pcIds.length / 10) }, () => 0);
    const availableForBonus = [...pcIds];
    complimentaryPcIds.forEach((_, index) => { const selected = Math.floor(Math.random() * availableForBonus.length); complimentaryPcIds[index] = availableForBonus.splice(selected, 1)[0]; });
    const complimentaryPcId = complimentaryPcIds[0] ?? null;
    const complimentarySet = new Set(complimentaryPcIds);
    const dayPackage = body.day_package === true;
    if (dayPackage && selectedPcs.some((pc) => pc!.zone_id !== 1)) throw new Error("Kunduzgi paket faqat Main Zone uchun.");
    const startTime = new Date();
    const tashkentHour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tashkent", hour: "2-digit", hourCycle: "h23" }).format(startTime));
    if (dayPackage && (tashkentHour < 10 || tashkentHour >= 18)) throw new Error("Kunduzgi paket faqat 10:00–18:00 oralig'ida boshlanadi.");
    const endTime = dayPackage ? new Date(startTime) : new Date(startTime.getTime() + Number(body.duration_minutes ?? 60) * 60000);
    if (dayPackage) endTime.setUTCHours(13, 0, 0, 0);
    const totalAmount = dayPackage ? (pcIds.length - complimentaryPcIds.length) * 40000 : pcIds.filter((id) => !complimentarySet.has(id)).reduce((sum, pcId) =>
      sum + calculateSessionAmount({ pc_id: pcId, started_at: startTime.toISOString(), is_complimentary: false, service_items: [] }, endTime), 0);
    if (body.payment_method === "balance") {
      const customer = demoState.customers.find((item) => item.id === Number(body.customer_id));
      if (!customer) throw new Error("Mijoz balansidan to'lov uchun mijozni tanlang.");
      if (customer.paid_balance + customer.bonus_balance < totalAmount) throw new Error("Mijoz balansida mablag' yetarli emas.");
      const bonusUsed = Math.min(customer.bonus_balance, totalAmount);
      customer.bonus_balance -= bonusUsed;
      customer.paid_balance -= totalAmount - bonusUsed;
    } else if (body.payment_method !== "pay_after_play" && demoState.shift) {
      const key = body.payment_method === "card" ? "expected_card" : "expected_cash";
      demoState.shift[key] = Number(demoState.shift[key] ?? 0) + totalAmount;
    }
    pcIds.forEach((pcId) => {
      const pc = demoState.pcs.find((item) => item.id === pcId);
      if (pc) demoState.sessions.push({
        id: demoState.nextId.session++, group_id: groupId, pc_id: pcId, pc_number: pc.pc_number,
        customer_id: body.customer_id ?? null, started_at: startTime.toISOString(),
        expires_at: dayPackage ? endTime.toISOString() : body.payment_method === "pay_after_play" ? null : endTime.toISOString(),
        is_complimentary: complimentarySet.has(pcId), is_day_package: dayPackage, status: "active",
        payment_method: body.payment_method ?? "cash", prepaid_amount: body.payment_method === "pay_after_play" || complimentarySet.has(pcId) ? 0 : dayPackage ? 40000 : calculateSessionAmount({ pc_id: pcId, started_at: startTime.toISOString(), is_complimentary: false, service_items: [] }, endTime),
        service_items: [],
      });
    });
    log("session_group.start", "session_group", groupId);
    return { id: groupId, group_size: pcIds.length, complimentary_pc_id: complimentaryPcId, complimentary_pc_ids: complimentaryPcIds, total_amount: totalAmount } as T;
  }
  if (cleanPath.match(/^\/session-groups\/\d+\/close$/)) {
    const id = Number(cleanPath.split("/")[2]);
    const group = demoState.sessions.filter((item) => item.group_id === id);
    const paymentMethod = body.payment_method ?? "cash";
    const total = group.reduce((sum, session) => sum + (session.is_complimentary ? 0 : Math.max(0, calculateSessionAmount(session, new Date(now)) - Number(session.prepaid_amount ?? 0))), 0);
    settleSessionPayment(paymentMethod, body.customer_id ?? group.find((item) => item.customer_id)?.customer_id, total);
    demoState.sessions = demoState.sessions.filter((item) => item.group_id !== id);
    log("session_group.close", "session_group", id); return { ok: true, total_amount: total } as T;
  }
  const transferMatch = cleanPath.match(/^\/sessions\/(\d+)\/transfer$/);
  if (transferMatch && method === "POST") {
    const id = Number(transferMatch[1]);
    const session = demoState.sessions.find((item) => item.id === id);
    const targetPcId = Number(body.target_pc_id);
    const targetPc = demoState.pcs.find((item) => item.id === targetPcId);
    if (!session) throw new Error("Faol seans topilmadi.");
    if (!targetPc || targetPc.id === session.pc_id || targetPc.connection_status !== "online" || targetPc.operational_status !== "active" || demoState.sessions.some((item) => item.pc_id === targetPcId)) {
      throw new Error("Tanlangan yangi PC band yoki foydalanishga tayyor emas.");
    }
    const previousPcNumber = session.pc_number;
    session.billing_zone_id = session.billing_zone_id ?? demoState.pcs.find((item) => item.id === session.pc_id)?.zone_id ?? null;
    session.pc_id = targetPc.id;
    session.pc_number = targetPc.pc_number;
    log("session.transfer", "session", id);
    return { ...session, previous_pc_number: previousPcNumber } as T;
  }
  const sessionMatch = cleanPath.match(/^\/sessions\/(\d+)\/(close|extend)$/);
  if (sessionMatch) {
    const id = Number(sessionMatch[1]); const session = demoState.sessions.find((item) => item.id === id);
    if (!session) return { ok: true } as T;
    if (sessionMatch[2] === "close") {
      const amount = session.is_complimentary ? 0 : Math.max(0, calculateSessionAmount(session, new Date(now)) - Number(session.prepaid_amount ?? 0));
      settleSessionPayment(body.payment_method ?? "cash", body.customer_id ?? session.customer_id, amount);
      demoState.sessions = demoState.sessions.filter((item) => item.id !== id);
      log("session.close", "session", id); return { ...session, settled_amount: amount } as T;
    }
    session.expires_at = new Date(new Date(session.expires_at ?? now).getTime() + Number(body.additional_minutes ?? 60) * 60000).toISOString();
    log("session.extend", "session", id); return session as T;
  }
  if (cleanPath.startsWith("/customers/") && cleanPath.endsWith("/debit") && method === "POST") {
    const customerId = Number(cleanPath.split("/")[2]);
    const customer = demoState.customers.find((item) => item.id === customerId);
    const amount = Number(body.amount ?? 0);
    if (!customer || !Number.isSafeInteger(amount) || amount <= 0) throw new Error("Mijoz yoki summa noto'g'ri.");
    if (customer.paid_balance < amount) throw new Error("Asosiy balansda mablag' yetarli emas.");
    customer.paid_balance -= amount;
    log("customer.paid_balance.debit", "customer", customer.id);
    return { debited_amount: amount, paid_balance: customer.paid_balance } as T;
  }
  const customerMatch = cleanPath.match(/^\/customers\/(\d+)\/(top-ups|type)$/);
  if (customerMatch) {
    const customer = demoState.customers.find((item) => item.id === Number(customerMatch[1]));
    if (!customer) throw new Error("Demo mijoz topilmadi.");
    if (customerMatch[2] === "type") { customer.customer_type = body.customer_type; log("customer.type", "customer", customer.id); return customer as T; }
    const amount = Number(body.paid_amount ?? 0);
    const tier = demoState.tiers.find((item) => item.customer_type === customer.customer_type && item.paid_amount === amount && item.is_active);
    const bonus = tier?.bonus_amount ?? 0; customer.paid_balance += amount; customer.bonus_balance += bonus;
    if (demoState.shift) {
      const key = body.payment_method === "card" ? "expected_card" : "expected_cash";
      demoState.shift[key] = Number(demoState.shift[key] ?? 0) + amount;
    }
    log("customer.top_up", "customer", customer.id); return { receipt_amount: amount, bonus_granted: bonus } as T;
  }
  const pcWake = cleanPath.match(/^\/venue\/pcs\/(\d+)\/wake$/);
  const pcCommand = cleanPath.match(/^\/venue\/pcs\/(\d+)\/commands$/);
  if (pcWake || pcCommand) {
    const id = Number((pcWake ?? pcCommand)![1]); const pc = demoState.pcs.find((item) => item.id === id);
    if (!pc) throw new Error("Demo PC topilmadi.");
    if (pcWake) {
      pc.connection_status = "online";
      pc.operational_status = "active";
    } else if (body.command_type === "lock") {
      pc.operational_status = "locked";
    } else if (body.command_type === "unlock") {
      pc.operational_status = "active";
    } else if (body.command_type === "shutdown") {
      pc.connection_status = "offline";
      pc.operational_status = "active";
    } else if (body.command_type === "restart") {
      pc.connection_status = "online";
      pc.operational_status = "active";
    } else {
      throw new Error("Demo PC buyrug'i qo'llab-quvvatlanmaydi.");
    }
    log(pcWake ? "pc.wake" : `pc.${body.command_type}`, "pc", id); return { ok: true } as T;
  }
  if (cleanPath === "/finance/expenses") {
    if (method === "POST") {
      const item = { id: demoState.nextId.expense++, category: body.category, description: body.description, amount: body.amount, payment_method: body.payment_method, created_at: now };
      demoState.expenses.unshift(item); log("expense.create", "expense", item.id); return item as T;
    }
    return demoState.expenses as T;
  }
  if (cleanPath === "/finance/reports/overview") return report() as T;
  throw new Error(`Demo rejimida bu amal hali qo'llab-quvvatlanmaydi: ${method} ${cleanPath}`);
}

export async function api<T>(
  path: string,
  token?: string | null,
  init: RequestInit = {},
  baseUrl: string = DEFAULT_API_BASE_URL,
): Promise<T> {
  if (token === "701-DEMO") {
    await new Promise((resolve) => setTimeout(resolve, 160));
    return demoRequest<T>(path, init);
  }
  const configuredBase = baseUrl.trim();
  if (!configuredBase) {
    throw new Error("EXPO_PUBLIC_API_URL sozlanmagan. Mobil ilovani klub API manziliga ulang.");
  }
  const apiBase = configuredBase.endsWith("/") ? configuredBase : configuredBase + "/";
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${apiBase}${path.replace(/^\//, "")}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    let message = `API xatosi: ${response.status}`;
    try {
      const body = await response.json() as { detail?: string };
      if (body.detail) message = body.detail;
    } catch {
      // Keep the HTTP status as the fallback message.
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return await response.json() as T;
}
