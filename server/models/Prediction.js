import mongoose from "mongoose";

const predictionSchema = new mongoose.Schema({
  ticker: { type: String, required: true, uppercase: true, index: true },
  predictedDirection: { type: String, enum: ["up", "down"], required: true },
  confidence: { type: Number, required: true },
  predictedAt: { type: Date, default: Date.now },

  // filled in later once we know what actually happened (next milestone: a
  // scheduled job that checks yesterday's predictions against real prices)
  actualDirection: { type: String, enum: ["up", "down", null], default: null },
  resolvedAt: { type: Date, default: null },
});

// A prediction is "correct" only once we've recorded what actually happened
predictionSchema.virtual("isCorrect").get(function () {
  if (!this.actualDirection) return null;
  return this.actualDirection === this.predictedDirection;
});

export default mongoose.model("Prediction", predictionSchema);
