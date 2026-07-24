import { Router } from "express";
import mongoose from "mongoose";
import Prediction from "../models/Prediction.js";

const router = Router();

function requireDB(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: "Database not connected — set MONGODB_URI to enable accuracy tracking.",
    });
  }
  next();
}

router.use(requireDB);

// Overall accuracy across all resolved predictions
router.get("/", async (req, res) => {
  const resolved = await Prediction.find({ actualDirection: { $ne: null } });

  if (resolved.length === 0) {
    return res.json({
      totalResolved: 0,
      accuracy: null,
      note: "No predictions have been resolved yet — that happens once the daily price-check job (next milestone) runs.",
    });
  }

  const correct = resolved.filter((p) => p.actualDirection === p.predictedDirection).length;

  res.json({
    totalResolved: resolved.length,
    correct,
    accuracy: Number((correct / resolved.length).toFixed(3)),
  });
});

// Accuracy for one ticker specifically
router.get("/:ticker", async (req, res) => {
  const { ticker } = req.params;
  const resolved = await Prediction.find({
    ticker: ticker.toUpperCase(),
    actualDirection: { $ne: null },
  });

  if (resolved.length === 0) {
    return res.json({ ticker: ticker.toUpperCase(), totalResolved: 0, accuracy: null });
  }

  const correct = resolved.filter((p) => p.actualDirection === p.predictedDirection).length;

  res.json({
    ticker: ticker.toUpperCase(),
    totalResolved: resolved.length,
    correct,
    accuracy: Number((correct / resolved.length).toFixed(3)),
  });
});

export default router;
