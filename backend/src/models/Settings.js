const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    captureIntervalMinutes: { type: Number, default: 60, min: 1 },
    captureWindowMinutes: { type: Number, default: 15, min: 1 },
    companyName: { type: String, default: "Smart CNC Capture" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);
