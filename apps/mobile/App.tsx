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
type Customer = { id: number; full_name: string; phone: string; customer_type: string; paid_balance: number; bonus_balance: number; is_active: boolean };
type Shift = { id: number; status: string; opening_cash: number; expected_cash: number | nul
…[1 chars truncated — re-run with head/grep/tail for full output]…
]} onPress={() => setExpenseCategory(category)}><Text style={styles.buttonText}>{{ rent: "Ijara", electricity: "Elektr", repairs: "Ta'mir", tax: "Soliq", other: "Boshqa" }[category]}</Text></Pressable>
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
          <View style={styles.modalCard}>
            <Text style={styles.heading}>Seansni boshlash</Text>
            <Text style={styles.muted}>{selectedPcIds.length} ta tanlangan PC uchun seans rejimini tanlang.</Text>
            <Pressable style={[styles.rowCard, sessionStartMode === "pay_after_play" && styles.selectedButton]} onPress={() => setSessionStartMode("pay_after_play")}>
              <Text style={styles.cardTitle}>Pay After Play</Text>
              <Text style={styles.muted}>Vaqt cheklanmaydi. Seans boshlanishi bilan vaqt va summa hisoblanadi. Mijoz chiqayotganda to'laydi.</Text>
            </Pressable>
            <Pressable style={[styles.rowCard, sessionStartMode === "timed" && styles.selectedButton]} onPress={() => setSessionStartMode("timed")}>
              <Text style={styles.cardTitle}>Necha soat o'ynaydi</Text>
              <Text style={styles.muted}>O'ynash muddatini soatlarda belgilang.</Text>
            </Pressable>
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
              <Text style={styles.muted}>Mijoz ID (ixtiyoriy)</Text>
              <TextInput style={styles.input} value={sessionCustomerId} onChangeText={setSessionCustomerId} keyboardType="numeric" placeholder="Mijoz ID" placeholderTextColor="#737d8c" />
            </>}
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
            {pendingClose && (pendingClose.group ? sessions.filter((item) => item.group_id === pendingClose.session.group_id) : [pendingClose.session]).map((item) => {
              const detail = sessionBreakdown(item);
              const customer = customers.find((entry) => entry.id === item.customer_id);
              return <View key={item.id} style={{ marginTop: 10 }}>
                <Text style={styles.cardTitle}>PC {item.pc_number} {item.is_complimentary ? "· 9+1 bepul" : ""}</Text>
                <Text style={styles.muted}>Mijoz: {customer?.full_name ?? "Walk-in"} · ID: {item.customer_id ?? "—"}</Text>
                <Text style={styles.muted}>Yoqilgan: {new Date(item.started_at).toLocaleString()} · Yopilmoqda: {new Date(clockNow).toLocaleString()}</Text>
                <View style={styles.closeTimeHighlight}><Text style={styles.closeSectionLabel}>O'YNALGAN VAQT</Text><Text style={styles.closeTimeValue}>{Math.floor(detail.elapsedMinutes / 60)} soat {detail.elapsedMinutes % 60} daqiqa</Text></View>
                <Text style={styles.closeSecondary}>Oldindan to'langan: {money(detail.prepaid)} · Qo'shimcha o'yin haqi: {money(detail.gameAmount)}</Text>
                <View style={styles.closeBarHighlight}><Text style={styles.closeSectionLabel}>BAR BUYURTMALARI</Text><Text style={styles.closeBarItems}>{(item.service_items ?? []).map((line) => line.name + " ×" + line.quantity + " — " + money(line.total)).join("; ") || "Buyurtma yo'q"}</Text><Text style={styles.closeBarTotal}>Bar jami: {money((item.service_items ?? []).reduce((sum, line) => sum + line.total, 0))}</Text></View>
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
  safe: { flex: 1, backgroundColor: "#101318" },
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
  tabs: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 8, paddingVertical: 7, gap: 6, borderBottomColor: "#2a3039", borderBottomWidth: 1, backgroundColor: "#101318" },
  tab: { flexGrow: 1, flexBasis: "22%", minWidth: 0, paddingVertical: 12, paddingHorizontal: 7, borderRadius: 8, alignItems: "center", justifyContent: "center", minHeight: 42 },
  tabActive: { backgroundColor: "#38321a" },
  tabText: { color: "#929ba8", fontSize: 11, fontWeight: "700" },
  tabTextActive: { color: "#e8c82f" },
  content: { padding: 16, paddingBottom: 40 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 14 },
  metric: { backgroundColor: "#1b2028", borderColor: "#343c48", borderWidth: 1, borderRadius: 12, padding: 14, width: "48%", minHeight: 86 },
  metricValue: { color: "#f4f4f1", fontSize: 19, fontWeight: "800" },
  metricLabel: { color: "#929ba8", fontSize: 10, marginTop: 8 },
  sectionTitle: { color: "#e8c82f", fontSize: 12, fontWeight: "900", marginTop: 22, marginBottom: 8 },
  rowCard: { backgroundColor: "#1b2028", borderColor: "#343c48", borderWidth: 1, borderRadius: 11, padding: 13, marginTop: 8 },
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
});
