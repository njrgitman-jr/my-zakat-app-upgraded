// client/src/pages/RegisterPage.jsx      //register new user

import { useEffect, useState } from "react";
import { Box, TextField, Button, Typography } from "@mui/material";
import SummaryApi from "../common/SummaryApi";

import { useNavigate } from "react-router-dom";

import { MenuItem, Select, FormControl, InputLabel } from "@mui/material";
import axiosAuth from "../common/axiosAuth"; // import your axiosAuth instance

export default function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [settingsList, setSettingsList] = useState([]); // fetched Settings for dropdown
  const [companyId, setCompanyId] = useState(""); // selected company id

  const handleRegister = async () => {
    // Step 0: Validate inputs
    if (!name || !email || !password || !companyId) {
      alert("All fields are required, including company");
      return;
    }

    // Step 1: Log API URL and payload
    console.log("Using API URL:", SummaryApi.users.myregister.url);
    console.log("Registering user payload:", { name, email, password });

    try {
      setLoading(true);

      // Step 2: Axios POST request
      const response = await axiosAuth({
        method: SummaryApi.users.myregister.method,
        url: SummaryApi.users.myregister.url,
        data: { name, email, password, companyId }, // ✅ companyId, not settingsId
      });

      // Step 3: Log response
      console.log("Register response:", response.data);

      alert("  Registration successful! You can now login.");
      navigate("/login");
    } catch (err) {
      // Step 4: Log and show error
      console.error("Register API error:", err.response?.data || err);
      const message = err.response?.data?.message || "❌ Registration failed";
      alert(message);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        // ✅ CORRECT ENDPOINT
        const response = await axiosAuth.get("/api/users/settings-list");

        // ✅ BACKEND RETURNS ARRAY DIRECTLY
        setSettingsList(response.data);
      } catch (err) {
        console.error("Failed to fetch settings:", err);
      }
    };

    fetchSettings();
  }, []);

  return (
    <Box
      sx={{
        maxWidth: 400,
        mx: "auto",
        mt: 10,
        p: 3,
        border: "1px solid #ccc",
        borderRadius: 2,
      }}
    >
      <Typography
        variant="h5"
        gutterBottom
      >
        Register Person
      </Typography>
      <FormControl
        fullWidth
        sx={{ mb: 2 }}
      >
        <InputLabel id="company-select-label">Company</InputLabel>
        <Select
          labelId="company-select-label"
          value={companyId}
          label="Company"
          onChange={(e) => setCompanyId(e.target.value)}
        >
          {settingsList.map((s) => (
            <MenuItem
              key={s.id}
              value={s.id}
            >
              {s.companyName}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <TextField
        fullWidth
        label="Name"
        sx={{ mb: 2 }}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <TextField
        fullWidth
        label="Email"
        sx={{ mb: 2 }}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <TextField
        fullWidth
        type="password"
        label="Password"
        sx={{ mb: 2 }}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <Button
        fullWidth
        variant="contained"
        onClick={handleRegister}
        disabled={loading}
      >
        {loading ? "Registering..." : "Register"}
      </Button>

      <Button
        sx={{ mt: 2 }}
        fullWidth
        variant="text"
        onClick={() => navigate("/login")}
      >
        Already have an account? Login
      </Button>
    </Box>
  );
}
