import express from "express";
import cors from "cors";
import cron from "node-cron";
import "dotenv/config";
import predictRouter from "./routes/predict.js";
import accuracyRouter from "./routes/accuracy.js";
import { connectDB } from "./config/db.js";
import { resolvePendingPredictions } from "./jobs/resolvePredictions.js";

const app = express();
const PORT = process.env.PORT || 5000;

await connectDB();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/predict", predictRouter);
app.use("/api/accuracy", accuracyRouter);

// Manual trigger — lets you test the resolution job on demand instead of
// waiting for the scheduled run. Handy for development; fine to keep for
// production too (e.g. an admin "resolve now" button later).
app.post("/api/resolve-now", async (req, res) => {
  const result = await resolvePendingPredictions();
  res.json(result);
});

// Runs once a day at 6am server time — checks any prediction from
// yesterday or earlier that hasn't been graded yet.
cron.schedule("0 6 * * *", () => {
  console.log("[cron] Running scheduled prediction resolution...");
  resolvePendingPredictions();
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
