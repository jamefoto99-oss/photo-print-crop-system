const express = require("express");
const { IMAGE_PRESETS, PAPER, PAPER_DPI } = require("../config/presets");
const { calculateLayout } = require("../services/layout");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({ presets: IMAGE_PRESETS, paper: PAPER, dpi: PAPER_DPI });
});

router.post("/layout", (req, res) => {
  res.json({ layout: calculateLayout(req.body || {}) });
});

module.exports = router;

