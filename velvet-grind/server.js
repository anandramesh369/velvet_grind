require("dotenv").config();
const express = require("express");
const cors = require("cors");
const ordersRouter = require("./routes/orders");

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5500";

app.use(
  cors({
    origin: [FRONTEND_ORIGIN, "http://localhost:5500", "http://127.0.0.1:5500", "null"],
    methods: ["GET", "POST", "OPTIONS"],
  })
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "velvet-grand",
    payments: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  });
});

app.use("/api/orders", ordersRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Server error" });
});

app.listen(PORT, () => {
  console.log(`Velvet Grand API running on http://localhost:${PORT}`);
  if (!process.env.RAZORPAY_KEY_ID) {
    console.warn("Warning: RAZORPAY_KEY_ID not set — copy .env.example to .env");
  }
});
