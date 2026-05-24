# Velvet Grand — Payment API

Backend for [Velvet Grind](https://github.com/anandramesh369/velvet-grand) coffee shop. Collects real payments in INR via **Razorpay** (UPI, cards, netbanking).

## Setup

1. Install dependencies:

```bash
cd velvet-grand
npm install
```

2. Copy environment file and add your Razorpay keys:

```bash
copy .env.example .env
```

Get test keys from [Razorpay Dashboard → API Keys](https://dashboard.razorpay.com/app/keys).

3. Start the server:

```bash
npm start
```

API runs at `http://localhost:3001`.

## Push to GitHub

```bash
cd velvet-grand
git init
git remote add origin https://github.com/anandramesh369/velvet-grand.git
git add .
git commit -m "Add Razorpay payment API for Velvet Grind"
git push -u origin main
```

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Service status |
| POST | `/api/orders/create` | Create Razorpay order from cart |
| POST | `/api/orders/verify` | Verify payment signature after checkout |

### Create order

```json
POST /api/orders/create
{
  "items": [{ "sku": "...", "name": "...", "grams": 100, "price": 50, "qty": 1 }],
  "customer": { "name": "...", "mobile": "9876543210", "address": "..." }
}
```

### Verify payment

```json
POST /api/orders/verify
{
  "razorpay_order_id": "...",
  "razorpay_payment_id": "...",
  "razorpay_signature": "..."
}
```

## Frontend

Point the shop frontend to this API in `js/config.js`:

```javascript
window.VELVET_API_URL = "http://localhost:3001";
```

Serve the frontend (e.g. Live Server on port 5500) and ensure `FRONTEND_ORIGIN` in `.env` matches.
