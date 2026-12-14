import React, { useState } from "react";
import { ActivityIndicator, SafeAreaView, StatusBar, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { ADMIN_DEMO_HTML } from "./adminDemoHtml";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0d0f12" />
      <WebView
        source={{ html: ADMIN_DEMO_HTML, baseUrl: "https://tadjibayev1998.github.io/701-game-club-demo/" }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        setSupportMultipleWindows={false}
        mixedContentMode="never"
        onLoadStart={() => { setLoading(true); setFailed(false); }}
        onLoadEnd={() => setLoading(false)}
        onError={() => { setLoading(false); setFailed(true); }}
        onHttpError={() => { setLoading(false); setFailed(true); }}
        style={styles.webview}
      />
      {loading && <View pointerEvents="none" style={styles.loading}><ActivityIndicator size="large" color="#f5c400" /><Text style={styles.loadingText}>701 Game Club yuklanmoqda…</Text></View>}
      {failed && <View pointerEvents="none" style={styles.error}><Text style={styles.errorText}>Sahifani yuklashda xatolik yuz berdi. Ilovani qayta oching.</Text></View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0d0f12" },
  webview: { flex: 1, backgroundColor: "#0d0f12" },
  loading: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: "#0d0f12" },
  loadingText: { color: "#f2f3f5", fontSize: 14 },
  error: { position: "absolute", left: 16, right: 16, bottom: 28, padding: 14, borderRadius: 10, backgroundColor: "#351c20" },
  errorText: { color: "#ffb7b7", textAlign: "center" },
});
