# Velvet Grind — Premium Coffee Powder

A single-product coffee company website: **coffee powder only**, **10 flavours**, each in **10g, 50g, 100g, and 250g** packs.

## Run locally

### Orders backend (Google Form)

Orders are submitted to **[Velvet Grind Google Form](https://forms.gle/DNaVNiRKcAVDUK4BA)** with:

- Coffee weight (cart summary)
- Customer name
- Mobile number
- Address
- Mode of payment

Config is in [`js/config.js`](js/config.js). Responses appear in the linked Google Sheet for that form.

### Frontend shop

Serve the project root (e.g. Live Server), open `index.html`, add items, login, checkout, and **Place order**.

Optional: the [`velvet-grand/`](velvet-grand/) folder is a legacy Razorpay Node API and is not required when using the Google Form.

## Catalogue

| # | Flavour | Type |
|---|---------|------|
| 1 | Midnight Arabica | Single origin |
| 2 | Ethiopian Bloom | Single origin |
| 3 | Sumatra Velvet | Single origin |
| 4 | Colombian Gold | Single origin |
| 5 | Italian Crema | Signature blend |
| 6 | Morning Ritual | Signature blend |
| 7 | Hazelnut Silk | Infused |
| 8 | Caramel Noir | Infused |
| 9 | Vanilla Bourbon | Infused |
| 10 | Cinnamon Spice | Infused |

Every flavour includes all four weights with tiered premium pricing (INR).

MRP (all flavours): **₹8** (10g) · **₹30** (50g) · **₹50** (100g) · **₹180** (250g).

## Files

- `index.html` — page structure
- `css/styles.css` — styling
- `js/products.js` — flavour and size data
- `js/app.js` — shop UI, cart, filters
