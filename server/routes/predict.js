import { Router } from "express";
import mongoose from "mongoose";
import Prediction from "../models/Prediction.js";

const router = Router();
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:5001";

router.get("/:ticker", async (req, res) => {
  const { ticker } = req.params;

  let mlResult;
  try {
    const mlRes = await fetch(`${ML_SERVICE_URL}/predict/${ticker}`);
    if (!mlRes.ok) throw new Error(`ML service returned ${mlRes.status}`);
    mlResult = await mlRes.json();
  } catch (err) {
    console.error("ML service call failed:", err.message);
    return res.status(502).json({
      error: "Prediction service unavailable — is the Python ML service running on port 5001?",
    });
  }

  // Save every prediction so we can track accuracy over time.
  try {
    if (mongoose.connection.readyState === 1) {
      await Prediction.create({
        ticker: ticker.toUpperCase(),
        predictedDirection: mlResult.prediction,
        confidence: mlResult.confidence,
      });
    }
  } catch (err) {
    console.error("Failed to save prediction:", err.message);
  }

  res.json(mlResult);
});

export default router;


