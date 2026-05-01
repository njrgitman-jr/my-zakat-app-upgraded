//server/controllers/user.controller.js

const { sequelize } = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User.model");

//session control in=mports
const sessionService = require("../services/session.service");
const { getDeviceInfo } = require("../utils/deviceInfo");

// Helper to trim strings to max length for SQL Server
const trimTo = (str, max) => (str ? str.substring(0, max) : null);

const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey";

const { Op } = require("sequelize");

const Settings = require("../models/Settings.model");
// const ZakatAccess = require("../models/ZakatAccess.model");   // ******PAUSED mongo****

// ================= private..... NEW REGISTER FUNCTION FOR myregister separate hidden =================
exports.myregister = async (req, res) => {
  try {
    // ADMIN ONLY CHECK
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Access denied. Admin only." });
    }

    // 🔹 Fetch Settings for dropdown
    const settingsList = await Settings.findAll({
      attributes: [
        ["id", "companyId"], // alias
        "companyName",
      ],
    });

    const { name, email, password, companyId } = req.body;

    // Step 1: Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required.",
        settingsList,
      });
    }

    // Step 2: Check if email already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Email already registered.", settingsList });
    }

    // Step 3: Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Step 4: Create new user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      companyId, // use value sent from frontend
      role: "USER",
      isActive: false,
      // ✅ AUDIT
      CreatedByUserId: req.user.id,
      UpdatedByUserId: req.user.id,
    });

    // Step 5: Return success + settings for dropdown
    res.status(201).json({
      message: "User registered successfully",
      user: { id: newUser.id, name: newUser.name, email: newUser.email },
      settingsList,
    });
  } catch (err) {
    console.error("myregister error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Please enter email and password." });
    }

    const user = await User.findOne({
      where: { email },
      include: [
        {
          model: Settings,
          as: "Company",
          attributes: ["id", "companyName"],
        },
      ],
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    if (!user.Company) {
      return res.status(403).json({
        message: "Company configuration missing. Contact administrator.",
      });
    }

    // ========== NEW SESSION CODE ==========
    const deviceInfo = getDeviceInfo(req);
    const sessionResult = await sessionService.createSession(
      user.id,
      user.Company.id,
      deviceInfo
    );
    // ========== END NEW CODE ==========

    // MODIFIED JWT - now includes session_id
    const token = jwt.sign(
      { 
        id: user.id, 
        companyId: user.Company.id, 
        role: user.role,
        session_id: sessionResult.sessionId    // ← THIS IS NEW
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // Update last login time (your existing code)
    if (user && user.id) {
      const { sequelize } = require("../models");
      try {
        await sequelize.query(
          `UPDATE Users SET lastLoginAt = GETDATE() WHERE id = :id`,
          {
            replacements: { id: user.id },
          }
        );
      } catch (err) {
        console.warn(`Could not update lastLogin: ${err.message}`);
      }
    }

    const responseData = {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        companyId: user.companyId,
        role: user.role,
      },
      message: "Login successful!",
    };
    
    // Add warning if old session was killed
    if (sessionResult.wasKilled) {
      responseData.warning = "You were logged out from another device";
    }
    
    res.json(responseData);
    
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: err.message });
  }
};

// Replace registerCompany function
exports.registerCompany = async (req, res) => {
  try {
    const {
      companyName,
      email,
      mobileNumber,
      logo,
      address,
      city,
      district,
      street,
      buildingNumber,
      additionalNumber,
      postalCode,
      crNumber,
      vatNumber,
      ibanNumber, // ADD THIS LINE
      zatcaPhase,
      revenueRange,
      hasAccountingSystem,
    } = req.body;
    // INSERT HERE EXACTLY ↓↓↓
    const existing = await Settings.findOne({
      where: { email },
    });

    if (existing) {
      return res.status(400).json({
        message: "Company already registered with this email.",
      });
    }
    const settings = await Settings.create({
      companyName,
      email,
      mobileNumber,
      logo,
      address,
      city,
      district,
      street,
      buildingNumber,
      additionalNumber,
      postalCode,
      crNumber,
      vatNumber,
      ibanNumber, // ADD THIS LINE
      zatcaPhase,
      revenueRange,
      hasAccountingSystem,
      // ✅ AUDIT (SAFE)
      CreatedByUserId: req.user ? req.user.id : null,
      UpdatedByUserId: req.user ? req.user.id : null,
    });

    res.status(201).json({
      message: "Company registered successfully",
      companyId: settings.id, //  ✅ returns companyId for frontend & Users table
    });
  } catch (err) {
    console.error("Error creating company in Settings:", err);
    res.status(500).json({ message: err.message });
  }
};

// ================= GET ALL USERS (ADMIN ONLY) =================
exports.getAllUsers = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Access denied. ADMIN only." });
    }

    const users = await User.findAll({
      attributes: [
        "id",
        "name",
        "email",
        "companyId",
        "role",
        "isActive",
        "createdAt",
        "lastLoginAt",
      ],
      include: [
        {
          model: Settings,
          as: "Company", // MUST match the alias in models/index.js
          attributes: ["companyName"],
        },
      ],
    });
    res.status(200).json(users);
  } catch (err) {
    console.error("GET USERS ERROR:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// GET all companies (ADMIN)
exports.getAllCompanies = async (req, res) => {
  try {
    // ADMIN ONLY
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Access denied" });
    }

    const companies = await Settings.findAll({
      attributes: [
        ["id", "companyId"], // Settings.id → companyId
        "companyName",
        "email",
        "mobileNumber",
        "city",
        "zatcaPhase",
        "createdAt",
      ],
      order: [["id", "ASC"]],
    });

    res.status(200).json(companies);
  } catch (err) {
    console.error("getAllCompanies ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getSettingsList = async (req, res) => {
  try {
    const settingsList = await Settings.findAll({
      attributes: ["id", "companyName"],
      order: [["id", "ASC"]],
    });

    res.status(200).json(settingsList);
  } catch (err) {
    console.error("getSettingsList ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
