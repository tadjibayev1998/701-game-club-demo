import React from "react";
import { ADMIN_DEMO_HTML } from "./adminDemoHtml";

export default function App() {
  return React.createElement("iframe", {
    title: "701 Game Club Admin Mobile Demo",
    srcDoc: ADMIN_DEMO_HTML,
    style: { width: "100%", height: "100vh", border: 0, display: "block", background: "#0d0f12" },
    allow: "clipboard-read; clipboard-write",
  } as any);
}
