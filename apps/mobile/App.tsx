import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import { DEFAULT_API_BASE_URL, api, resetDemoData } from "./api";

async function getStoredValue(key: string): Promise<string | null> {
  if (Platform.OS === "web") return typeof window === "undefined" ? null : window.localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}
async function setStoredValue(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") { if (typeof window !== "undefined") window.localStorage.setItem(key, value); return; }
  await SecureStore.setItemAsync(key, value);
}
async function deleteStoredValue(key: string): Promise<void> {
  if (Platform.OS === "web") { if (typeof window !== "undefined") window.localStorage.removeItem(key); return; }
  await SecureStore.deleteItemAsync(key);
}

type User = { id: number; username: string; full_name: string; role: string };
type Zone = { id: number; code: string; name: string; monitor_hz: number };
type PC = { id: number; pc_number: number; display_name: string; zone_id: number | null; connection_status: string; operational_status: string };
type Session = { id: number; group_id: number; pc_id: number; pc_number: number; billing_zone_id?: number | null; customer_id: number | null; started_at: string; expires_at: string | null; is_complimentary: boolean; status: string; payment_method?: string; prepaid_amount?: number; service_items?: { name: string; quantity: number; unit_price: number; total: number }[] };
type Customer = { id: number; username?: string; password?: string; full_name: string; phone: string; customer_type: string; paid_balance: number; bonus_balance: number; is_active: boolean };
type Shift = { id: number; status: string; opening_cash: number; expected_cash: number | null; expected_card: number | null; actual_cash: number | null; actual_card: number | null };
type TopUpTier = { id: number; customer_type: string; paid_amount: number; bonus_amount: number; is_active: boolean };
type ServiceProduct = { id: number; name: string; category: string; sale_price: number; stock_quantity: number; low_stock: boolean; is_active: boolean };
type ExpenseRecord = { id: number; category: string; description: string; amount: number; payment_method: string; created_at: string };
type ZoneHourlyRate = { id: number; zone_id: number; period_code: string; period_name: string; hourly_rate: number; currency: string; is_active: boolean };
type StaffUser = { id: number; username: string; full_name: string; role: string; is_active: boolean; created_at: string };
type AuditEntry = { id: number; actor_user_id: number | null; action: string; entity_type: string; entity_id: string | null; details: string; created_at: string };
type Reservation = { id: number; pc_id: number; pc_number: number; customer_id: number; customer_name: string; customer_login: string; start_at: string; status: "reserved" | "cancelled"; created_at: string };
type InventoryAlerts = { low_stock: ServiceProduct[]; expired: ServiceProduct[]; expiring_soon: ServiceProduct[] };
type Report = {
  actual_receipts: { cash: number; card: number; total: number; customer_top_up_receipts: number };
  earned_revenue: { pc_sessions: number; service_sales: number; service_gross_profit: number };
  bonus_ledger: { granted: number; used: number };
  expenses: { total: number };
  estimated_operating_profit: number;
};
type Page = "overview" | "pcs" | "reservations" | "customers" | "services" | "tariffs" | "team" | "finance";
const normalizeApiBase = (value: string) => {
  const parsed = new URL(value.trim());
  if (!["http:", "https:"].includes(parsed.protocol) || !parsed.host) {
    throw new Error("API manzili http:// yoki https:// bilan boshlanishi kerak.");
  }
  return parsed.toString().replace(/\/+$/, "");
};
const money = (value: number) => new Intl.NumberFormat("uz-UZ").format(value) + " so'm";
const todayDateInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

export default function App() {
  const { width: viewportWidth } = useWindowDimensions();
  const [token, setToken] = useState<string | null>(null);
  const [apiBase, setApiBase] = useState(DEFAULT_API_BASE_URL);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showServerLogin, setShowServerLogin] = useState(false);
  const [zones, setZones] = useState<Zone[]>([]);
  const [pcs, setPcs] = useState<PC[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [reservationPcNumber, setReservationPcNumber] = useState("");
  const [reservationCustomerId, setReservationCustomerId] = useState("");
  const [reservationCustomerLoginSearch, setReservationCustomerLoginSearch] = useState("");
  const [reservationDate, setReservationDate] = useState(todayDateInput());
  const [reservationTime, setReservationTime] = useState("18:00");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [reportStart, setReportStart] = useState(todayDateInput());
  const [reportEnd, setReportEnd] = useState(todayDateInput());
  const [shift, setShift] = useState<Shift | null>(null);
  const [topUpTiers, setTopUpTiers] = useState<TopUpTier[]>([]);
  const [products, setProducts] = useState<ServiceProduct[]>([]);
  const [inventoryAlerts, setInventoryAlerts] = useState<InventoryAlerts>({ low_stock: [], expired: [], expiring_soon: [] });
  const [productEditPrice, setProductEditPrice] = useState("");
  const [productEditThreshold, setProductEditThreshold] = useState("");
  const [productEditExpiry, setProductEditExpiry] = useState("");
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [zoneRates, setZoneRates] = useState<ZoneHourlyRate[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [staffUsername, setStaffUsername] = useState("");
  const [staffFullName, setStaffFullName] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffRole, setStaffRole] = useState<"admin" | "manager" | "cashier">("cashier");
  const [tariffEdits, setTariffEdits] = useState<Record<number, string>>({});
  const [productName, setProductName] = useState("");
  const [productCategory, setProductCategory] = useState<"drink" | "sweet">("drink");
  const [productCost, setProductCost] = useState("0");
  const [productPrice, setProductPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("1");
  const [stockUnitCost, setStockUnitCost] = useState("0");
  const [stockAdjustmentDelta, setStockAdjustmentDelta] = useState("1");
  const [stockAdjustmentReason, setStockAdjustmentReason] = useState("");
  const [serviceQuantity, setServiceQuantity] = useState("1");
  const [serviceCustomerId, setServiceCustomerId] = useState("");
  const [serviceSessionId, setServiceSessionId] = useState("");
  const [servicePaymentMethod, setServicePaymentMethod] = useState<"cash" | "card" | "balance">("cash");
  const [expenseCategory, setExpenseCategory] = useState<"rent" | "electricity" | "repairs" | "tax" | "other">("other");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expensePaymentMethod, setExpensePaymentMethod] = useState<"cash" | "card">("cash");
  const [openingCash, setOpeningCash] = useState("0");
  const [actualCash, setActualCash] = useState("");
  const [actualCard, setActualCard] = useState("");
  const [discrepancyReason, setDiscrepancyReason] = useState("");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newCustomerLogin, setNewCustomerLogin] = useState("");
  const [newCustomerPassword, setNewCustomerPassword] = useState("");
  const [showNewCustomerPassword, setShowNewCustomerPassword] = useState(false);
  const [createdCustomerCredentials, setCreatedCustomerCredentials] = useState<{ login: string; password: string } | null>(null);
  const [topUpAmount, setTopUpAmount] = useState("30000");
  const [topUpMethod, setTopUpMethod] = useState<"cash" | "card">("cash");
  const [sessionDuration, setSessionDuration] = useState("1");
  const [sessionStartModalOpen, setSessionStartModalOpen] = useState(false);
  const [sessionStartMode, setSessionStartMode] = useState<"pay_after_play" | "timed">("pay_after_play");
  const [sessionCustomerId, setSessionCustomerId] = useState("");
  const [sessionCustomerSearch, setSessionCustomerSearch] = useState("");
  const [sessionPaymentMethod, setSessionPaymentMethod] = useState<"cash" | "card" | "balance">("cash");
  const [sessionStartPaymentMethod, setSessionStartPaymentMethod] = useState<"cash" | "card" | "balance">("cash");
  const [pendingClose, setPendingClose] = useState<{ session: Session; group: boolean } | null>(null);
  const [pendingTransfer, setPendingTransfer] = useState<Session | null>(null);
  const [transferTargetPcId, setTransferTargetPcId] = useState<number | null>(null);
  const [closePaymentMethod, setClosePaymentMethod] = useState<"cash" | "card" | "balance">("cash");
  const [clockNow, setClockNow] = useState(Date.now());
  const [serviceBalanceSource, setServiceBalanceSource] = useState<"paid" | "bonus_first">("bonus_first");
  const [manualDebitAmount, setManualDebitAmount] = useState("10000");
  const [selectedPcIds, setSelectedPcIds] = useState<number[]>([]);
  const [page, setPage] = useState<Page>("overview");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [pcWarning, setPcWarning] = useState<{ title: string; message: string } | null>(null);
  const idempotencyCache = useRef<Record<string, string>>({});
  const pcWarningTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (authToken: string) => {
    const [zoneData, pcData, sessionData, shiftData, rateData, customerData] = await Promise.all([
      api<Zone[]>("/venue/zones", authToken, {}, apiBase),
      api<PC[]>("/venue/pcs", authToken, {}, apiBase),
      api<Session[]>("/sessions/active", authToken, {}, apiBase),
      api<Shift | null>("/cashier-shifts/current", authToken, {}, apiBase),
      api<ZoneHourlyRate[]>("/venue/zone-rates", authToken, {}, apiBase),
      api<Customer[]>("/customers", authToken, {}, apiBase),
    ]);
    setZones(zoneData); setPcs(pcData); setSessions(sessionData); setShift(shiftData); setZoneRates(rateData); setCustomers(customerData);
    setReservations(authToken === "701-DEMO" ? await api<Reservation[]>("/reservations", authToken, {}, apiBase) : []);
  }, [apiBase]);

  const loadCustomers = useCallback(async () => {
    if (!token) return;
    const [customerData, tierData] = await Promise.all([
      api<Customer[]>("/customers", token, {}, apiBase),
      api<TopUpTier[]>("/customers/top-up-tiers", token, {}, apiBase),
    ]);
    setCustomers(customerData);
    setTopUpTiers(tierData);
  }, [token, apiBase]);

  const loadTeam = useCallback(async () => {
    if (!token || !user || !["admin", "manager"].includes(user.role)) return;
    const [staffData, auditData] = await Promise.all([
      api<StaffUser[]>("/auth/users", token, {}, apiBase),
      api<AuditEntry[]>("/auth/audit?limit=50", token, {}, apiBase),
    ]);
    setStaffUsers(staffData);
    setAuditEntries(auditData);
  }, [token, apiBase, user]);

  const loadZoneRates = useCallback(async () => {
    if (!token) return;
    setZoneRates(await api<ZoneHourlyRate[]>("/venue/zone-rates", token, {}, apiBase));
  }, [token, apiBase]);

  const loadProducts = useCallback(async () => {
    if (!token) return;
    const [productData, alertData] = await Promise.all([
      api<ServiceProduct[]>("/services/products", token, {}, apiBase),
      api<InventoryAlerts>("/services/alerts", token, {}, apiBase),
    ]);
    setProducts(productData);
    setInventoryAlerts(alertData);
  }, [token, apiBase]);

  const loadExpenses = useCallback(async () => {
    if (!token || !user || !["admin", "manager"].includes(user.role)) return;
    setExpenses(await api<ExpenseRecord[]>("/finance/expenses", token, {}, apiBase));
  }, [token, apiBase, user]);

  const loadReport = useCallback(async () => {
    if (!token) return;
    const start = new Date(`${reportStart}T00:00:00`);
    const end = new Date(`${reportEnd}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      throw new Error("Hisobot sanalari noto'g'ri yoki boshlanish sanasi tugash sanasidan keyin.");
    }
    end.setDate(end.getDate() + 1);
    const query = new URLSearchParams({ start_at: start.toISOString(), end_at: end.toISOString() });
    setReport(await api<Report>(`/finance/reports/overview?${query.toString()}`, token, {}, apiBase));
  }, [token, apiBase, reportStart, reportEnd]);

  useEffect(() => {
    Promise.all([
      getStoredValue("701_staff_token"),
      getStoredValue("701_api_base_url"),
    ]).then(([savedToken, savedApiBase]) => {
      if (savedApiBase) setApiBase(savedApiBase);
      if (savedToken) setToken(savedToken);
    }).catch(() => setError("Saqlangan sozlamalarni o'qib bo'lmadi."));
  }, []);

  useEffect(() => {
    if (!token || !apiBase) return;
    api<User>("/auth/me", token, {}, apiBase).then(setUser).catch(async () => {
      await deleteStoredValue("701_staff_token");
      setToken(null);
      setUser(null);
    });
  }, [token, apiBase]);

  useEffect(() => {
    if (token && user) {
      loadData(token).catch((e) => setError(e.message));
    }
  }, [token, user, loadData]);

  useEffect(() => {
    if (page === "customers") loadCustomers().catch((e) => setError(e.message));
    if (page === "services") { loadProducts().catch((e) => setError(e.message)); loadCustomers().catch((e) => setError(e.message)); }
    if (page === "tariffs" && user?.role === "admin") loadZoneRates().catch((e) => setError(e.message));
    if (page === "team" && user && ["admin", "manager"].includes(user.role)) loadTeam().catch((e) => setError(e.message));
    if (page === "finance") {
      loadReport().catch((e) => setError(e.message));
      loadExpenses().catch((e) => setError(e.message));
    }
  }, [page, loadCustomers, loadProducts, loadZoneRates, loadTeam, loadReport, loadExpenses, user]);

  const zoneById = useMemo(() => new Map(zones.map((zone) => [zone.id, zone])), [zones]);
  useEffect(() => { const timer = setInterval(() => setClockNow(Date.now()), 30000); return () => clearInterval(timer); }, []);

  const reservationCustomerMatches = useMemo(() => {
    const query = reservationCustomerLoginSearch.trim().toLowerCase();
    if (!query || reservationCustomerId) return [];
    return customers
      .filter((customer) => customer.is_active && (customer.username ?? "").toLowerCase().includes(query))
      .slice(0, 8);
  }, [customers, reservationCustomerLoginSearch, reservationCustomerId]);

  const sessionCustomerMatches = useMemo(() => {
    const query = sessionCustomerSearch.trim().toLowerCase();
    if (!query || sessionCustomerId) return [];
    return customers.filter((customer) => customer.is_active && customer.full_name.toLowerCase().includes(query)).slice(0, 8);
  }, [customers, sessionCustomerSearch, sessionCustomerId]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) =>
      customer.full_name.toLowerCase().includes(query) || customer.phone.includes(query) || (customer.username ?? "").toLowerCase().includes(query)
    );
  }, [customers, search]);

  function handleDemoLogin() {
    void deleteStoredValue("701_staff_token");
    resetDemoData();
    setError("");
    setPage("overview");
    setSearch("");
    setCustomers([]);
    setProducts([]);
    setExpenses([]);
    setStaffUsers([]);
    setAuditEntries([]);
    setZoneRates([]);
    setReport(null);
    setToken("701-DEMO");
    setUser({ id: 1, username: "demo-admin", full_name: "Demo Administrator", role: "admin" });
  }

  async function handleResetDemo() {
    Alert.alert("Demo ma’lumotlarini tiklash", "Barcha demo amallari boshlang‘ich holatga qaytariladi. Davom etilsinmi?", [
      { text: "Bekor qilish", style: "cancel" },
      { text: "Tiklash", style: "destructive", onPress: () => {
        resetDemoData();
        setError("");
        setPage("overview");
        void loadData("701-DEMO").then(() => {
          setCustomers([]); setProducts([]); setExpenses([]); setReport(null);
        }).catch((e) => setError(e instanceof Error ? e.message : "Demo tiklanmadi"));
      } },
    ]);
  }

  async function handleLogin() {
    setBusy(true);
    setError("");
    try {
      const normalizedApiBase = normalizeApiBase(apiBase);
      await setStoredValue("701_api_base_url", normalizedApiBase);
      setApiBase(normalizedApiBase);
      const result = await api<{ access_token: string }>("/auth/login", null, {
        method: "POST",
        body: JSON.stringify({ username: username.trim(), password }),
      }, normalizedApiBase);
      await setStoredValue("701_staff_token", result.access_token);
      setPassword("");
      setToken(result.access_token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tizimga kirib bo'lmadi");
    } finally {
      setBusy(false);
    }
  }

  async function saveApiBase() {
    try {
      const normalized = normalizeApiBase(apiBase);
      await setStoredValue("701_api_base_url", normalized);
      setApiBase(normalized);
      setError("Server manzili saqlandi.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "API manzili noto'g'ri");
    }
  }

  async function refreshAll() {
    if (!token) return;
    setRefreshing(true);
    setError("");
    try {
      await loadData(token);
      if (page === "customers") await loadCustomers();
      if (page === "services") await loadProducts();
      if (page === "tariffs" && user?.role === "admin") await loadZoneRates();
      if (page === "team" && user && ["admin", "manager"].includes(user.role)) await loadTeam();
      if (page === "finance") { await loadReport(); await loadExpenses(); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Yangilash amalga oshmadi");
    } finally {
      setRefreshing(false);
    }
  }

  async function logout() {
    await deleteStoredValue("701_staff_token");
    if (token === "701-DEMO") resetDemoData();
    setToken(null);
    setUser(null);
    setZones([]);
    setPcs([]);
    setSessions([]);
    setCustomers([]);
    setTopUpTiers([]);
    setProducts([]);
    setInventoryAlerts({ low_stock: [], expired: [], expiring_soon: [] });
    setExpenses([]);
    setZoneRates([]);
    setStaffUsers([]);
    setAuditEntries([]);
    setShift(null);
    setReport(null);
    setPage("overview");
    setSearch("");
  }

  const makeIdempotencyKey = () => `701-mobile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

  async function getIdempotencyKey(scope: string) {
    if (idempotencyCache.current[scope]) return idempotencyCache.current[scope];
    const stored = await getStoredValue("701_pending_idempotency");
    const pending = stored ? JSON.parse(stored) as Record<string, string> : {};
    if (!pending[scope]) {
      pending[scope] = makeIdempotencyKey();
      await setStoredValue("701_pending_idempotency", JSON.stringify(pending));
    }
    idempotencyCache.current = pending;
    return pending[scope];
  }

  async function clearIdempotencyKey(scope: string) {
    const stored = await getStoredValue("701_pending_idempotency");
    const pending = stored ? JSON.parse(stored) as Record<string, string> : {};
    delete pending[scope];
    idempotencyCache.current = pending;
    await setStoredValue("701_pending_idempotency", JSON.stringify(pending));
  }

  async function handleCreateProduct() {
    const price = Number(productPrice);
    const cost = Number(productCost);
    if (productName.trim().length < 2 || !Number.isSafeInteger(price) || price <= 0 || !Number.isSafeInteger(cost) || cost < 0) {
      setError("Mahsulot nomi, tannarxi va sotuv narxini tekshiring.");
      return;
    }
    setBusy(true); setError("");
    try {
      await api<ServiceProduct>("/services/products", token, {
        method: "POST",
        body: JSON.stringify({ name: productName.trim(), category: productCategory, purchase_cost: cost, sale_price: price }),
      }, apiBase);
      setProductName(""); setProductCost("0"); setProductPrice("");
      await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Mahsulot yaratilmadi"); }
    finally { setBusy(false); }
  }

  async function handleUpdateProduct(product: ServiceProduct) {
    const payload: Record<string, unknown> = {};
    if (productEditPrice.trim()) {
      const price = Number(productEditPrice);
      if (!Number.isSafeInteger(price) || price <= 0) { setError("Sotuv narxi noto'g'ri."); return; }
      payload.sale_price = price;
    }
    if (productEditThreshold.trim()) {
      const threshold = Number(productEditThreshold);
      if (!Number.isInteger(threshold) || threshold < 0) { setError("Kam qoldiq chegarasi noto'g'ri."); return; }
      payload.low_stock_threshold = threshold;
    }
    if (productEditExpiry.trim()) {
      const expiry = new Date(productEditExpiry);
      if (Number.isNaN(expiry.getTime())) { setError("Yaroqlilik sanasi noto'g'ri."); return; }
      payload.expires_at = expiry.toISOString();
    }
    if (!Object.keys(payload).length) { setError("Yangilash uchun narx, chegara yoki yaroqlilik sanasini kiriting."); return; }
    setBusy(true); setError("");
    try {
      await api(`/services/products/${product.id}`, token, { method: "PATCH", body: JSON.stringify(payload) }, apiBase);
      setProductEditPrice(""); setProductEditThreshold(""); setProductEditExpiry("");
      await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Mahsulot yangilanmadi"); }
    finally { setBusy(false); }
  }

  async function handleArchiveProduct(product: ServiceProduct) {
    const submit = async () => {
      setBusy(true); setError("");
      try {
        await api("/services/products/" + product.id, token, { method: "PATCH", body: JSON.stringify({ is_active: false }) }, apiBase);
        await loadProducts();
      } catch (e) { setError(e instanceof Error ? e.message : "Mahsulot arxivlanmadi"); }
      finally { setBusy(false); }
    };
    const message = product.name + " savdodan chiqariladi. Davom etilsinmi?";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) void submit();
    } else {
      Alert.alert("Mahsulotni arxivlash", message, [
        { text: "Bekor qilish", style: "cancel" },
        { text: "Arxivlash", style: "destructive", onPress: () => { void submit(); } },
      ]);
    }
  }

  async function handleReceiveStock(product: ServiceProduct) {
    const quantity = Number(stockQuantity);
    const unitCost = Number(stockUnitCost);
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(unitCost) || unitCost < 0) {
      setError("Kirim miqdori va tannarxini tekshiring.");
      return;
    }
    setBusy(true); setError("");
    try {
      const scope = `stock-receipt:actor:${user?.id ?? "unknown"}:${product.id}:${quantity}:${unitCost}`;
      const idempotencyKey = await getIdempotencyKey(scope);
      await api(`/services/products/${product.id}/stock-receipts`, token, {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ quantity, unit_cost: unitCost }),
      }, apiBase);
      await clearIdempotencyKey(scope);
      await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Ombor kirimi bajarilmadi"); }
    finally { setBusy(false); }
  }

  async function handleAdjustStock(product: ServiceProduct) {
    const delta = Number(stockAdjustmentDelta);
    const reason = stockAdjustmentReason.trim();
    if (!Number.isInteger(delta) || delta === 0 || delta < -100000 || delta > 100000 || reason.length < 3) {
      setError("Ombor tuzatishi uchun nol bo'lmagan miqdor va kamida 3 belgili sabab kiriting.");
      return;
    }
    setBusy(true); setError("");
    try {
      const scope = `stock-adjustment:actor:${user?.id ?? "unknown"}:${product.id}:${delta}:${reason}`;
      const idempotencyKey = await getIdempotencyKey(scope);
      await api(`/services/products/${product.id}/adjustments`, token, {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ quantity_delta: delta, reason }),
      }, apiBase);
      await clearIdempotencyKey(scope);
      setStockAdjustmentReason("");
      await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Ombor tuzatishi bajarilmadi"); }
    finally { setBusy(false); }
  }

  async function handleSellProduct(product: ServiceProduct) {
    const quantity = Number(serviceQuantity);
    const customerId = serviceCustomerId.trim() ? Number(serviceCustomerId) : null;
    const sessionId = serviceSessionId.trim() ? Number(serviceSessionId) : null;
    if (!Number.isInteger(quantity) || quantity <= 0 || (customerId !== null && (!Number.isInteger(customerId) || customerId <= 0)) || (sessionId !== null && (!Number.isInteger(sessionId) || sessionId <= 0))) {
      setError("Savdo miqdori, mijoz ID yoki seans ID noto'g'ri.");
      return;
    }
    if (!shift) { setError("Avval kassir smenasini oching."); return; }
    if (servicePaymentMethod === "balance" && !customerId) { setError("Balans orqali to'lov uchun mijoz ID kiriting."); return; }
    setBusy(true); setError("");
    try {
      const scope = `service-sale:actor:${user?.id ?? "unknown"}:${product.id}:${quantity}:${customerId ?? "walkin"}:${sessionId ?? "none"}:${servicePaymentMethod}`;
      const idempotencyKey = await getIdempotencyKey(scope);
      const result = await api<{ total_amount: number; replayed: boolean }>(
        "/services/sales", token,
        { method: "POST", headers: { "Idempotency-Key": idempotencyKey },
          body: JSON.stringify({
            lines: [{ product_id: product.id, quantity }],
            customer_id: customerId,
            pc_session_id: sessionId,
            payment_method: servicePaymentMethod,
            balance_source: serviceBalanceSource,
          }) },
        apiBase,
      );
      Alert.alert("Savdo bajarildi", `Jami: ${money(result.total_amount)}`);
      await clearIdempotencyKey(scope);
      await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Savdo bajarilmadi"); }
    finally { setBusy(false); }
  }

  async function handleCreateStaff() {
    if (staffUsername.trim().length < 3 || staffFullName.trim().length < 2 || staffPassword.length < 12) {
      setError("Login kamida 3, ism kamida 2, parol esa kamida 12 belgidan iborat bo'lishi kerak.");
      return;
    }
    setBusy(true); setError("");
    try {
      await api<StaffUser>("/auth/users", token, {
        method: "POST",
        body: JSON.stringify({
          username: staffUsername.trim(),
          full_name: staffFullName.trim(),
          password: staffPassword,
          role: staffRole,
        }),
      }, apiBase);
      setStaffUsername(""); setStaffFullName(""); setStaffPassword("");
      await loadTeam();
    } catch (e) { setError(e instanceof Error ? e.message : "Xodim yaratilmadi"); }
    finally { setBusy(false); }
  }

  async function handleUpdateTariff(rate: ZoneHourlyRate) {
    const amount = Number(tariffEdits[rate.id] ?? rate.hourly_rate);
    if (!Number.isSafeInteger(amount) || amount <= 0) { setError("Tarif summasini musbat butun son sifatida kiriting."); return; }
    setBusy(true); setError("");
    try {
      await api(`/venue/zone-rates/${rate.id}`, token, {
        method: "PATCH",
        body: JSON.stringify({ hourly_rate: amount }),
      }, apiBase);
      setTariffEdits((current) => ({ ...current, [rate.id]: String(amount) }));
      await loadZoneRates();
    } catch (e) { setError(e instanceof Error ? e.message : "Tarif yangilanmadi"); }
    finally { setBusy(false); }
  }

  async function handleCreateExpense() {
    const amount = Number(expenseAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0 || !expenseDescription.trim()) {
      setError("Xarajat summasi va izohini kiriting.");
      return;
    }
    setBusy(true); setError("");
    try {
      const scope = `expense:actor:${user?.id ?? "unknown"}:${shift?.id ?? "unlinked"}:${expenseCategory}:${expenseDescription.trim()}:${amount}:${expensePaymentMethod}`;
      const idempotencyKey = await getIdempotencyKey(scope);
      await api("/finance/expenses", token, {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({
          category: expenseCategory,
          description: expenseDescription.trim(),
          amount,
          payment_method: expensePaymentMethod,
          cashier_shift_id: shift?.id ?? null,
        }),
      }, apiBase);
      setExpenseDescription(""); setExpenseAmount("");
      await clearIdempotencyKey(scope);
      await loadExpenses(); await loadReport();
    } catch (e) { setError(e instanceof Error ? e.message : "Xarajat yozilmadi"); }
    finally { setBusy(false); }
  }

  async function handleOpenShift() {
    setBusy(true); setError("");
    try {
      await api<Shift>("/cashier-shifts", token, { method: "POST", body: JSON.stringify({ opening_cash: Number(openingCash) }) }, apiBase);
      await loadData(token!);
    } catch (e) { setError(e instanceof Error ? e.message : "Smena ochilmadi"); }
    finally { setBusy(false); }
  }

  async function handleCloseShift() {
    if (!shift) return;
    setBusy(true); setError("");
    try {
      await api<Shift>(`/cashier-shifts/${shift.id}/close`, token, {
        method: "POST",
        body: JSON.stringify({ actual_cash: Number(actualCash), actual_card: Number(actualCard), discrepancy_reason: discrepancyReason.trim() || null }),
      }, apiBase);
      setActualCash(""); setActualCard(""); setDiscrepancyReason("");
      await loadData(token!);
    } catch (e) { setError(e instanceof Error ? e.message : "Smena yopilmadi"); }
    finally { setBusy(false); }
  }

  async function handleStartGroup(mode: "pay_after_play" | "timed") {
    if (selectedPcIds.length < 1 || selectedPcIds.length > 64) { setError("1 dan 64 tagacha PC tanlang."); return; }
    if (!shift) { setError("Avval kassir smenasini oching."); return; }
    const hours = Number(sessionDuration);
    const duration = mode === "pay_after_play" ? 0 : Math.round(hours * 60);
    if (mode === "timed" && (!Number.isFinite(hours) || hours < 0.25 || hours > 12 || Math.abs(hours * 4 - Math.round(hours * 4)) > 0.0001)) { setError("Seans muddati 0.25–12 soat oralig'ida, 15 daqiqalik qadam bilan bo'lishi kerak."); return; }
    const customerId = sessionCustomerId.trim() ? Number(sessionCustomerId) : null;
    if (sessionCustomerId.trim() && (customerId === null || !Number.isInteger(customerId) || customerId <= 0)) { setError("Tanlangan mijoz noto'g'ri. Qayta tanlang."); return; }
    const paymentMethod = mode === "pay_after_play" ? "pay_after_play" : sessionStartPaymentMethod;
    if (paymentMethod === "balance" && customerId === null) { setError("Balansdan to'lov uchun mijozni tanlang."); return; }
    setBusy(true); setError("");
    try {
      const scope = `session-group:actor:${user?.id ?? "unknown"}:${[...selectedPcIds].sort((a, b) => a - b).join(",")}:${customerId ?? "walkin"}:${duration}:${paymentMethod}:${mode}`;
      const idempotencyKey = await getIdempotencyKey(scope);
      const result = await api<{ id: number; group_size: number; complimentary_pc_id: number | null; complimentary_pc_ids?: number[] }>(
        "/session-groups", token,
        { method: "POST", headers: { "Idempotency-Key": idempotencyKey },
          body: JSON.stringify({ pc_ids: [...selectedPcIds].sort((a, b) => a - b), customer_id: customerId, duration_minutes: duration, payment_method: paymentMethod, balance_source: "bonus_first", day_package: false }) },
        apiBase,
      );
      const bonusPcNumbers = (result.complimentary_pc_ids ?? (result.complimentary_pc_id ? [result.complimentary_pc_id] : [])).map((id) => pcs.find((pc) => pc.id === id)?.pc_number).filter((n): n is number => n !== undefined);
      setError(bonusPcNumbers.length ? `Seans boshlandi. 9+1: bepul PC ${bonusPcNumbers.join(", ")}.` : `${result.group_size} ta PC uchun seans boshlandi.`);
      await clearIdempotencyKey(scope);
      setSelectedPcIds([]);
      setSessionStartModalOpen(false);
      setSessionStartMode("pay_after_play");
      await loadData(token!);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Seans boshlanmadi";
      const normalized = message.toLowerCase();
      if (["band", "occupied", "busy", "faol seans", "active session", "already in use", "already active", "kompyuter band"].some((part) => normalized.includes(part))) {
        if (pcWarningTimeout.current) clearTimeout(pcWarningTimeout.current);
        const warningMessage = "Bu kompyuter band. Boshqa kompyuter tanlang.";
        setError("");
        setPcWarning({ title: "KOMPYUTER BAND", message: warningMessage });
        pcWarningTimeout.current = setTimeout(() => {
          setPcWarning((current) => current?.message === warningMessage ? null : current);
          pcWarningTimeout.current = null;
        }, 2000);
      } else {
        setError(message);
      }
    }
    finally { setBusy(false); }
  }

  async function handleCloseSession(session: Session, closeGroup = false) {
    setBusy(true); setError("");
    try {
      const method = session.is_complimentary && !closeGroup ? "cash" : closePaymentMethod === "balance" && !session.customer_id ? "cash" : closePaymentMethod;
      if (closeGroup) {
        await api(`/session-groups/${session.group_id}/close`, token, { method: "POST", body: JSON.stringify({ payment_method: method }) }, apiBase);
      } else {
        await api(`/sessions/${session.id}/close`, token, { method: "POST", body: JSON.stringify({ payment_method: method }) }, apiBase);
      }
      await loadData(token!);
    } catch (e) { setError(e instanceof Error ? e.message : "Seans yopilmadi"); }
    finally { setBusy(false); }
  }

  async function handleTransferSession() {
    if (!pendingTransfer || transferTargetPcId === null) return;
    setBusy(true); setError("");
    try {
      const target = pcs.find((pc) => pc.id === transferTargetPcId);
      if (!target) throw new Error("Yangi PC tanlanmadi.");
      await api(`/sessions/${pendingTransfer.id}/transfer`, token, { method: "POST", body: JSON.stringify({ target_pc_id: transferTargetPcId }) }, apiBase);
      setPendingTransfer(null); setTransferTargetPcId(null);
      setError(`PC ${target.pc_number} ga kochirildi. Vaqt va hisob saqlandi.`);
      await loadData(token!);
    } catch (e) { setError(e instanceof Error ? e.message : "Transfer bajarilmadi"); }
    finally { setBusy(false); }
  }

  async function handleExtendSession(session: Session) {
    setBusy(true); setError("");
    try {
      const scope = `session-extension:actor:${user?.id ?? "unknown"}:${session.id}:60`;
      const idempotencyKey = await getIdempotencyKey(scope);
      await api(`/sessions/${session.id}/extend`, token, {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ additional_minutes: 60 }),
      }, apiBase);
      await clearIdempotencyKey(scope);
      await loadData(token!);
    } catch (e) { setError(e instanceof Error ? e.message : "Seans uzaytirilmadi"); }
    finally { setBusy(false); }
  }

  async function handleTopUp(customer: Customer) {
    const amount = Number(topUpAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) { setError("To'lov summasini to'g'ri kiriting."); return; }
    if (!shift) { setError("Avval kassir smenasini oching."); return; }
    setBusy(true); setError("");
    try {
      const scope = `top-up:actor:${user?.id ?? "unknown"}:${customer.id}:${amount}:${topUpMethod}`;
      const idempotencyKey = await getIdempotencyKey(scope);
      const result = await api<{ receipt_amount: number; bonus_granted: number }>(
        `/customers/${customer.id}/top-ups`, token,
        { method: "POST", headers: { "Idempotency-Key": idempotencyKey },
          body: JSON.stringify({ paid_amount: amount, payment_method: topUpMethod }) },
        apiBase,
      );
      setError(`To'lov qabul qilindi. Chek: ${money(result.receipt_amount)} · Bonus: ${money(result.bonus_granted)}.`);
      await clearIdempotencyKey(scope);
      await loadCustomers();
    } catch (e) { setError(e instanceof Error ? e.message : "Balans to'ldirilmadi"); }
    finally { setBusy(false); }
  }

  async function handleDebitCustomer(customer: Customer) {
    const amount = Number(manualDebitAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) { setError("Yechish summasini kiriting."); return; }
    if (!shift) { setError("Avval kassir smenasini oching."); return; }
    setBusy(true); setError("");
    try {
      await api("/customers/" + customer.id + "/debit", token, { method: "POST", body: JSON.stringify({ amount, source: "paid_balance" }) }, apiBase);
      setError(money(amount) + " mijozning asosiy balansidan yechildi.");
      await loadCustomers();
    } catch (e) { setError(e instanceof Error ? e.message : "Balansdan pul yechilmadi"); }
    finally { setBusy(false); }
  }


  async function handleCreateReservation() {
    const pcNumber = Number(reservationPcNumber);
    const customerId = Number(reservationCustomerId);
    const pc = pcs.find((item) => item.pc_number === pcNumber);
    const customer = customers.find((item) => item.id === customerId);
    const startAt = new Date(reservationDate + "T" + reservationTime + ":00");
    if (!Number.isInteger(pcNumber) || !pc) { setError("PC raqamini 1–64 oralig'ida tanlang."); return; }
    if (!customer) { setError("Mavjud mijoz hisobini tanlang."); return; }
    if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) { setError("Bron vaqti kelajakda bo'lishi kerak."); return; }

    const activeSession = sessions.find((item) => item.pc_id === pc.id);
    const activeReservation = reservations.find((item) => item.pc_id === pc.id && item.status === "reserved");
    const showPcWarning = (title: string, message: string) => {
      if (pcWarningTimeout.current) clearTimeout(pcWarningTimeout.current);
      setError("");
      setPcWarning({ title, message });
      pcWarningTimeout.current = setTimeout(() => {
        setPcWarning((current) => current?.message === message ? null : current);
        pcWarningTimeout.current = null;
      }, 2000);
    };
    if (activeSession) {
      showPcWarning("PC BAND", "Bu PC BAND. Hozir bron qilib bo'lmaydi. Boshqa PC tanlang.");
      return;
    }
    if (activeReservation) {
      showPcWarning("PC BRON QILINGAN", "Bu PC BRON QILINGAN. Boshqa PC tanlang.");
      return;
    }
    if (pc.connection_status !== "online" || pc.operational_status !== "active") {
      showPcWarning("PC MAVJUD EMAS", "Bu PC hozir foydalanishga tayyor emas. Boshqa PC tanlang.");
      return;
    }

    setBusy(true); setError("");
    try {
      await api<Reservation>("/reservations", token, { method: "POST", body: JSON.stringify({ pc_id: pc.id, customer_id: customer.id, start_at: startAt.toISOString() }) }, apiBase);
      setReservationPcNumber(""); setReservationCustomerId(""); setReservationCustomerLoginSearch("");
      setReservations(await api<Reservation[]>("/reservations", token, {}, apiBase));
    } catch (e) {
      const message = e instanceof Error ? e.message : "Bron yaratilmadi";
      const normalized = message.toLowerCase();
      if (normalized.includes("faol seans") || normalized.includes("band") || normalized.includes("occupied")) {
        showPcWarning("PC BAND", "Bu PC BAND. Hozir bron qilib bo'lmaydi. Boshqa PC tanlang.");
      } else if (normalized.includes("faol bron") || normalized.includes("bron mavjud") || normalized.includes("reserved") || normalized.includes("already reserved")) {
        showPcWarning("PC BRON QILINGAN", "Bu PC BRON QILINGAN. Boshqa PC tanlang.");
      } else {
        showPcWarning("BRON AMALGA OSHMADI", message);
      }
    }
    finally { setBusy(false); }
  }

  async function handleCancelReservation(reservation: Reservation) {
    Alert.alert("Bronni bekor qilish", "PC " + reservation.pc_number + " uchun " + reservation.customer_name + " bronini bekor qilasizmi?", [
      { text: "Ortga", style: "cancel" },
      { text: "Bekor qilish", style: "destructive", onPress: () => {
        setBusy(true);
        void api<Reservation>("/reservations/" + reservation.id + "/cancel", token, { method: "POST" }, apiBase)
          .then(async () => setReservations(await api<Reservation[]>("/reservations", token, {}, apiBase)))
          .catch((e) => setError(e instanceof Error ? e.message : "Bron bekor qilinmadi"))
          .finally(() => setBusy(false));
      } },
    ]);
  }

  async function handleCreateCustomer() {
    const login = newCustomerLogin.trim();
    const customerPassword = newCustomerPassword;
    if (!login) { setError("Loginni kiriting."); return; }
    if (!customerPassword) { setError("Parolni kiriting."); return; }
    setBusy(true); setError("");
    try {
      const result = await api<{ customer: Customer; credentials: { login: string; password: string } }>("/customers", token, {
        method: "POST",
        body: JSON.stringify({ full_name: newCustomerName.trim(), phone: newCustomerPhone.trim(), login, password: customerPassword }),
      }, apiBase);
      setNewCustomerName(""); setNewCustomerPhone(""); setNewCustomerLogin(""); setNewCustomerPassword("");
      setCreatedCustomerCredentials(result.credentials);
      await loadCustomers();
    } catch (e) { setError(e instanceof Error ? e.message : "Mijoz yaratilmadi"); }
    finally { setBusy(false); }
  }

  async function handleCustomerTypeChange(customer: Customer, customerType: "ordinary" | "vip") {
    if (user?.role !== "admin" || customer.customer_type === customerType) return;
    setBusy(true); setError("");
    try {
      await api<Customer>(`/customers/${customer.id}/type`, token, {
        method: "PATCH",
        body: JSON.stringify({ customer_type: customerType }),
      }, apiBase);
      await loadCustomers();
      setError(`${customer.full_name} mijoz turi ${customerType === "vip" ? "VIP" : "Oddiy"} qilib o'zgartirildi.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Mijoz turini o'zgartirib bo'lmadi"); }
    finally { setBusy(false); }
  }

  async function handlePcCommand(pc: PC, command: "lock" | "unlock" | "restart" | "shutdown" | "wake") {
    const activeSession = sessions.find((session) => session.pc_id === pc.id);
    const destructive = command === "restart" || command === "shutdown";
    const submit = async () => {
      setBusy(true); setError("");
      try {
        if (command === "wake") {
          await api(`/venue/pcs/${pc.id}/wake`, token, { method: "POST" }, apiBase);
        } else {
          await api(`/venue/pcs/${pc.id}/commands`, token, {
            method: "POST",
            body: JSON.stringify({ command_type: command, confirm_active_session: destructive && Boolean(activeSession) }),
          }, apiBase);
        }
        await loadData(token!);
      } catch (e) { setError(e instanceof Error ? e.message : "PC buyrug'i yuborilmadi"); }
      finally { setBusy(false); }
    };
    if (destructive) {
      const message = "PC " + pc.pc_number + (command === "restart" ? " qayta ishga tushiriladi." : " o'chiriladi.") + " Davom etilsinmi?";
      if (Platform.OS === "web") {
        if (typeof window !== "undefined" && window.confirm(message)) void submit();
      } else {
        Alert.alert("Tasdiqlash", message, [
          { text: "Bekor qilish", style: "cancel" },
          { text: "Tasdiqlash", style: "destructive", onPress: () => { void submit(); } },
        ]);
      }
    } else { void submit(); }
  }

  function sessionBreakdown(session: Session) {
    const pc = pcs.find((item) => item.id === session.pc_id);
    const start = new Date(session.started_at).getTime();
    const end = clockNow;
    const elapsedMinutes = Math.max(0, Math.ceil((end - start) / 60000));
    let gameGross = 0;
    let segmentRate = -1;
    let segmentMinutes = 0;
    const flush = () => { if (segmentMinutes > 0 && segmentRate >= 0) gameGross += Math.ceil(segmentMinutes) * segmentRate / 60; };
    for (let t = start; t < end; t += 60000) {
      const hour = new Date(t).getHours();
      const period = hour >= 10 && hour < 18 ? "day" : "night";
      const rate = zoneRates.find((item) => item.zone_id === (session.billing_zone_id ?? pc?.zone_id) && item.period_code === period)?.hourly_rate ?? 0;
      if (rate !== segmentRate) { flush(); segmentMinutes = 0; segmentRate = rate; }
      segmentMinutes += 1;
    }
    flush();
    const gameAmount = session.is_complimentary ? 0 : Math.max(0, Math.round(gameGross) - Number(session.prepaid_amount ?? 0));
    const serviceAmount = (session.service_items ?? []).reduce((sum, item) => sum + Number(item.total ?? 0), 0);
    return { elapsedMinutes, gameAmount, serviceAmount, total: gameAmount + serviceAmount, prepaid: Number(session.prepaid_amount ?? 0) };
  }

  async function confirmSessionClose() {
    if (!pendingClose) return;
    await handleCloseSession(pendingClose.session, pendingClose.group);
    setPendingClose(null);
  }

  if (!token || !user) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="light-content" />
        <View style={styles.loginWrap}>
          <Text style={styles.logo}>701</Text>
          <Text style={styles.brand}>GAME CLUB</Text>
          <Text style={styles.heading}>Boshqaruv paneli</Text>
          <Text style={styles.muted}>Klub boshqaruv paneli. Haqiqiy serverga ulanmasdan ko‘rish uchun demo rejimini oching.</Text>
          <Pressable style={[styles.primaryButton, { backgroundColor: "#38321a", marginTop: 18 }]} onPress={handleDemoLogin}>
            <Text style={[styles.primaryText, { color: "#e8c82f" }]}>Demo rejimida ko‘rish</Text>
          </Pressable>
          <Pressable onPress={() => setShowServerLogin((current) => !current)} style={{ alignSelf: "center", padding: 10, marginTop: 12 }}>
            <Text style={styles.link}>{showServerLogin ? "Server orqali kirishni yopish" : "Xodimlar uchun server orqali kirish"}</Text>
          </Pressable>
          {showServerLogin && <>
            <TextInput style={styles.input} value={apiBase} onChangeText={setApiBase} placeholder="http://192.168.1.10:8000/api/v1" placeholderTextColor="#737d8c" autoCapitalize="none" />
            <Pressable onPress={saveApiBase}><Text style={styles.link}>Server manzilini saqlash</Text></Pressable>
            <TextInput style={styles.input} value={username} onChangeText={setUsername} placeholder="Login" placeholderTextColor="#737d8c" autoCapitalize="none" />
            <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Parol" placeholderTextColor="#737d8c" secureTextEntry />
            {!apiBase && <Text style={styles.error}>Server API manzilini kiriting.</Text>}
            <Pressable style={styles.primaryButton} onPress={handleLogin} disabled={busy || !apiBase || !username || !password}>
              {busy ? <ActivityIndicator color="#171717" /> : <Text style={styles.primaryText}>Kirish</Text>}
            </Pressable>
          </>}
          {!!error && <Text style={styles.error}>{error}</Text>}
        </View>
      </SafeAreaView>
    );
  }

  const active = sessions.length;
  const canManagePC = user.role === "admin" || user.role === "manager";
  const online = pcs.filter((pc) => pc.connection_status === "online").length;
  const free = pcs.filter((pc) => pc.connection_status === "online" && pc.operational_status === "active" && !sessions.some((s) => s.pc_id === pc.id) && !reservations.some((item) => item.pc_id === pc.id && item.status === "reserved")).length;

  const mapZones = [...zones].sort((a, b) => {
    const rank = (zone: Zone) => {
      const key = (zone.code + " " + zone.name).toLowerCase();
      return key.includes("main") ? 0 : key.includes("pro") ? 1 : key.includes("top") ? 2 : key.includes("elite") ? 3 : 4;
    };
    return rank(a) - rank(b);
  });
  const mapPcStatus = (pc: PC) => {
    if (sessions.some((session) => session.pc_id === pc.id)) return "busy";
    if (reservations.some((reservation) => reservation.pc_id === pc.id && reservation.status === "reserved")) return "reserved";
    if (pc.connection_status !== "online" || pc.operational_status === "locked") return "offline";
    return "free";
  };
  const toggleMapPc = (pc: PC) => {
    const available = mapPcStatus(pc) === "free" && pc.operational_status === "active";
    if (busy) return;
    setSelectedPcIds((current) => current.includes(pc.id)
      ? current.filter((id) => id !== pc.id)
      : current.length < 64 ? [...current, pc.id] : current);
  };
  const renderMapPc = (pc: PC, compact = false) => {
    const status = mapPcStatus(pc);
    const selected = selectedPcIds.includes(pc.id);
    const statusText = status === "busy" ? "Band" : status === "reserved" ? "Bron" : status === "offline" ? (pc.operational_status === "locked" ? "Blok" : "Offline") : "Bo'sh";
    return (
      <Pressable
        key={pc.id}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled: busy }}
        onPress={() => toggleMapPc(pc)}
        disabled={busy}
        style={[
          styles.mapPc,
          compact && styles.mapPcCompact,
          status === "busy" && styles.mapPcBusy,
          status === "reserved" && styles.mapPcReserved,
          status === "offline" && styles.mapPcOffline,
          status === "free" && styles.mapPcFree,
          selected && styles.mapPcSelected,
          (status !== "free" || !shift) && styles.mapPcUnavailable,
        ]}
      >
        <Text numberOfLines={1} style={styles.mapPcNumber}>PC {pc.pc_number}</Text>
        <Text numberOfLines={1} style={styles.mapPcStatus}>{selected ? "✓ Tanlandi" : statusText}</Text>
      </Pressable>
    );
  };
  const stopSelectedMapSessions = () => {
    const selectedSessions = sessions.filter((session) => selectedPcIds.includes(session.pc_id));
    if (!selectedSessions.length) { setError("Tanlangan PC’larda faol seans yo‘q."); return; }
    if (selectedSessions.length === 1) { setPendingClose({ session: selectedSessions[0], group: false }); return; }
    const groupId = selectedSessions[0].group_id;
    const sameGroup = selectedSessions.every((session) => session.group_id === groupId);
    const completeGroup = sameGroup && sessions.filter((session) => session.group_id === groupId).length === selectedSessions.length;
    if (completeGroup) { setPendingClose({ session: selectedSessions[0], group: true }); return; }
    setError("Bir nechta seansni yopish uchun bitta guruhdagi barcha faol PC’larni belgilang yoki bittasini tanlang.");
  };
  const wakeSelectedMapPcs = async () => {
    if (!canManagePC) { setError("PC’larni yoqish uchun administrator yoki menejer huquqi kerak."); return; }
    const targets = pcs.filter((pc) => selectedPcIds.includes(pc.id) && (pc.connection_status !== "online" || pc.operational_status === "locked"));
    if (!targets.length) { setError("Tanlangan PC’lar orasida yoqish yoki blokdan chiqarish kerak bo‘lgan kompyuter yo‘q."); return; }
    setBusy(true); setError("");
    try {
      for (const pc of targets) {
        if (pc.connection_status !== "online") {
          await api("/venue/pcs/" + pc.id + "/wake", token, { method: "POST" }, apiBase);
        } else {
          await api("/venue/pcs/" + pc.id + "/commands", token, { method: "POST", body: JSON.stringify({ command_type: "unlock", confirm_active_session: false }) }, apiBase);
        }
      }
      await loadData(token!);
      setError(targets.length + " ta PC uchun yoqish/ochish buyrug‘i yuborildi.");
    } catch (e) { setError(e instanceof Error ? e.message : "Tanlangan PC’larni yoqib bo‘lmadi"); }
    finally { setBusy(false); }
  };
  const shutdownSelectedMapPcs = () => {
    if (!canManagePC) { setError("PC’larni o‘chirish uchun administrator yoki menejer huquqi kerak."); return; }
    const targets = pcs.filter((pc) => selectedPcIds.includes(pc.id) && !sessions.some((session) => session.pc_id === pc.id));
    const skipped = pcs.filter((pc) => selectedPcIds.includes(pc.id) && sessions.some((session) => session.pc_id === pc.id)).length;
    if (!targets.length) { setError("Tanlangan PC’larda faol seans bor. Avval seansni yoping."); return; }
    const message = targets.length + " ta PC o‘chiriladi." + (skipped ? " Faol seansli " + skipped + " ta PC o‘tkazib yuboriladi." : "") + " Davom etilsinmi?";
    const submit = async () => {
      setBusy(true); setError("");
      try {
        for (const pc of targets) {
          await api("/venue/pcs/" + pc.id + "/commands", token, { method: "POST", body: JSON.stringify({ command_type: "shutdown", confirm_active_session: false }) }, apiBase);
        }
        await loadData(token!);
        setError(targets.length + " ta PC uchun o‘chirish buyrug‘i yuborildi." + (skipped ? " " + skipped + " ta faol seansli PC o‘tkazib yuborildi." : ""));
      } catch (e) { setError(e instanceof Error ? e.message : "Tanlangan PC’larni o‘chirib bo‘lmadi"); }
      finally { setBusy(false); }
    };
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) void submit();
    } else {
      Alert.alert("Tasdiqlash", message, [
        { text: "Bekor qilish", style: "cancel" },
        { text: "O‘chirish", style: "destructive", onPress: () => { void submit(); } },
      ]);
    }
  };
  const selectedMapPcs = pcs.filter((pc) => selectedPcIds.includes(pc.id));
  const canStartSelectedMapPcs = selectedMapPcs.length > 0 && selectedMapPcs.every((pc) => mapPcStatus(pc) === "free" && pc.operational_status === "active") && Boolean(shift) && !busy;
  const renderMapZone = (zone: Zone) => {
    const zonePcs = pcs.filter((pc) => pc.zone_id === zone.id).sort((a, b) => a.pc_number - b.pc_number);
    const busyCount = zonePcs.filter((pc) => mapPcStatus(pc) === "busy").length;
    const freeCount = zonePcs.filter((pc) => mapPcStatus(pc) === "free").length;
    const reservedCount = zonePcs.filter((pc) => mapPcStatus(pc) === "reserved").length;
    const offlineCount = zonePcs.filter((pc) => mapPcStatus(pc) === "offline").length;
    const isMain = ((zone.code + " " + zone.name).toLowerCase()).includes("main");
    return (
      <View key={zone.id} style={styles.mapZone}>
        <View style={styles.mapZoneHeader}>
          <Text style={styles.mapZoneTitle}>{zone.name}</Text>
          <Text style={styles.mapZoneMeta}>{busyCount} band · {freeCount} bo'sh · {reservedCount} bron · {offlineCount} offline</Text>
          <Text style={styles.mapZoneHz}>{zonePcs.length} PC · {zone.monitor_hz} Hz</Text>
        </View>
        {isMain ? (
          <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
            <View style={[styles.mapMainRows, { width: viewportWidth >= 1050 ? "100%" : 680 }]}>
              {[0, 1, 2, 3].map((row) => {
                const rowPcs = zonePcs.slice(row * 10, row * 10 + 10);
                return (
                  <View key={row} style={styles.mapMainRow}>
                    <View style={styles.mapPcRow}>{rowPcs.slice(0, 5).map((pc) => renderMapPc(pc))}</View>
                    <View style={styles.mapAisle}><Text style={styles.mapAisleText}>YO'LAK</Text></View>
                    <View style={styles.mapPcRow}>{rowPcs.slice(5, 10).map((pc) => renderMapPc(pc))}</View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.mapMiniGrid}>{zonePcs.map((pc) => renderMapPc(pc, true))}</View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <Modal visible={!!pcWarning} transparent animationType="fade" onRequestClose={() => setPcWarning(null)}>
        <View style={styles.modalShade}>
          <View style={styles.pcWarningCard}>
            <Text style={styles.pcWarningTitle}>{pcWarning?.title}</Text>
            <Text style={styles.pcWarningMessage}>{pcWarning?.message}</Text>
          </View>
        </View>
      </Modal>
      <View style={styles.header}>
        <View><Text style={styles.brand}>701 GAME CLUB</Text><Text style={styles.muted}>{user.full_name} · {user.role}</Text></View>
        <View style={{ alignItems: "flex-end", gap: 8 }}>
          {token === "701-DEMO" && <Pressable onPress={handleResetDemo}><Text style={[styles.logout, { color: "#e8c82f" }]}>Demo reset</Text></Pressable>}
          <Pressable onPress={logout}><Text style={styles.logout}>Chiqish</Text></Pressable>
        </View>
      </View>
      <View style={styles.tabs}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabContent}>
        {(["overview", "pcs", "reservations", "customers", "services", "tariffs", "team", "finance"] as Page[]).filter((key) => (key !== "finance" || canManagePC) && (key !== "tariffs" || user.role === "admin") && (key !== "team" || canManagePC) && (key !== "reservations" || (canManagePC && token === "701-DEMO"))).map((key) => (
          <Pressable key={key} onPress={() => setPage(key)} accessibilityRole="button" accessibilityState={{ selected: page === key }} style={[styles.tab, page === key && styles.tabActive]}>
            <Text numberOfLines={1} style={[styles.tabText, page === key && styles.tabTextActive]}>{({ overview: "Bosh sahifa", pcs: "Kompyuterlar", reservations: "Bronlar", customers: "Mijozlar", services: "Savdo", tariffs: "Tariflar", team: "Jamoa", finance: "Hisobot" })[key]}</Text>
          </Pressable>
        ))}
      </ScrollView></View>
      {token === "701-DEMO" && <View style={{ marginHorizontal: 16, marginTop: 8, padding: 9, borderRadius: 9, backgroundColor: "#211f17", borderWidth: 1, borderColor: "#514522" }}><Text style={{ color: "#e8c82f", fontSize: 12, fontWeight: "800" }}>DEMO REJIMI · TEST MA’LUMOTLARI</Text><Text style={{ color: "#d6d0b4", fontSize: 11, marginTop: 3 }}>Bu amallar faqat telefon ichidagi vaqtinchalik demo ma’lumotlarini o‘zgartiradi. Klub serveriga ulanmagan.</Text></View>}
      <ScrollView style={styles.mainContent} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor="#e8c82f" />}>
        {!!error && <Text style={styles.error}>{error}</Text>}
        {page === "overview" && <>
          <Text style={styles.heading}>Umumiy ko'rinish</Text>
          <View style={styles.metrics}>
            <Metric label="Jami PC" value={String(pcs.length)} />
            <Metric label="Band seans" value={String(active)} />
            <Metric label="Bo'sh PC" value={String(free)} />
            <Metric label="Online" value={String(online)} />
          </View>
          <View style={styles.mapPanel}>
            <View style={styles.mapPanelHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mapPanelTitle}>Kompyuter xaritasi</Text>
                <Text style={styles.mapPanelHint}>PC kartasining ustiga bosing — tanlanadi. Bir nechta PC’ni ketma-ket belgilash mumkin.</Text>
              </View>
              <Text style={styles.mapSelectedCount}>{selectedPcIds.length} ta tanlangan</Text>
            </View>
            <View style={styles.mapLegend}>
              <View style={styles.mapLegendItem}><View style={[styles.mapLegendDot, styles.mapLegendBusy]} /><Text style={styles.mapLegendText}>Band</Text></View>
              <View style={styles.mapLegendItem}><View style={[styles.mapLegendDot, styles.mapLegendReserved]} /><Text style={styles.mapLegendText}>Bron</Text></View>
              <View style={styles.mapLegendItem}><View style={[styles.mapLegendDot, styles.mapLegendFree]} /><Text style={styles.mapLegendText}>Bo'sh</Text></View>
              <View style={styles.mapLegendItem}><View style={[styles.mapLegendDot, styles.mapLegendOffline]} /><Text style={styles.mapLegendText}>Offline</Text></View>
            </View>
            <View style={[styles.mapFloor, viewportWidth >= 1050 && styles.mapFloorWide]}>
              <View style={[styles.mapMainColumn, viewportWidth >= 1050 && styles.mapMainColumnWide]}>
                {mapZones.filter((zone) => ((zone.code + " " + zone.name).toLowerCase()).includes("main")).map(renderMapZone)}
              </View>
              <View style={[styles.mapSideZones, viewportWidth >= 1050 && styles.mapSideZonesWide]}>
                {mapZones.filter((zone) => !((zone.code + " " + zone.name).toLowerCase()).includes("main")).map(renderMapZone)}
              </View>
            </View>
            <View style={styles.mapActions}>
              <Pressable style={[styles.mapActionButton, styles.mapStartButton, !canStartSelectedMapPcs && styles.mapStartDisabled]} onPress={() => { setError(""); setSessionStartModalOpen(true); }} disabled={!canStartSelectedMapPcs}>
                <Text style={styles.mapStartText}>Start</Text>
              </Pressable>
              <Pressable style={[styles.mapActionButton, styles.mapStopButton]} onPress={stopSelectedMapSessions} disabled={!selectedPcIds.length || busy}>
                <Text style={styles.mapActionText}>Stop</Text>
              </Pressable>
              <Pressable style={[styles.mapActionButton, styles.mapPowerButton]} onPress={() => void wakeSelectedMapPcs()} disabled={!selectedPcIds.length || busy || !canManagePC}>
                <Text style={styles.mapActionText}>Yoqish</Text>
              </Pressable>
              <Pressable style={[styles.mapActionButton, styles.mapShutdownButton]} onPress={shutdownSelectedMapPcs} disabled={!selectedPcIds.length || busy || !canManagePC}>
                <Text style={styles.mapActionText}>O‘chirish</Text>
              </Pressable>
              <Pressable style={styles.mapClearButton} onPress={() => setSelectedPcIds([])} disabled={!selectedPcIds.length || busy}>
                <Text style={styles.mapClearText}>Tanlovni tozalash</Text>
              </Pressable>
            </View>
            {!shift && <Text style={styles.mapFootnote}>Seans boshlash uchun avval kassir smenasini oching.</Text>}
            {selectedPcIds.length > 0 && !canStartSelectedMapPcs && <Text style={styles.mapFootnote}>Start uchun faqat bo‘sh va online PC’larni belgilang.</Text>}
          </View>
          <Text style={styles.sectionTitle}>Kassir smenasi</Text>
          {!shift ? <View style={styles.rowCard}>
            <Text style={styles.muted}>Ochiq smena yo'q. Moliyaviy amallar uchun smena oching.</Text>
            <TextInput style={styles.input} value={openingCash} onChangeText={setOpeningCash} keyboardType="numeric" placeholder="Boshlang'ich naqd pul" placeholderTextColor="#737d8c" />
            <Pressable style={styles.primaryButton} onPress={handleOpenShift} disabled={busy}><Text style={styles.primaryText}>Smenani ochish</Text></Pressable>
          </View> : <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Smena #{shift.id} · OCHIQ</Text>
            <Text style={styles.muted}>Kutilayotgan naqd: {money(shift.expected_cash ?? shift.opening_cash)} · Karta: {money(shift.expected_card ?? 0)}</Text>
            <TextInput style={styles.input} value={actualCash} onChangeText={setActualCash} keyboardType="numeric" placeholder="Hisoblangan naqd pul" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={actualCard} onChangeText={setActualCard} keyboardType="numeric" placeholder="Hisoblangan karta" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={discrepancyReason} onChangeText={setDiscrepancyReason} placeholder="Farq bo'lsa, sababi" placeholderTextColor="#737d8c" />
            <Pressable style={styles.secondaryButton} onPress={handleCloseShift} disabled={busy || actualCash.trim() === "" || actualCard.trim() === ""}><Text style={styles.buttonText}>Smenani yopish</Text></Pressable>
          </View>}
          <Text style={styles.sectionTitle}>Faol seanslar ({sessions.length})</Text>
          {sessions.map((session) => { const customer = customers.find((item) => item.id === session.customer_id); const elapsed = Math.max(0, Math.floor((clockNow - new Date(session.started_at).getTime()) / 60000)); const serviceTotal = (session.service_items ?? []).reduce((sum, item) => sum + item.total, 0); return <View key={session.id} style={styles.rowCard}><Text style={styles.cardTitle}>PC {session.pc_number} · {session.is_complimentary ? "9+1 bepul" : "Faol"}</Text><Text style={styles.muted}>Mijoz: {customer ? customer.full_name + " · ID " + customer.id : "Walk-in"} · Kelgan: {new Date(session.started_at).toLocaleTimeString()}</Text><Text style={styles.muted}>O'ynagan: {Math.floor(elapsed / 60)} soat {elapsed % 60} daqiqa · {session.payment_method === "pay_after_play" ? "Pay After Play" : "Oldindan to'lov"}</Text><View style={styles.activeBarHighlight}><Text style={styles.activeBarLabel}>BAR BUYURTMALARI</Text><Text style={styles.activeBarItems}>{(session.service_items ?? []).map((item) => item.name + " ×" + item.quantity).join(", ") || "Buyurtma yo'q"}</Text><Text style={styles.activeBarAmount}>Bar jami: {money(serviceTotal)}</Text></View><View style={styles.activeSessionTotals}><Text style={styles.activeGameAmount}>O'yin haqi: {money(sessionBreakdown(session).gameAmount)}</Text><Text style={styles.activeTotalAmount}>Joriy jami: {money(sessionBreakdown(session).total)}</Text></View></View>; })}
          {!sessions.length && <Text style={styles.muted}>Faol seans yo'q.</Text>}
        </>}
        {page === "pcs" && <>
          <Text style={styles.heading}>Kompyuterlar</Text>
          <View style={styles.rowCard}>
            <Text style={styles.muted}>Tanlangan PC: {selectedPcIds.length} ta. Aynan 10 ta tanlansa, tizim 9+1 bonus PC ni o'zi tanlaydi.</Text>
            <Pressable style={styles.primaryButton} onPress={() => { setError(""); setSessionStartModalOpen(true); }} disabled={busy || !shift || selectedPcIds.length < 1}>
              <Text style={styles.primaryText}>Seansni boshlash ({selectedPcIds.length})</Text>
            </Pressable>
          </View>
          {pcs.map((pc) => {
            const zone = pc.zone_id ? zoneById.get(pc.zone_id) : null;
            const session = sessions.find((item) => item.pc_id === pc.id);
            const reservation = reservations.find((item) => item.pc_id === pc.id && item.status === "reserved");
            return <View key={pc.id} style={styles.rowCard}>
              <View style={styles.rowBetween}><Text style={styles.cardTitle}>PC {String(pc.pc_number).padStart(2, "0")}</Text><Text style={styles.status}>{session ? "BAND" : reservation ? "BRON" : pc.connection_status !== "online" ? "OFFLINE" : pc.operational_status === "locked" ? "BLOKLANGAN" : "BO'SH"}</Text></View>
              <Text style={styles.muted}>{zone?.name ?? "Zona belgilanmagan"} · {pc.display_name}</Text>
              {reservation && !session && <Text style={styles.muted}>Bron: {reservation.customer_name} · {new Date(reservation.start_at).toLocaleString()}</Text>}
              {session ? <>
                <Text style={styles.muted}>{session.is_complimentary ? "9+1 bepul PC" : "Faol seans"} · {session.expires_at ? new Date(session.expires_at).toLocaleTimeString() : "Cheklanmagan"}</Text>
                <View style={styles.buttonRow}>
                  <Pressable style={styles.secondaryButton} onPress={() => handleExtendSession(session)} disabled={busy}><Text style={styles.buttonText}>+60 daqiqa</Text></Pressable>
                  <Pressable style={styles.secondaryButton} onPress={() => { setPendingTransfer(session); setTransferTargetPcId(null); }} disabled={busy}><Text style={styles.buttonText}>PC joyini almashtirish</Text></Pressable>
                  <Pressable style={styles.secondaryButton} onPress={() => { setServiceSessionId(String(session.id)); setPage("services"); }}><Text style={styles.buttonText}>Usluga yozish</Text></Pressable>
                  <Pressable style={styles.secondaryButton} onPress={() => setPendingClose({ session, group: false })} disabled={busy}><Text style={styles.buttonText}>Yopish</Text></Pressable>
                  {sessions.filter((item) => item.group_id === session.group_id).length > 1 && sessions.find((item) => item.group_id === session.group_id)?.id === session.id &&
                    <Pressable style={styles.secondaryButton} onPress={() => setPendingClose({ session, group: true })} disabled={busy}><Text style={styles.buttonText}>Guruhni yopish</Text></Pressable>}
                </View>
              </> : reservation ? <View style={styles.buttonRow}><Pressable style={styles.secondaryButton} onPress={() => setPage("reservations")}><Text style={styles.buttonText}>Bronni boshqarish</Text></Pressable></View> : <View style={styles.buttonRow}>
                <Pressable style={[styles.secondaryButton, selectedPcIds.includes(pc.id) && styles.selectedButton]} onPress={() => setSelectedPcIds((current) => current.includes(pc.id) ? current.filter((id) => id !== pc.id) : current.length < 64 ? [...current, pc.id] : current)} disabled={busy || !shift || pc.connection_status !== "online" || pc.operational_status !== "active"}>
                  <Text style={styles.buttonText}>{selectedPcIds.includes(pc.id) ? "Tanlovdan olish" : "Seans uchun tanlash"}</Text>
                </Pressable>
                {canManagePC && pc.connection_status !== "online" && <Pressable style={styles.secondaryButton} onPress={() => handlePcCommand(pc, "wake")} disabled={busy}><Text style={styles.buttonText}>Wake</Text></Pressable>}
                {canManagePC && pc.operational_status === "locked" && <Pressable style={styles.secondaryButton} onPress={() => handlePcCommand(pc, "unlock")} disabled={busy}><Text style={styles.buttonText}>Ochish</Text></Pressable>}
              </View>}
              {canManagePC && <View style={styles.buttonRow}>
                <Pressable style={styles.secondaryButton} onPress={() => handlePcCommand(pc, "lock")} disabled={busy}><Text style={styles.buttonText}>Bloklash</Text></Pressable>
                <Pressable style={styles.secondaryButton} onPress={() => handlePcCommand(pc, "unlock")} disabled={busy}><Text style={styles.buttonText}>Ochish</Text></Pressable>
                <Pressable style={styles.secondaryButton} onPress={() => handlePcCommand(pc, "restart")} disabled={busy}><Text style={styles.buttonText}>Restart</Text></Pressable>
                <Pressable style={styles.secondaryButton} onPress={() => handlePcCommand(pc, "shutdown")} disabled={busy}><Text style={styles.buttonText}>O'chirish</Text></Pressable>
              </View>}
            </View>;
          })}
        </>}
        {page === "reservations" && <>
          <Text style={styles.heading}>Bronlarni boshqarish</Text>
          <Text style={styles.muted}>Mavjud mijoz hisobiga PC va boshlanish vaqtini biriktiring. Bron yaratilgach, shu PC uchun yangi seans ochilmaydi.</Text>
          <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Yangi bron</Text>
            <Text style={styles.fieldLabel}>PC raqami (1–64)</Text>
            <TextInput style={styles.input} value={reservationPcNumber} onChangeText={setReservationPcNumber} keyboardType="number-pad" placeholder="Masalan: 12" placeholderTextColor="#737d8c" />
            <Text style={styles.fieldLabel}>Mijoz loginini kiriting</Text>
            <TextInput
              style={styles.input}
              value={reservationCustomerLoginSearch}
              onChangeText={(value) => { setReservationCustomerLoginSearch(value); setReservationCustomerId(""); }}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Mijoz loginini yozing..."
              placeholderTextColor="#737d8c"
            />
            {reservationCustomerId ? (() => {
              const selectedCustomer = customers.find((customer) => customer.id === Number(reservationCustomerId));
              return <View style={styles.rowCard}>
                <Text style={styles.status}>TANLANGAN MIJOZ</Text>
                <Text style={styles.cardTitle}>{selectedCustomer?.full_name || "Mijoz"}</Text>
                <Text style={styles.muted}>@{selectedCustomer?.username ?? "login mavjud emas"}</Text>
                <Pressable style={styles.secondaryButton} onPress={() => { setReservationCustomerId(""); setReservationCustomerLoginSearch(""); }}>
                  <Text style={styles.buttonText}>Boshqa login kiritish</Text>
                </Pressable>
              </View>;
            })() : reservationCustomerLoginSearch.trim().length > 0 ? (
              <View style={styles.customerPicker}>
                {reservationCustomerMatches.map((customer) => <Pressable key={customer.id} style={styles.customerChoice} onPress={() => { setReservationCustomerId(String(customer.id)); setReservationCustomerLoginSearch(customer.username ?? ""); }}>
                  <Text style={styles.buttonText}>@{customer.username}</Text>
                  <Text style={styles.muted}>{customer.full_name || "Ism kiritilmagan"}</Text>
                </Pressable>)}
                {!reservationCustomerMatches.length && <Text style={styles.muted}>Bu login bo'yicha faol mijoz topilmadi.</Text>}
              </View>
            ) : <Text style={styles.muted}>Mijoz loginini yozing. Natijalar avtomatik qidiriladi.</Text>}
            <Text style={styles.fieldLabel}>Bron sanasi</Text>
            <TextInput style={styles.input} value={reservationDate} onChangeText={setReservationDate} placeholder="YYYY-MM-DD" placeholderTextColor="#737d8c" />
            <Text style={styles.fieldLabel}>Boshlanish vaqti</Text>
            <TextInput style={styles.input} value={reservationTime} onChangeText={setReservationTime} placeholder="18:00" placeholderTextColor="#737d8c" />
            <Pressable style={styles.primaryButton} onPress={handleCreateReservation} disabled={busy || !reservationPcNumber.trim() || !reservationCustomerId}>
              <Text style={styles.primaryText}>{busy ? "Saqlanmoqda..." : "Bronni yaratish"}</Text>
            </Pressable>
          </View>
          <Text style={styles.sectionTitle}>Faol bronlar · {reservations.length}</Text>
          {reservations.map((reservation) => <View key={reservation.id} style={styles.rowCard}>
            <View style={styles.rowBetween}><Text style={styles.cardTitle}>PC {String(reservation.pc_number).padStart(2, "0")}</Text><Text style={styles.status}>BRON QILINGAN</Text></View>
            <Text style={styles.muted}>{reservation.customer_name} · @{reservation.customer_login}</Text>
            <Text style={styles.reservationTime}>{new Date(reservation.start_at).toLocaleString()}</Text>
            <Pressable style={styles.secondaryButton} onPress={() => handleCancelReservation(reservation)} disabled={busy}><Text style={styles.buttonText}>Bronni bekor qilish</Text></Pressable>
          </View>)}
          {!reservations.length && <Text style={styles.muted}>Hozircha faol bron yo'q.</Text>}
        </>}
        {page === "customers" && <>
          <Text style={styles.heading}>Mijozlar</Text>
          <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Yangi mijoz hisobini ochish</Text>
            <Text style={styles.muted}>Login va parol majburiy. Ism va telefon raqami ixtiyoriy.</Text>
            <TextInput style={styles.input} value={newCustomerLogin} onChangeText={setNewCustomerLogin} placeholder="Mijoz logini *" placeholderTextColor="#737d8c" autoCapitalize="none" autoCorrect={false} />
            <TextInput style={styles.input} value={newCustomerPassword} onChangeText={setNewCustomerPassword} placeholder="Mijoz paroli *" placeholderTextColor="#737d8c" secureTextEntry={!showNewCustomerPassword} autoCapitalize="none" />
            <Pressable onPress={() => setShowNewCustomerPassword((value) => !value)} style={{ alignSelf: "flex-end", paddingVertical: 5 }}><Text style={styles.link}>{showNewCustomerPassword ? "Parolni yashirish" : "Parolni ko'rsatish"}</Text></Pressable>
            <TextInput style={styles.input} value={newCustomerName} onChangeText={setNewCustomerName} placeholder="Ism familiya (ixtiyoriy)" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={newCustomerPhone} onChangeText={setNewCustomerPhone} placeholder="Telefon raqam (ixtiyoriy)" placeholderTextColor="#737d8c" keyboardType="phone-pad" />
            <Pressable style={styles.primaryButton} onPress={handleCreateCustomer} disabled={busy || !newCustomerLogin.trim() || !newCustomerPassword}><Text style={styles.primaryText}>{busy ? "Saqlanmoqda..." : "Hisob ochish"}</Text></Pressable>
          </View>
          <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Ism yoki telefon" placeholderTextColor="#737d8c" />
          {filteredCustomers.map((customer) => <View key={customer.id} style={styles.rowCard}>
            <Text style={styles.cardTitle}>{customer.full_name || `Mijoz #${customer.id}`}</Text><Text style={styles.muted}>{customer.phone || "Telefon kiritilmagan"}</Text>
            {user?.role === "admin" && <View style={styles.credentialBox}><Text style={styles.credentialLabel}>MIJOZ LOGINI</Text><Text selectable style={styles.credentialValue}>{customer.username ?? "—"}</Text><Text style={[styles.credentialLabel, { marginTop: 8 }]}>MIJOZ PAROLI</Text><Text selectable style={styles.credentialValue}>{customer.password ?? "Eski hisob: parol qayta belgilanadi"}</Text></View>}
            <Text style={styles.balance}>Asosiy: {money(customer.paid_balance)} · Bonus: {money(customer.bonus_balance)}</Text>
            <Text style={styles.muted}>Asosiy (haqiqiy) balansdan pul yechish</Text>
            <TextInput style={styles.input} value={manualDebitAmount} onChangeText={setManualDebitAmount} keyboardType="numeric" placeholder="Yechish summasi" placeholderTextColor="#737d8c" />
            <Pressable style={styles.secondaryButton} onPress={() => handleDebitCustomer(customer)} disabled={busy || !shift}><Text style={styles.buttonText}>Asosiy balansdan yechish</Text></Pressable>
            {user?.role === "admin" && <View style={styles.buttonRow}>
              <Pressable style={[styles.secondaryButton, customer.customer_type === "ordinary" && styles.selectedButton]} onPress={() => handleCustomerTypeChange(customer, "ordinary")} disabled={busy}><Text style={styles.buttonText}>Oddiy</Text></Pressable>
              <Pressable style={[styles.secondaryButton, customer.customer_type === "vip" && styles.selectedButton]} onPress={() => handleCustomerTypeChange(customer, "vip")} disabled={busy}><Text style={styles.buttonText}>VIP</Text></Pressable>
            </View>}
            <Text style={styles.muted}>To'ldirish summasi (UZS)</Text>
            <TextInput style={styles.input} value={topUpAmount} onChangeText={setTopUpAmount} keyboardType="numeric" />
            <View style={styles.buttonRow}>
              {topUpTiers.filter((tier) => tier.customer_type === customer.customer_type).map((tier) =>
                <Pressable key={tier.id} style={styles.secondaryButton} onPress={() => setTopUpAmount(String(tier.paid_amount))}><Text style={styles.buttonText}>{money(tier.paid_amount)}</Text></Pressable>
              )}
            </View>
            <View style={styles.buttonRow}>
              <Pressable style={[styles.secondaryButton, topUpMethod === "cash" && styles.selectedButton]} onPress={() => setTopUpMethod("cash")}><Text style={styles.buttonText}>Naqd</Text></Pressable>
              <Pressable style={[styles.secondaryButton, topUpMethod === "card" && styles.selectedButton]} onPress={() => setTopUpMethod("card")}><Text style={styles.buttonText}>Karta</Text></Pressable>
              <Pressable style={styles.primaryButton} onPress={() => handleTopUp(customer)} disabled={busy || !shift}><Text style={styles.primaryText}>Balansni to'ldirish</Text></Pressable>
            </View>
          </View>)}
        </>}
        {page === "services" && <>
          <Text style={styles.heading}>Mahsulotlar va savdo</Text>
          <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Tezkor savdo</Text>
            <Text style={styles.muted}>Miqdor</Text>
            <TextInput style={styles.input} value={serviceQuantity} onChangeText={setServiceQuantity} keyboardType="numeric" placeholder="1" placeholderTextColor="#737d8c" />
            <Text style={styles.muted}>Mijoz (ixtiyoriy)</Text>
            <View style={styles.buttonRow}>
              <Pressable style={[styles.secondaryButton, !serviceCustomerId && styles.selectedButton]} onPress={() => setServiceCustomerId("")}><Text style={styles.buttonText}>Walk-in</Text></Pressable>
              {customers.map((customer) => <Pressable key={customer.id} style={[styles.secondaryButton, serviceCustomerId === String(customer.id) && styles.selectedButton]} onPress={() => setServiceCustomerId(String(customer.id))}><Text style={styles.buttonText}>{customer.full_name}</Text></Pressable>)}
            </View>
            <Text style={styles.muted}>PC seansi (ixtiyoriy)</Text>
            <View style={styles.buttonRow}>
              <Pressable style={[styles.secondaryButton, !serviceSessionId && styles.selectedButton]} onPress={() => setServiceSessionId("")}><Text style={styles.buttonText}>Seansga bog'lamaslik</Text></Pressable>
              {sessions.filter((session) => !session.is_complimentary).map((session) => <Pressable key={session.id} style={[styles.secondaryButton, serviceSessionId === String(session.id) && styles.selectedButton]} onPress={() => { setServiceSessionId(String(session.id)); if (session.customer_id) setServiceCustomerId(String(session.customer_id)); }}><Text style={styles.buttonText}>PC {session.pc_number}</Text></Pressable>)}
            </View>
            <Text style={styles.muted}>To'lov</Text>
            <View style={styles.buttonRow}>
              {([["cash", "Naqd"], ["card", "Karta"], ["balance", "Mijoz balansi"]] as const).map(([value, label]) => <Pressable key={value} style={[styles.secondaryButton, servicePaymentMethod === value && styles.selectedButton]} onPress={() => setServicePaymentMethod(value)}><Text style={styles.buttonText}>{label}</Text></Pressable>)}
            </View>
          </View>
          {canManagePC && <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Yangi mahsulot</Text>
            <TextInput style={styles.input} value={productName} onChangeText={setProductName} placeholder="Mahsulot nomi" placeholderTextColor="#737d8c" />
            <View style={styles.buttonRow}>
              <Pressable style={[styles.secondaryButton, productCategory === "drink" && styles.selectedButton]} onPress={() => setProductCategory("drink")}><Text style={styles.buttonText}>Ichimlik</Text></Pressable>
              <Pressable style={[styles.secondaryButton, productCategory === "sweet" && styles.selectedButton]} onPress={() => setProductCategory("sweet")}><Text style={styles.buttonText}>Shirinlik</Text></Pressable>
            </View>
            <TextInput style={styles.input} value={productCost} onChangeText={setProductCost} keyboardType="numeric" placeholder="Tannarx" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={productPrice} onChangeText={setProductPrice} keyboardType="numeric" placeholder="Sotuv narxi" placeholderTextColor="#737d8c" />
            <Pressable style={styles.primaryButton} onPress={handleCreateProduct} disabled={busy}><Text style={styles.primaryText}>Mahsulot yaratish</Text></Pressable>
          </View>}
          {(inventoryAlerts.low_stock.length > 0 || inventoryAlerts.expired.length > 0 || inventoryAlerts.expiring_soon.length > 0) && <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Ombor ogohlantirishlari</Text>
            <Text style={styles.muted}>Kam qoldi: {inventoryAlerts.low_stock.length} · Muddati o'tgan: {inventoryAlerts.expired.length} · Yaqinlashmoqda: {inventoryAlerts.expiring_soon.length}</Text>
          </View>}
          {products.filter((product) => product.is_active).map((product) => <View key={product.id} style={styles.rowCard}>
            <View style={styles.rowBetween}><Text style={styles.cardTitle}>{product.name}</Text><Text style={styles.status}>{product.stock_quantity} dona</Text></View>
            <Text style={styles.muted}>{product.category === "drink" ? "Ichimlik" : "Shirinlik"} · {money(product.sale_price)}{product.low_stock ? " · Kam qoldi" : ""}</Text>
            <View style={styles.buttonRow}>
              <Pressable style={styles.primaryButton} onPress={() => handleSellProduct(product)} disabled={busy || !shift || product.stock_quantity <= 0}><Text style={styles.primaryText}>Sotish</Text></Pressable>
              {canManagePC && <>
                <Pressable style={styles.secondaryButton} onPress={() => handleReceiveStock(product)} disabled={busy}><Text style={styles.buttonText}>Omborga kirim</Text></Pressable>
                <Pressable style={styles.secondaryButton} onPress={() => handleAdjustStock(product)} disabled={busy}><Text style={styles.buttonText}>Qoldiqni tuzatish</Text></Pressable>
                <Pressable style={styles.secondaryButton} onPress={() => handleUpdateProduct(product)} disabled={busy}><Text style={styles.buttonText}>Mahsulotni yangilash</Text></Pressable>
                <Pressable style={styles.secondaryButton} onPress={() => handleArchiveProduct(product)} disabled={busy}><Text style={styles.buttonText}>Arxivlash</Text></Pressable>
              </>}
            </View>
          </View>)}
          {canManagePC && <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Ombor kirimi — tanlangan qiymatlar</Text>
            <TextInput style={styles.input} value={stockQuantity} onChangeText={setStockQuantity} keyboardType="numeric" placeholder="Miqdor" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={stockUnitCost} onChangeText={setStockUnitCost} keyboardType="numeric" placeholder="Bir dona tannarxi" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={stockAdjustmentDelta} onChangeText={setStockAdjustmentDelta} keyboardType="numeric" placeholder="Tuzatish miqdori (+/-)" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={stockAdjustmentReason} onChangeText={setStockAdjustmentReason} placeholder="Tuzatish sababi (majburiy)" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={productEditPrice} onChangeText={setProductEditPrice} keyboardType="numeric" placeholder="Yangi sotuv narxi (ixtiyoriy)" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={productEditThreshold} onChangeText={setProductEditThreshold} keyboardType="numeric" placeholder="Kam qoldiq chegarasi (ixtiyoriy)" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={productEditExpiry} onChangeText={setProductEditExpiry} placeholder="Yaroqlilik sanasi ISO (ixtiyoriy)" placeholderTextColor="#737d8c" />
            <Text style={styles.muted}>Mahsulot kartasidagi kirim va tuzatish tugmalari yuqoridagi miqdor/sabab qiymatlarini ishlatadi.</Text>
          </View>}
        </>}
        {page === "tariffs" && user.role === "admin" && <>
          <Text style={styles.heading}>Zona tariflari</Text>
          <Text style={styles.muted}>Har bir tarifni shu kartaning o'zida tahrirlang. Narxlar so'm/soat hisobida.</Text>
          {zoneRates.filter((rate) => rate.is_active).map((rate) => {
            const zone = zoneById.get(rate.zone_id);
            return <View key={rate.id} style={styles.rowCard}>
              <Text style={styles.cardTitle}>{zone?.name ?? `Zona #${rate.zone_id}`} · {rate.period_name}</Text>
              <TextInput style={styles.input} value={tariffEdits[rate.id] ?? String(rate.hourly_rate)} onChangeText={(value) => setTariffEdits((current) => ({ ...current, [rate.id]: value }))} keyboardType="numeric" />
              <Pressable style={styles.primaryButton} onPress={() => handleUpdateTariff(rate)} disabled={busy || !String(tariffEdits[rate.id] ?? rate.hourly_rate).trim()}><Text style={styles.primaryText}>Saqlash</Text></Pressable>
            </View>;
          })}
        </>}
        {page === "team" && canManagePC && <>
          <Text style={styles.heading}>Xodimlar va audit</Text>
          {user.role === "admin" && <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Yangi xodim</Text>
            <TextInput style={styles.input} value={staffUsername} onChangeText={setStaffUsername} autoCapitalize="none" placeholder="Login" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={staffFullName} onChangeText={setStaffFullName} placeholder="F.I.Sh." placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={staffPassword} onChangeText={setStaffPassword} secureTextEntry placeholder="Parol (kamida 12 belgi)" placeholderTextColor="#737d8c" />
            <View style={styles.buttonRow}>
              <Pressable style={[styles.secondaryButton, staffRole === "cashier" && styles.selectedButton]} onPress={() => setStaffRole("cashier")}><Text style={styles.buttonText}>Kassir</Text></Pressable>
              <Pressable style={[styles.secondaryButton, staffRole === "manager" && styles.selectedButton]} onPress={() => setStaffRole("manager")}><Text style={styles.buttonText}>Menejer</Text></Pressable>
              <Pressable style={[styles.secondaryButton, staffRole === "admin" && styles.selectedButton]} onPress={() => setStaffRole("admin")}><Text style={styles.buttonText}>Admin</Text></Pressable>
            </View>
            <Pressable style={styles.primaryButton} onPress={handleCreateStaff} disabled={busy}><Text style={styles.primaryText}>Xodimni yaratish</Text></Pressable>
          </View>}
          <Text style={styles.sectionTitle}>Xodimlar ({staffUsers.length})</Text>
          {staffUsers.map((staff) => <View key={staff.id} style={styles.rowCard}>
            <Text style={styles.cardTitle}>{staff.full_name}</Text>
            <Text style={styles.muted}>@{staff.username} · {staff.role} · {staff.is_active ? "Faol" : "Nofaol"}</Text>
          </View>)}
          <Text style={styles.sectionTitle}>So'nggi audit amallari</Text>
          {auditEntries.map((entry) => <View key={entry.id} style={styles.rowCard}>
            <Text style={styles.cardTitle}>{entry.action}</Text>
            <Text style={styles.muted}>{entry.entity_type} #{entry.entity_id ?? "—"} · {new Date(entry.created_at).toLocaleString()}</Text>
          </View>)}
        </>}
        {page === "finance" && <>
          <Text style={styles.heading}>Moliya hisoboti</Text>
          <View style={styles.rowCard}>
            <Text style={styles.muted}>Hisobot davri (YYYY-MM-DD, oxirgi kun ham qo'shiladi)</Text>
            <TextInput style={styles.input} value={reportStart} onChangeText={setReportStart} placeholder="Boshlanish sanasi" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={reportEnd} onChangeText={setReportEnd} placeholder="Tugash sanasi" placeholderTextColor="#737d8c" />
            <Pressable style={styles.primaryButton} onPress={() => loadReport().catch((e) => setError(e.message))} disabled={busy}><Text style={styles.primaryText}>Hisobotni yangilash</Text></Pressable>
          </View>
          {!report ? <ActivityIndicator color="#e8c82f" /> : <>
            <View style={styles.metrics}>
              <Metric label="Naqd" value={money(report.actual_receipts.cash)} />
              <Metric label="Karta" value={money(report.actual_receipts.card)} />
              <Metric label="PC seans" value={money(report.earned_revenue.pc_sessions)} />
              <Metric label="Operatsion foyda" value={money(report.estimated_operating_profit)} />
            </View>
            <View style={styles.rowCard}><Text style={styles.muted}>Mahsulot yalpi foydasi</Text><Text style={styles.cardTitle}>{money(report.earned_revenue.service_gross_profit)}</Text></View>
            <View style={styles.rowCard}><Text style={styles.muted}>Xarajatlar</Text><Text style={styles.cardTitle}>{money(report.expenses.total)}</Text></View>
            <View style={styles.rowCard}><Text style={styles.muted}>Bonus berildi / ishlatildi</Text><Text style={styles.cardTitle}>{money(report.bonus_ledger.granted)} / {money(report.bonus_ledger.used)}</Text></View>
          </>}
          <View style={styles.rowCard}>
            <Text style={styles.cardTitle}>Xarajat qo'shish</Text>
            <View style={styles.buttonRow}>
              {(["rent", "electricity", "repairs", "tax", "other"] as const).map((category) =>
                <Pressable key={category} style={[styles.secondaryButton, expenseCategory === category && styles.selectedButton]} onPress={() => setExpenseCategory(category)}><Text style={styles.buttonText}>{{ rent: "Ijara", electricity: "Elektr", repairs: "Ta'mir", tax: "Soliq", other: "Boshqa" }[category]}</Text></Pressable>
              )}
            </View>
            <TextInput style={styles.input} value={expenseDescription} onChangeText={setExpenseDescription} placeholder="Xarajat izohi" placeholderTextColor="#737d8c" />
            <TextInput style={styles.input} value={expenseAmount} onChangeText={setExpenseAmount} keyboardType="numeric" placeholder="Summa (UZS)" placeholderTextColor="#737d8c" />
            <View style={styles.buttonRow}>
              <Pressable style={[styles.secondaryButton, expensePaymentMethod === "cash" && styles.selectedButton]} onPress={() => setExpensePaymentMethod("cash")}><Text style={styles.buttonText}>Naqd</Text></Pressable>
              <Pressable style={[styles.secondaryButton, expensePaymentMethod === "card" && styles.selectedButton]} onPress={() => setExpensePaymentMethod("card")}><Text style={styles.buttonText}>Karta</Text></Pressable>
            </View>
            <Pressable style={styles.primaryButton} onPress={handleCreateExpense} disabled={busy}><Text style={styles.primaryText}>Xarajatni saqlash</Text></Pressable>
          </View>
          <Text style={styles.sectionTitle}>So'nggi xarajatlar</Text>
          {expenses.slice(0, 20).map((expense) => <View key={expense.id} style={styles.rowCard}>
            <Text style={styles.cardTitle}>{expense.description}</Text>
            <Text style={styles.muted}>{expense.category} · {expense.payment_method} · {new Date(expense.created_at).toLocaleDateString()}</Text>
            <Text style={styles.balance}>{money(expense.amount)}</Text>
          </View>)}
        </>}
      </ScrollView>
      <Modal visible={!!pendingTransfer} transparent animationType="fade" onRequestClose={() => setPendingTransfer(null)}>
        <View style={styles.modalShade}>
          <View style={styles.modalCard}>
            <Text style={styles.heading}>Seansni boshqa PC ga ko'chirish</Text>
            <Text style={styles.muted}>Joriy PC: ${pendingTransfer?.pc_number}. O'ynagan vaqt, tarif hisoblagichi, oldindan to'lov va bar buyurtmalari saqlanadi.</Text>
            <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ paddingBottom: 8 }}>
              {pcs.filter((pc) => pc.id !== pendingTransfer?.pc_id && pc.connection_status === "online" && pc.operational_status === "active" && !sessions.some((session) => session.pc_id === pc.id)).map((pc) => {
                const zone = pc.zone_id ? zoneById.get(pc.zone_id) : null;
                return <Pressable key={pc.id} style={[styles.rowCard, transferTargetPcId === pc.id && styles.selectedButton]} onPress={() => setTransferTargetPcId(pc.id)}>
                  <Text style={styles.cardTitle}>PC {String(pc.pc_number).padStart(2, "0")}</Text>
                  <Text style={styles.muted}>{zone?.name ?? "Zona belgilanmagan"} · {pc.display_name} · Bo'sh</Text>
                </Pressable>;
              })}
            </ScrollView>
            <View style={styles.buttonRow}>
              <Pressable style={styles.secondaryButton} onPress={() => setPendingTransfer(null)} disabled={busy}><Text style={styles.buttonText}>Bekor qilish</Text></Pressable>
              <Pressable style={styles.primaryButton} onPress={() => void handleTransferSession()} disabled={busy || transferTargetPcId === null}><Text style={styles.primaryText}>{busy ? "Ko'chirilmoqda..." : "Seansni ko'chirish"}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={sessionStartModalOpen} transparent animationType="fade" onRequestClose={() => setSessionStartModalOpen(false)}>
        <View style={styles.modalShade}>
          <View style={[styles.modalCard, styles.sessionStartModalCard]}>
            <Text style={styles.heading}>Seansni boshlash</Text>
            <Text style={styles.muted}>{selectedPcIds.length} ta tanlangan PC uchun seans rejimini tanlang.</Text>
            <ScrollView
              style={styles.sessionStartScroll}
              contentContainerStyle={{ paddingBottom: 10 }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              <Pressable style={[styles.rowCard, sessionStartMode === "pay_after_play" && styles.selectedButton]} onPress={() => setSessionStartMode("pay_after_play")}>
                <Text style={styles.cardTitle}>Pay After Play</Text>
                <Text style={styles.muted}>Vaqt cheklanmaydi. Seans boshlanishi bilan vaqt va summa hisoblanadi. Mijoz chiqayotganda to'laydi.</Text>
              </Pressable>
              <Pressable style={[styles.rowCard, sessionStartMode === "timed" && styles.selectedButton]} onPress={() => setSessionStartMode("timed")}>
                <Text style={styles.cardTitle}>Necha soat o'ynaydi</Text>
                <Text style={styles.muted}>O'ynash muddatini soatlarda belgilang.</Text>
              </Pressable>
              <View style={styles.rowCard}>
                <Text style={styles.cardTitle}>Yoqiladigan PC lar ({selectedPcIds.length} ta)</Text>
                {selectedPcIds
                  .map((id) => pcs.find((pc) => pc.id === id))
                  .filter((pc): pc is PC => Boolean(pc))
                  .sort((a, b) => a.pc_number - b.pc_number)
                  .map((pc) => {
                    const zone = pc.zone_id ? zoneById.get(pc.zone_id) : null;
                    return <View key={pc.id} style={[styles.rowBetween, { paddingVertical: 5 }]}>
                      <Text style={styles.buttonText}>PC {String(pc.pc_number).padStart(2, "0")}</Text>
                      <Text style={styles.muted}>{zone?.name ?? "Zona"}</Text>
                    </View>;
                  })}
                {sessionStartMode === "timed" && <Text style={styles.muted}>Tanlangan muddat: {sessionDuration || "0"} soat.</Text>}
              </View>
              {sessionStartMode === "timed" && <>
                <Text style={styles.muted}>Seans davomiyligi (soat, 0.25–12)</Text>
                <TextInput style={styles.input} value={sessionDuration} onChangeText={setSessionDuration} keyboardType="decimal-pad" placeholder="Masalan: 2" placeholderTextColor="#737d8c" />
                <Text style={styles.cardTitle}>Oldindan to'lov usuli</Text>
                <View style={styles.buttonRow}>
                  {([["cash", "Naqd"], ["card", "Karta"], ["balance", "Mijoz balansi"]] as const).map(([value, label]) => <Pressable key={value} style={[styles.secondaryButton, sessionStartPaymentMethod === value && styles.selectedButton]} onPress={() => setSessionStartPaymentMethod(value)}><Text style={styles.buttonText}>{label}</Text></Pressable>)}
                </View>
                <Text style={styles.muted}>Mijoz ID (ixtiyoriy; balansdan to'lovda majburiy)</Text>
                <TextInput style={styles.input} value={sessionCustomerId} onChangeText={setSessionCustomerId} keyboardType="numeric" placeholder="Mijoz ID" placeholderTextColor="#737d8c" />
              </>}
              {sessionStartMode === "pay_after_play" && <>
                <Text style={styles.muted}>Mijoz ismi (ixtiyoriy)</Text>
                {sessionCustomerId ? <View style={styles.rowCard}>
                  <Text style={styles.cardTitle}>{customers.find((customer) => customer.id === Number(sessionCustomerId))?.full_name ?? sessionCustomerSearch}</Text>
                  <Pressable onPress={() => { setSessionCustomerId(""); setSessionCustomerSearch(""); }}><Text style={styles.link}>Mijozni almashtirish</Text></Pressable>
                </View> : <>
                  <TextInput style={styles.input} value={sessionCustomerSearch} onChangeText={setSessionCustomerSearch} placeholder="Mijoz ismini yozing..." placeholderTextColor="#737d8c" />
                  {sessionCustomerMatches.map((customer) => <Pressable key={customer.id} style={styles.customerChoice} onPress={() => { setSessionCustomerId(String(customer.id)); setSessionCustomerSearch(customer.full_name); }}>
                    <Text style={styles.cardTitle}>{customer.full_name}</Text>
                    <Text style={styles.muted}>{customer.username ? "@" + customer.username : "Mijoz"} · ID {customer.id}</Text>
                  </Pressable>)}
                  {!!sessionCustomerSearch.trim() && sessionCustomerMatches.length === 0 && <Text style={styles.muted}>Mos mijoz topilmadi.</Text>}
                </>}
              </>}
            </ScrollView>
            <View style={styles.buttonRow}>
              <Pressable style={styles.secondaryButton} onPress={() => setSessionStartModalOpen(false)} disabled={busy}><Text style={styles.buttonText}>Bekor qilish</Text></Pressable>
              <Pressable style={styles.primaryButton} onPress={() => void handleStartGroup(sessionStartMode)} disabled={busy || selectedPcIds.length < 1}><Text style={styles.primaryText}>{busy ? "Boshlanmoqda..." : "Seansni boshlash"}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={!!createdCustomerCredentials} transparent animationType="fade" onRequestClose={() => setCreatedCustomerCredentials(null)}>
        <View style={styles.modalShade}>
          <View style={styles.modalCard}>
            <Text style={styles.heading}>Mijoz hisobi ochildi</Text>
            <Text style={styles.muted}>Login va parolni mijozga bering. Bu oynani yopgandan keyin parol qayta ko'rsatilmaydi.</Text>
            <View style={styles.credentialBox}><Text style={styles.credentialLabel}>LOGIN</Text><Text selectable style={styles.credentialValue}>{createdCustomerCredentials?.login}</Text></View>
            <View style={styles.credentialBox}><Text style={styles.credentialLabel}>PAROL</Text><Text selectable style={styles.credentialValue}>{createdCustomerCredentials?.password}</Text></View>
            <Pressable style={styles.primaryButton} onPress={() => setCreatedCustomerCredentials(null)}><Text style={styles.primaryText}>Tushunarli</Text></Pressable>
          </View>
        </View>
      </Modal>
      <Modal visible={!!pendingClose} transparent animationType="fade" onRequestClose={() => setPendingClose(null)}>
        <View style={styles.modalShade}>
          <View style={[styles.modalCard, { maxHeight: "94%" }]}>
            <Text style={styles.heading}>{pendingClose?.group ? "Guruh seansini yopish" : "Seansni yopish"}</Text>
            <Text style={styles.muted}>{pendingClose?.group ? "Barcha PC ma'lumotlarini pastga aylantirib tekshiring." : "Seans ma'lumotlarini tekshiring."}</Text>
            <ScrollView style={{ maxHeight: "62%", flexGrow: 0 }} contentContainerStyle={{ paddingBottom: 10 }} nestedScrollEnabled>
            {pendingClose && (pendingClose.group ? sessions.filter((item) => item.group_id === pendingClose.session.group_id) : [pendingClose.session]).sort((a, b) => a.pc_number - b.pc_number).map((item) => {
              const detail = sessionBreakdown(item);
              const customer = customers.find((entry) => entry.id === item.customer_id);
              const pc = pcs.find((entry) => entry.id === item.pc_id);
              const zone = pc?.zone_id ? zoneById.get(pc.zone_id) : null;
              return <View key={item.id} style={styles.closePcCard}>
                <View style={styles.closePcHeader}>
                  <View style={styles.closePcNumber}><Text style={styles.closePcNumberText}>PC {String(item.pc_number).padStart(2, "0")}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.closePcZone}>{zone?.name ?? "Zona"}</Text>
                    {item.is_complimentary && <Text style={styles.closePcFree}>9+1 BEPUL PC</Text>}
                  </View>
                </View>
                {customer && <View style={styles.closeInfoSection}>
                  <Text style={styles.closeInfoLabel}>MIJOZ</Text>
                  <Text style={styles.closeInfoValue}>{customer.full_name}</Text>
                </View>}
                <View style={styles.closeInfoSection}>
                  <Text style={styles.closeInfoLabel}>SEANS VAQTI</Text>
                  <Text style={styles.closeInfoValue}>Yoqilgan: {new Date(item.started_at).toLocaleString()}</Text>
                  <Text style={styles.closeInfoMeta}>Yopilmoqda: {new Date(clockNow).toLocaleString()}</Text>
                  <View style={styles.closeTimeHighlight}><Text style={styles.closeSectionLabel}>O'YNALGAN VAQT</Text><Text style={styles.closeTimeValue}>{Math.floor(detail.elapsedMinutes / 60)} soat {detail.elapsedMinutes % 60} daqiqa</Text></View>
                </View>
                <View style={styles.closeBarHighlight}>
                  <Text style={styles.closeSectionLabel}>BAR BUYURTMALARI</Text>
                  <Text style={styles.closeBarItems}>{(item.service_items ?? []).map((line) => line.name + " ×" + line.quantity + " — " + money(line.total)).join("; ") || "Buyurtma yo'q"}</Text>
                  <Text style={styles.closeBarTotal}>Bar jami: {money((item.service_items ?? []).reduce((sum, line) => sum + line.total, 0))}</Text>
                </View>
                <View style={styles.closePcTotal}><Text style={styles.closePcTotalLabel}>USHBU PC JAMI</Text><Text style={styles.closePcTotalValue}>{money(detail.total)}</Text></View>
              </View>;
            })}
            </ScrollView>
            <View style={styles.rowCard}>
              <Text style={styles.cardTitle}>To'lov usuli</Text>
              <View style={styles.buttonRow}>
                {([["cash", "Naqd"], ["card", "Karta"], ["balance", "Mijoz balansi"]] as const).map(([value, label]) => <Pressable key={value} style={[styles.secondaryButton, closePaymentMethod === value && styles.selectedButton]} onPress={() => setClosePaymentMethod(value)} disabled={value === "balance" && !pendingClose?.session.customer_id}><Text style={styles.buttonText}>{label}</Text></Pressable>)}
              </View>
              <View style={styles.grandTotalHighlight}><Text style={styles.grandTotalLabel}>TO'LANADIGAN JAMI SUMMA</Text><Text style={styles.grandTotalValue}>{money(pendingClose ? (pendingClose.group ? sessions.filter((item) => item.group_id === pendingClose.session.group_id) : [pendingClose.session]).reduce((sum, item) => sum + sessionBreakdown(item).total, 0) : 0)}</Text></View>
              {closePaymentMethod === "balance" && <Text style={styles.muted}>Mijoz bonusi avval, keyin asosiy balansdan yechiladi.</Text>}
            </View>
            <View style={styles.buttonRow}>
              <Pressable style={styles.secondaryButton} onPress={() => setPendingClose(null)} disabled={busy}><Text style={styles.buttonText}>Bekor qilish</Text></Pressable>
              <Pressable style={styles.primaryButton} onPress={() => void confirmSessionClose()} disabled={busy}><Text style={styles.primaryText}>{busy ? "Yopilmoqda..." : "Tasdiqlash va yopish"}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0d1117" },
  loginWrap: { flex: 1, justifyContent: "center", padding: 28 },
  logo: { color: "#101318", backgroundColor: "#e8c82f", overflow: "hidden", borderRadius: 18, width: 76, height: 76, textAlign: "center", textAlignVertical: "center", fontSize: 30, fontWeight: "900", alignSelf: "center", marginBottom: 18 },
  brand: { color: "#e8c82f", fontSize: 12, fontWeight: "900", letterSpacing: 2 },
  heading: { color: "#f3f4f6", fontSize: 25, fontWeight: "800", marginTop: 14, marginBottom: 8 },
  muted: { color: "#929ba8", fontSize: 12, marginTop: 4 },
  activeBarHighlight: { backgroundColor: "#102c31", borderColor: "#1e8790", borderWidth: 1, borderRadius: 9, padding: 10, marginTop: 9 },
  activeBarLabel: { color: "#55d6df", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  activeBarItems: { color: "#e2fbfc", fontSize: 14, fontWeight: "800", lineHeight: 20, marginTop: 5 },
  activeBarAmount: { color: "#55d6df", fontSize: 15, fontWeight: "900", marginTop: 7 },
  activeSessionTotals: { backgroundColor: "#242b36", borderRadius: 8, padding: 9, marginTop: 8, gap: 5 },
  activeGameAmount: { color: "#c6d0dc", fontSize: 13, fontWeight: "700" },
  activeTotalAmount: { color: "#ffd65a", fontSize: 17, fontWeight: "900" },
  closePcCard: { backgroundColor: "#171e28", borderColor: "#3a4656", borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 12, gap: 9 },
  closePcHeader: { flexDirection: "row", alignItems: "center", gap: 11, paddingBottom: 9, borderBottomColor: "#394555", borderBottomWidth: 1 },
  closePcNumber: { backgroundColor: "#3a3012", borderColor: "#e8c82f", borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9 },
  closePcNumberText: { color: "#ffe16a", fontSize: 20, fontWeight: "900", letterSpacing: 0.5 },
  closePcZone: { color: "#d9e1eb", fontSize: 14, fontWeight: "800" },
  closePcFree: { color: "#55d6a5", fontSize: 10, fontWeight: "900", marginTop: 3, letterSpacing: 0.8 },
  closeInfoSection: { backgroundColor: "#202832", borderRadius: 8, padding: 9, gap: 4 },
  closeInfoLabel: { color: "#a9b7c8", fontSize: 10, fontWeight: "900", letterSpacing: 1, marginBottom: 2 },
  closeInfoValue: { color: "#f3f5f8", fontSize: 13, fontWeight: "800" },
  closeInfoMeta: { color: "#aab4c2", fontSize: 12 },
  closeMoneyRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  closeTimeHighlight: { backgroundColor: "#142b40", borderColor: "#2878ad", borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 8 },
  closeSectionLabel: { color: "#76c7ff", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  closeTimeValue: { color: "#e8f5ff", fontSize: 17, fontWeight: "900", marginTop: 4 },
  closeSecondary: { color: "#aab4c2", fontSize: 12, marginTop: 8 },
  closeBarHighlight: { backgroundColor: "#102c31", borderColor: "#1e8790", borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 9 },
  closeBarItems: { color: "#e2fbfc", fontSize: 14, fontWeight: "800", lineHeight: 20, marginTop: 5 },
  closeBarTotal: { color: "#55d6df", fontSize: 15, fontWeight: "900", marginTop: 7 },
  closePcTotal: { backgroundColor: "#302815", borderColor: "#a17a1d", borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 9 },
  closePcTotalLabel: { color: "#e8c65a", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  closePcTotalValue: { color: "#ffe08a", fontSize: 19, fontWeight: "900", marginTop: 4 },
  grandTotalHighlight: { backgroundColor: "#332914", borderColor: "#d5a52d", borderWidth: 1, borderRadius: 10, padding: 13, marginTop: 12 },
  grandTotalLabel: { color: "#f2cf69", fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  grandTotalValue: { color: "#fff0bd", fontSize: 25, fontWeight: "900", marginTop: 5 },
  credentialBox: { backgroundColor: "#202832", borderColor: "#d5a52d", borderWidth: 1, borderRadius: 10, padding: 13, marginTop: 10 },
  credentialLabel: { color: "#e8c82f", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  credentialValue: { color: "#ffffff", fontSize: 20, fontWeight: "900", marginTop: 5 },
  input: { backgroundColor: "#1c222b", borderColor: "#343c48", borderWidth: 1, color: "#f4f4f1", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, marginTop: 12, fontSize: 14 },
  primaryButton: { backgroundColor: "#e8c82f", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 18 },
  primaryText: { color: "#151515", fontWeight: "900", fontSize: 14 },
  error: { color: "#ff969c", marginTop: 12, fontSize: 12 },
  header: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomColor: "#2a3039", borderBottomWidth: 1 },
  logout: { color: "#e8c82f", fontSize: 12, fontWeight: "800" },
  link: { color: "#e8c82f", fontSize: 11, fontWeight: "700", marginTop: 10 },
  tabs: { height: 54, flexGrow: 0, flexShrink: 0, borderBottomColor: "#252c36", borderBottomWidth: 1, backgroundColor: "#101318", justifyContent: "center" },
  mainContent: { flex: 1, minHeight: 0 },
  tabContent: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  tab: { paddingVertical: 10, paddingHorizontal: 13, borderRadius: 9, alignItems: "center", justifyContent: "center", minHeight: 38 },
  tabActive: { backgroundColor: "#2c281b", borderWidth: 1, borderColor: "#6d5a20" },
  tabText: { color: "#929ba8", fontSize: 11, fontWeight: "700" },
  tabTextActive: { color: "#e8c82f" },
  content: { padding: 16, paddingBottom: 40 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 14 },
  metric: { backgroundColor: "#1b2028", borderColor: "#343c48", borderWidth: 1, borderRadius: 12, padding: 14, width: "48%", minHeight: 86 },
  metricValue: { color: "#f4f4f1", fontSize: 19, fontWeight: "800" },
  metricLabel: { color: "#929ba8", fontSize: 10, marginTop: 8 },
  sectionTitle: { color: "#d9bd45", fontSize: 12, fontWeight: "800", marginTop: 22, marginBottom: 8 },
  fieldLabel: { color: "#c5ccd5", fontSize: 11, fontWeight: "700", marginTop: 12 },
  customerPicker: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 6 },
  customerChoice: { backgroundColor: "#202731", borderWidth: 1, borderColor: "#35404d", borderRadius: 9, padding: 10, minWidth: "46%" },
  reservationTime: { color: "#f0d46b", fontSize: 15, fontWeight: "800", marginTop: 8 },
  rowCard: { backgroundColor: "#171d26", borderColor: "#2a3441", borderWidth: 1, borderRadius: 13, padding: 14, marginTop: 9 },
  cardTitle: { color: "#f2f3f5", fontSize: 13, fontWeight: "800" },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  status: { color: "#e8c82f", fontSize: 9, fontWeight: "900" },
  balance: { color: "#e8c82f", fontSize: 11, marginTop: 7, fontWeight: "700" },
  buttonRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 8 },
  secondaryButton: { backgroundColor: "#303844", borderColor: "#46515f", borderWidth: 1, paddingVertical: 9, paddingHorizontal: 11, borderRadius: 8, marginTop: 8 },
  buttonText: { color: "#f2f3f5", fontSize: 10, fontWeight: "800" },
  selectedButton: { borderColor: "#e8c82f", backgroundColor: "#38321a" },
  modalShade: { flex: 1, backgroundColor: "rgba(0,0,0,0.78)", justifyContent: "center", padding: 14 },
  modalCard: { backgroundColor: "#171c23", borderColor: "#525d6a", borderWidth: 1, borderRadius: 14, padding: 16, maxHeight: "88%" },
  pcWarningCard: { alignSelf: "center", width: "100%", maxWidth: 360, backgroundColor: "#211b16", borderColor: "#e8c82f", borderWidth: 1.5, borderRadius: 16, paddingVertical: 24, paddingHorizontal: 20, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 18, elevation: 12 },
  pcWarningTitle: { color: "#ffe16a", fontSize: 19, fontWeight: "900", textAlign: "center", letterSpacing: 0.6 },
  pcWarningMessage: { color: "#f3f4f6", fontSize: 14, fontWeight: "700", textAlign: "center", lineHeight: 21, marginTop: 10 },
  sessionStartModalCard: { maxHeight: "88%" },
  sessionStartScroll: { maxHeight: "62%", flexGrow: 0, flexShrink: 1 },
  mapPanel: { backgroundColor: "#15191f", borderColor: "#343c48", borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 18 },
  mapPanelHeader: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 12 },
  mapPanelTitle: { color: "#f3f4f6", fontSize: 17, fontWeight: "900" },
  mapPanelHint: { color: "#929ba8", fontSize: 10, lineHeight: 15, marginTop: 4 },
  mapSelectedCount: { color: "#f5c400", fontSize: 11, fontWeight: "900", textAlign: "right" },
  mapLegend: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, marginBottom: 12 },
  mapLegendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  mapLegendDot: { width: 9, height: 9, borderRadius: 3 },
  mapLegendBusy: { backgroundColor: "#ffd34e" },
  mapLegendReserved: { backgroundColor: "#318ed9" },
  mapLegendFree: { backgroundColor: "#858e99" },
  mapLegendOffline: { backgroundColor: "#e2535e" },
  mapLegendText: { color: "#aab3bf", fontSize: 10 },
  mapFloor: { flexDirection: "column", gap: 14 },
  mapFloorWide: { flexDirection: "row", alignItems: "flex-start" },
  mapMainColumn: { width: "100%" },
  mapMainColumnWide: { flex: 1.75, minWidth: 0 },
  mapSideZones: { width: "100%", gap: 14 },
  mapSideZonesWide: { width: 330, flexShrink: 0 },
  mapZone: { backgroundColor: "#11151a", borderColor: "#454e5a", borderWidth: 1, borderRadius: 13, padding: 12, minWidth: 0 },
  mapZoneHeader: { marginBottom: 11 },
  mapZoneTitle: { color: "#f2f3f5", fontSize: 14, fontWeight: "900" },
  mapZoneMeta: { color: "#a3adba", fontSize: 9, marginTop: 3 },
  mapZoneHz: { color: "#7f8997", fontSize: 9, marginTop: 2 },
  mapMainRows: { gap: 8, paddingBottom: 2 },
  mapMainRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 1 },
  mapPcRow: { flex: 1, flexDirection: "row", gap: 7 },
  mapAisle: { width: 32, height: 68, borderLeftWidth: 1, borderRightWidth: 1, borderStyle: "dashed", borderColor: "#454d58", alignItems: "center", justifyContent: "center" },
  mapAisleText: { color: "#77818e", fontSize: 8, fontWeight: "800", letterSpacing: 1, transform: [{ rotate: "-90deg" }] },
  mapMiniGrid: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  mapPc: { flex: 1, minWidth: 0, minHeight: 68, paddingVertical: 9, paddingHorizontal: 3, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  mapPcCompact: { flexBasis: "18%", flexGrow: 0, minHeight: 64, paddingVertical: 8, paddingHorizontal: 2 },
  mapPcBusy: { backgroundColor: "#a97808", borderColor: "#ffd34e" },
  mapPcReserved: { backgroundColor: "#12365a", borderColor: "#2878bc" },
  mapPcFree: { backgroundColor: "#353b44", borderColor: "#59616c" },
  mapPcOffline: { backgroundColor: "#4b2025", borderColor: "#b44a55" },
  mapPcSelected: { borderColor: "#f5c400", borderWidth: 2, shadowColor: "#f5c400", shadowOpacity: 0.45, shadowRadius: 7, elevation: 5 },
  mapPcUnavailable: { opacity: 0.88 },
  mapPcNumber: { color: "#fff", fontSize: 10, fontWeight: "900", textAlign: "center" },
  mapPcStatus: { color: "#d0d5dc", fontSize: 8, marginTop: 4, textAlign: "center", fontWeight: "700" },
  mapActions: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 12 },
  mapActionButton: { paddingVertical: 10, paddingHorizontal: 13, borderRadius: 8, borderWidth: 1 },
  mapActionText: { color: "#f2f3f5", fontSize: 11, fontWeight: "900" },
  mapStopButton: { backgroundColor: "#2d1b1e", borderColor: "#66383d" },
  mapPowerButton: { backgroundColor: "#202b24", borderColor: "#3d7455" },
  mapShutdownButton: { backgroundColor: "#2d1b1e", borderColor: "#66383d" },
  mapClearButton: { backgroundColor: "#20242b", borderColor: "#3b4551", borderWidth: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8 },
  mapClearText: { color: "#d2d8e0", fontSize: 11, fontWeight: "800" },
  mapStartButton: { backgroundColor: "#f5c400", borderColor: "#f5c400", borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  mapStartDisabled: { opacity: 0.4 },
  mapStartText: { color: "#141414", fontSize: 11, fontWeight: "900" },
  mapFootnote: { color: "#e5c95a", fontSize: 10, marginTop: 8 },
});
