import mongoose from "mongoose";
import Prediction from "../models/Prediction.js";

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:5001";

/**
 * Finds predictions from >= 1 day ago that haven't been graded yet,
 * checks what actually happened, and fills in actualDirection.
 *
 * "What actually happened" comes from the same price source the ML service
 * uses (currently synthetic — see ml-service/data_source.py). When real
 * price data is wired in later, this function doesn't need to change at
 * all — it just asks "what was the direction from day X to day X+1",
 * regardless of where that data comes from.
 */
export async function resolvePendingPredictions() {
  if (mongoose.connection.readyState !== 1) {
    console.log("[resolve] Skipped — no DB connection.");
    return { resolved: 0, skipped: 0 };
  }

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const pending = await Prediction.find({
    actualDirection: null,
    predictedAt: { $lte: oneDayAgo },
  });

  let resolved = 0;
  let skipped = 0;

  for (const prediction of pending) {
    try {
      const res = await fetch(`${ML_SERVICE_URL}/actual-direction/${prediction.ticker}`);
      if (!res.ok) throw new Error(`ML service returned ${res.status}`);
      const { actualDirection } = await res.json();

      prediction.actualDirection = actualDirection;
      prediction.resolvedAt = new Date();
      await prediction.save();
      resolved++;
    } catch (err) {
      console.error(`[resolve] Failed for ${prediction.ticker} (${prediction._id}):`, err.message);
      skipped++;
    }
  }

  console.log(`[resolve] Done. Resolved: ${resolved}, skipped: ${skipped}, checked: ${pending.length}`);
  return { resolved, skipped };
}
