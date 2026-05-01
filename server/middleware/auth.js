//server/middleware/auth.js

const jwt = require("jsonwebtoken");
const sessionService = require("../services/session.service");

const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey";

module.exports = async function (req, res, next) {
  const token = req.header("Authorization")?.replace("Bearer ", "");
  
  if (!token) {
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // ========== NEW SESSION VALIDATION ==========
    if (!decoded.session_id) {
      return res.status(401).json({ 
        message: "Invalid token. Please login again.",
        code: "INVALID_TOKEN"
      });
    }
    
    const isValidSession = await sessionService.validateSession(
      decoded.id,
      decoded.companyId,
      decoded.session_id
    );
    
    if (!isValidSession) {
      return res.status(401).json({ 
        message: "You have been logged out because you logged in elsewhere",
        code: "SESSION_TERMINATED"
      });
    }
    // ========== END NEW CODE ==========
    
    req.user = decoded;
    next();
    
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: "Token expired" });
    }
    res.status(401).json({ message: "Token is not valid" });
  }
};