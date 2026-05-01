// client/src/components/Header.jsx

import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import MenuIcon from "@mui/icons-material/Menu";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Collapse from "@mui/material/Collapse";
import CloseIcon from "@mui/icons-material/Close";
import React from "react";
import { Tooltip } from "@mui/material";

export default function Header({ onToggleSidebar }) {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [showSettingsAlert, setShowSettingsAlert] = React.useState(false);
  const [currentDateTime, setCurrentDateTime] = React.useState(new Date());
  const openMenu = Boolean(anchorEl);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const userName = localStorage.getItem("userName");
  const userRole = localStorage.getItem("userRole"); // ADMIN / USER

  // Update date and time every second
  React.useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (localStorage.getItem("showSettingsAlert") === "true") {
      setShowSettingsAlert(true);
    }
  }, []);

  const toggleLanguage = () => {
    onToggleSidebar(false);
    i18n.changeLanguage(i18n.language === "en" ? "ar" : "en");
  };

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = currentDateTime.getHours();
    const isArabic = i18n.language === "ar";
    
    if (isArabic) {
      if (hour >= 5 && hour < 12) return "صباح الخير";
      if (hour >= 12 && hour < 17) return "مساء الخير";
      if (hour >= 17 && hour < 22) return "مساء الخير";
      return "ليلة سعيدة";
    }
    
    if (hour >= 5 && hour < 12) return "Good Morning";
    if (hour >= 12 && hour < 17) return "Good Afternoon";
    if (hour >= 17 && hour < 22) return "Good Evening";
    return "Good Night";
  };

  // Get greeting emoji based on time of day
  const getGreetingEmoji = () => {
    const hour = currentDateTime.getHours();
    
    if (hour >= 5 && hour < 12) return "🌅";
    if (hour >= 12 && hour < 17) return "☀️";
    if (hour >= 17 && hour < 22) return "🌙";
    return "🌟";
  };

  // Format date and time based on current language
  const formatDateTime = () => {
    const isArabic = i18n.language === "ar";
    
    const options = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    };

    if (isArabic) {
      return currentDateTime.toLocaleString('ar-SA', options);
    }
    return currentDateTime.toLocaleString('en-US', options);
  };

  const greeting = getGreeting();
  const greetingEmoji = getGreetingEmoji();

  return (
    <>
      <AppBar position="fixed">
        <Toolbar variant="dense" sx={{ minHeight: { xs: 56, sm: 64 } }}>
          <IconButton
            edge="start"
            color="inherit"
            onClick={onToggleSidebar}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>

          <Typography
            variant="h6"
            sx={{ 
              flexGrow: 1, 
              cursor: "pointer",
              fontWeight: 600,
              letterSpacing: "0.5px"
            }}
            onClick={() => {
              onToggleSidebar(false);
            }}
          >
            {t("header.title")}
          </Typography>

          {/* Date and Time Display */}
          <Box
            sx={{
              display: { xs: "none", sm: "flex" },
              flexDirection: "column",
              alignItems: "flex-end",
              mr: 3,
              borderRight: "1px solid rgba(255,255,255,0.2)",
              borderLeft: "1px solid rgba(255,255,255,0.2)",
              px: 2,
              py: 0.5
            }}
          >
            <Typography 
              variant="caption" 
              sx={{ 
                opacity: 0.9,
                fontSize: "0.7rem",
                letterSpacing: "0.3px"
              }}
            >
              {formatDateTime().split(',')[0]}
            </Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                fontWeight: 500,
                fontFamily: "monospace",
                fontSize: "0.8rem"
              }}
            >
              {formatDateTime().split(',')[1] || formatDateTime().split(' ').slice(-2).join(' ')}
            </Typography>
          </Box>

          <Button
            color="inherit"
            onClick={toggleLanguage}
            sx={{ 
              mr: 2,
              fontWeight: 500,
              minWidth: "60px"
            }}
          >
            {i18n.language === "en" ? "عربي" : "Eng"}
          </Button>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <Tooltip title={`${greeting}, ${userName || 'User'}! ${greetingEmoji}`}>
              <Avatar
                onClick={handleMenuOpen}
                sx={{
                  bgcolor: "secondary.main",
                  width: 32,
                  height: 32,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                {userName ? userName.charAt(0).toUpperCase() : "U"}
              </Avatar>
            </Tooltip>

            <Box sx={{ display: { xs: "none", sm: "block" } }}>
              <Typography 
                variant="body2"
                sx={{ 
                  display: "flex",
                  alignItems: "center",
                  gap: 0.5
                }}
              >
                {/* <span>{greetingEmoji}</span> */}
                <span>
                  {greeting}, <strong>{userName}</strong>
                </span>
              </Typography>
            </Box>
          </Box>

          {userRole === "ADMIN" && (
            <Menu
              anchorEl={anchorEl}
              open={openMenu}
              onClose={handleMenuClose}
            >
              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  navigate("/myregister");
                }}
              >
                Register New User
              </MenuItem>

              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  navigate("/admin/companies");
                }}
              >
                Show All Companies
              </MenuItem>
              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  navigate("/admin/users");
                }}
              >
                Show All Users
              </MenuItem>
            </Menu>
          )}
        </Toolbar>
      </AppBar>

      <Collapse in={showSettingsAlert}>
        <Alert
          severity="warning"
          action={
            <IconButton
              aria-label="close"
              color="inherit"
              size="small"
              onClick={() => {
                setShowSettingsAlert(false);
                localStorage.removeItem("showSettingsAlert");
              }}
            >
              <CloseIcon fontSize="inherit" />
            </IconButton>
          }
          sx={{ 
            position: "fixed", 
            top: "64px", 
            left: 0, 
            right: 0, 
            zIndex: 1200,
            borderRadius: 0,
            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
          }}
        >
          <AlertTitle sx={{ fontWeight: "bold" }}>
            ⚠️ ملف الشركة غير مكتمل
          </AlertTitle>
          يرجى استكمال بيانات الشركة في صفحة الإعدادات لإصدار الفواتير الإلكترونية
          <Button
            size="small"
            variant="contained"
            color="warning"
            sx={{ ml: 2, mt: { xs: 1, sm: 0 } }}
            onClick={() => {
              navigate("/settings");
              setShowSettingsAlert(false);
              localStorage.removeItem("showSettingsAlert");
            }}
          >
            الذهاب إلى الإعدادات
          </Button>
        </Alert>
      </Collapse>
    </>
  );
}