// client/src/common/axiosAuth.js

import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

const axiosAuth = axios.create({
  baseURL: API_URL,
});

// Automatically attach token
axiosAuth.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle responses - especially session termination
axiosAuth.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const errorCode = error.response?.data?.code;
      const errorMessage = error.response?.data?.message;
      
      // Check if this is a session termination (logged in elsewhere)
      if (errorCode === "SESSION_TERMINATED" || (errorMessage && errorMessage.includes("logged out"))) {
        // Show alert message to user
        alert("⚠️ تم تسجيل خروجك لأن شخصاً آخر قام بتسجيل الدخول بحسابك\n\nYou have been logged out because someone logged into your account from another device");
      }
      
      // Clear all local storage
      localStorage.removeItem("token");
      localStorage.removeItem("userName");
      localStorage.removeItem("userEmail");
      localStorage.removeItem("userRole");
      localStorage.setItem("loggedIn", "false");
      
      // Redirect to login page
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

export default axiosAuth;