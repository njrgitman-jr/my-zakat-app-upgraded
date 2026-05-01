//client/src/main.jsx


import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./i18n";

import { CssBaseline, ThemeProvider } from "@mui/material";
import { CacheProvider } from "@emotion/react";
import { getTheme } from "./theme";
import { rtlCache, ltrCache } from "./rtlCache";
import { useTranslation } from "react-i18next";

function Root() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  return (
    <CacheProvider value={isRTL ? rtlCache : ltrCache}>
      <ThemeProvider theme={getTheme(isRTL ? "rtl" : "ltr")}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </CacheProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
