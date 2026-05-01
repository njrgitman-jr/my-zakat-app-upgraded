// client/src/components/Layout.jsx
import React, { useState, useEffect } from "react";
import Header from "./Header";
import Sidebar from "./Sidebar";
import Box from "@mui/material/Box";
import Toolbar from "@mui/material/Toolbar";
import { useTranslation } from "react-i18next";

export default function Layout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sidebarKey, setSidebarKey] = useState(0);
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  useEffect(() => {
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    setSidebarKey((prev) => prev + 1);
    setIsSidebarOpen(false);
  }, [isRTL]);

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  return (
    <Box sx={{ display: "flex", flexDirection: isRTL ? "row-reverse" : "row" }}>
      <Sidebar
        key={sidebarKey}
        open={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <Box sx={{ flexGrow: 1 }}>
        <Header onToggleSidebar={toggleSidebar} />

        {/* 🔽 Reduced spacer height */}
        <Toolbar variant="dense" />

        {/* Page content */}
        <Box sx={{ px: 3, pb: 3 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
