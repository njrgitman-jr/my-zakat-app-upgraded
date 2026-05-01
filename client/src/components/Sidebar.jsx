// client/src/components/Sidebar.jsx

import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import ListItemIcon from "@mui/material/ListItemIcon";
import IconButton from "@mui/material/IconButton";
import Divider from "@mui/material/Divider";
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import Typography from "@mui/material/Typography";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import DashboardIcon from "@mui/icons-material/Dashboard";
import InventoryIcon from "@mui/icons-material/Inventory";
import RequestQuoteIcon from "@mui/icons-material/RequestQuote";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import PeopleIcon from "@mui/icons-material/People";
import PaymentsIcon from "@mui/icons-material/Payments";
import AssessmentIcon from "@mui/icons-material/Assessment";
import SettingsIcon from "@mui/icons-material/Settings";
import LanguageIcon from "@mui/icons-material/Language";
import MenuIcon from "@mui/icons-material/Menu";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";

const drawerWidth = 260;

export default function Sidebar({ open, onClose }) {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const navigate = useNavigate();

  //Add state for submenu
  const [paymentsOpen, setPaymentsOpen] = useState(false);

  // Get username and email dynamically from localStorage
  const userName = localStorage.getItem("userName") || "User";
  const userEmail = localStorage.getItem("userEmail") || "user@example.com";

  const menuItems = [
     { text: "Dashboard", icon: <DashboardIcon />, path: "/dashboard" },
    { text: "Products", icon: <InventoryIcon />, path: "/products" },
    { text: "Quotes", icon: <RequestQuoteIcon />, path: "/quotes" },
    { text: "Invoices", icon: <ReceiptLongIcon />, path: "/invoices" },
    { text: "Clients", icon: <PeopleIcon />, path: "/customers" },

    // ⭐ Payments WITH SUBMENU
    {
      text: "Payments",
      icon: <PaymentsIcon />,
      children: [
        { text: "Payment List", path: "/payments" },
        { text: "Create Payment", path: "/payments/create" },

        // ⭐ ADD THIS LINE
        { text: "Customer Statement", path: "/customer-statement/1" },
      ],
    },

    { text: "Reports & Analytics", icon: <AssessmentIcon />, path: "/reports" },
    { text: "Settings", icon: <SettingsIcon />, path: "/settings" },
  ];

  // Profile menu state
  const [anchorEl, setAnchorEl] = useState(null);
  const openProfileMenu = Boolean(anchorEl);

  const handleProfileClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileClose = () => {
    setAnchorEl(null);
  };

  // Logout function (same as Header)
  const handleLogout = () => {
    // Step 1: clear token and user info
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("userRole");

    // Step 2: mark logged out
    localStorage.setItem("loggedIn", "false");

    // Step 3: redirect to login page
    navigate("/login");
  };

  return (
        <Drawer
      variant="persistent"
      anchor={isRTL ? "right" : "left"}
      open={open}
      onMouseLeave={onClose}
      sx={{
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      {/* 🔥 TOP HEADER BLOCK */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          p: 1.2,
          flexDirection: isRTL ? "row-reverse" : "row",
        }}
      >
        {/* ☰ CLOSE SIDEBAR */}
        <IconButton size="small" onClick={onClose}>
          <MenuIcon fontSize="small" />
        </IconButton>

        {/* PROFILE ICON */}
        <Avatar sx={{ width: 34, height: 34, bgcolor: "#1976d2", fontSize: 14 }}>
          N
        </Avatar>

        {/* TITLE BLOCK */}
        <Box sx={{ textAlign: isRTL ? "right" : "left" }}>
          <Typography sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.1 }}>
            e-Invoice
          </Typography>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              mt: 0.2,
              flexDirection: isRTL ? "row-reverse" : "row",
            }}
          >
            <ReceiptLongIcon
              sx={{
                fontSize: 14,
                mr: isRTL ? 0 : 0.5,
                ml: isRTL ? 0.5 : 0,
              }}
            />

            <Typography
              sx={{ fontSize: 11, color: "text.secondary", fontWeight: 500 }}
            >
              Invoice Management
            </Typography>
          </Box>
        </Box>
      </Box>

      <Divider />

      {/* MAIN MENU */}
      <List sx={{ flexGrow: 1, py: 0 }}>
        {menuItems.map((item) => {
          // ⭐ Payments with submenu
          if (item.children) {
            return (
              <React.Fragment key={item.text}>
                <ListItemButton
                  onClick={() => setPaymentsOpen(!paymentsOpen)}
                  sx={{
                    py: 0.7,
                    textAlign: isRTL ? "right" : "left",
                    flexDirection: isRTL ? "row-reverse" : "row",
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{ fontSize: 13, fontWeight: 500 }}
                  />
                </ListItemButton>

                {/* SUBMENU */}
                {paymentsOpen &&
                  item.children.map((sub) => (
                    <ListItemButton
                      key={sub.text}
                      component={Link}
                      to={sub.path}
                      onClick={onClose}
                      sx={{
                        pl: 6,
                        py: 0.6,
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      <ListItemText
                        primary={sub.text}
                        primaryTypographyProps={{
                          fontSize: 12.5,
                          fontWeight: 500,
                        }}
                      />
                    </ListItemButton>
                  ))}
              </React.Fragment>
            );
          }

          // ⭐ Normal items
          return (
            <ListItemButton
              key={item.text}
              component={Link}
              to={item.path}
              onClick={onClose}
              sx={{
                py: 0.7,
                textAlign: isRTL ? "right" : "left",
                flexDirection: isRTL ? "row-reverse" : "row",
              }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.text}
                primaryTypographyProps={{ fontSize: 13, fontWeight: 500 }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider />

      {/* LANGUAGE */}
      <List sx={{ py: 0 }}>
        <ListItemButton
          onClick={() =>
            i18n.changeLanguage(i18n.language === "en" ? "ar" : "en")
          }
          sx={{ py: 0.7, flexDirection: isRTL ? "row-reverse" : "row" }}
        >
          <ListItemIcon sx={{ minWidth: 36 }}>
            <LanguageIcon />
          </ListItemIcon>
          <ListItemText
            primary="EN"
            primaryTypographyProps={{ fontSize: 13, fontWeight: 500 }}
          />
        </ListItemButton>
      </List>

      <Divider />

      {/* PROFILE SECTION (BOTTOM) */}
      <Box
        sx={{
          p: 1.5,
          display: "flex",
          alignItems: "center",
          gap: 1.2,
          flexDirection: isRTL ? "row-reverse" : "row",
          cursor: "pointer",
        }}
        onClick={handleProfileClick}
      >
        <Avatar sx={{ bgcolor: "#1976d2", width: 34, height: 34 }}>
          {userName.charAt(0).toUpperCase()}
        </Avatar>

        <Box sx={{ textAlign: isRTL ? "right" : "left" }}>
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
            {userName}
          </Typography>
          <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
            {localStorage.getItem("userEmail")}
          </Typography>
        </Box>
      </Box>

      {/* PROFILE MENU */}
      <Menu
        anchorEl={anchorEl}
        open={openProfileMenu}
        onClose={handleProfileClose}
        anchorOrigin={{ vertical: "top", horizontal: isRTL ? "right" : "left" }}
        transformOrigin={{
          vertical: "bottom",
          horizontal: isRTL ? "right" : "left",
        }}
      >
        {/* Name + Email */}
        <MenuItem disabled>
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {userName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {userEmail}
            </Typography>
          </Box>
        </MenuItem>

        <Divider />

        {/* Settings */}
        <MenuItem
          onClick={() => {
            handleProfileClose();
            onClose();
            navigate("/settings");
          }}
        >
          <ListItemIcon>
            <SettingsIcon fontSize="small" />
          </ListItemIcon>
          Settings
        </MenuItem>

        <Divider />

        {/* Logout */}
        <MenuItem
          onClick={() => {
            handleProfileClose();
            handleLogout();
          }}
        >
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>
    </Drawer>

  );
}
