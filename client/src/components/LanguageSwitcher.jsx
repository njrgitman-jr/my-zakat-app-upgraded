//client/components/LanguageSwitcher.jsx

import { Button } from "@mui/material";
import { useTranslation } from "react-i18next";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === "en" ? "ar" : "en");
  };

  return (
    <Button color="inherit" onClick={toggleLanguage}>
      {i18n.language === "en" ? "AR" : "EN"}
    </Button>
  );
}



