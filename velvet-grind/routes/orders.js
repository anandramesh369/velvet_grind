const express = require("express");
const crypto = require("crypto");
const Razorpay = require("razorpay");

const router = express.Router();

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return null;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

function validateCartItem(item) {
  return (
    item &&
    typeof item.sku === "string" &&
    typeof item.name === "string" &&
    Number.isFinite(item.grams) &&
    Number.isFinite(item.price) &&
    Number.isFinite(item.qty) &&
    item.qty > 0
  );
}

router.post("/create", async (req, res, next) => {
  try {
    const { items, customer } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Cart is empty" });
    }
    if (!items.every(validateCartItem)) {
      return res.status(400).json({ error: "Invalid cart items" });
    }
    if (!customer?.name || !customer?.mobile || !customer?.address) {
      return res.status(400).json({ error: "Customer details required" });
    }
    if (!/^[0-9]{10}$/.test(String(customer.mobile))) {
      return res.status(400).json({ error: "Invalid mobile number" });
    }

    const amountInr = items.reduce(
      (sum, line) => sum + line.price * line.qty,
      0
    );
    if (amountInr < 1) {
      return res.status(400).json({ error: "Order amount too low" });
    }

    const amountPaise = Math.round(amountInr * 100);
    const receipt = `vg_${Date.now()}`;
    const notes = {
      customer_name: customer.name,
      customer_mobile: customer.mobile,
      customer_address: customer.address.slice(0, 255),
      item_count: String(items.length),
    };

    const razorpay = getRazorpay();
    if (!razorpay) {
      return res.status(503).json({
        error: "Payment gateway not configured",
        hint: "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in velvet-grand/.env",
      });
    }

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes,
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      receipt,
      customer: {
        name: customer.name,
        contact: customer.mobile,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/verify", (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment verification fields" });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(503).json({ error: "Payment gateway not configured" });
    }

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return res.status(400).json({ error: "Payment verification failed" });
    }

    res.json({
      success: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
