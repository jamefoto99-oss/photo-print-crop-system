const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const uploadRoutes = require("./routes/uploads");
const exportRoutes = require("./routes/exports");
const settingsRoutes = require("./routes/settings");
const configRoutes = require("./routes/config");
const { initDatabase } = require("./db");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json({ limit: "25mb" }));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, name: "photo-print-crop-server" });
});

app.use("/api", async (req, res, next) => {
  try {
    if (req.path === "/config" || req.path.startsWith("/config/")) {
      return next();
    }
    await initDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/exports", exportRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/config", configRoutes);
app.use(errorHandler);

module.exports = app;
