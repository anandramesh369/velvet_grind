# Auth0 OTP sign-in setup

Velvet Grind uses **Auth0 Passwordless** (email OTP) for member sign-in.

## 1. Auth0 Dashboard

1. Create a free tenant at [auth0.com](https://auth0.com).
2. **Applications → Create Application**
   - Name: `Velvet Grind`
   - Type: **Single Page Application**
3. **Application → Settings**
   - **Allowed Callback URLs:** `http://127.0.0.1:5500`, `http://localhost:5500`
   - **Allowed Logout URLs:** same as above
   - **Allowed Web Origins:** same as above
4. **Authentication → Passwordless**
   - Enable **Email** (OTP)
   - Note the connection name (default: `email`)
5. **Applications → Velvet Grind → Advanced Settings → Grant Types**
   - Enable **Passwordless OTP**

Copy **Domain** and **Client ID** into [`js/config.js`](js/config.js):

```js
window.VELVET_AUTH0 = {
  domain: "your-tenant.us.auth0.com",
  clientId: "yourClientId",
  connection: "email",
  audience: "",
};
```

## 2. Run the shop

Serve the project root (Live Server, etc.) and open `index.html`.

## 3. Sign-in flow

1. Tap **Member Login** (or add to cart while signed out).
2. Enter **email** → **Send code**.
3. Enter the **6-digit code** from email → **Verify & sign in**.
4. First time: enter **full name** and **mobile** for checkout.

## SMS OTP (optional)

In Auth0, enable **SMS** passwordless, set `connection: "sms"` in config, and use phone number in E.164 format (e.g. `+919876543210`) instead of email in the login field.

## Troubleshooting

| Issue | Fix |
|--------|-----|
| CORS / network error | Add your exact site URL to **Allowed Web Origins** |
| `access_denied` on verify | Enable **Passwordless OTP** grant on the SPA |
| Code never arrives | Check Auth0 Passwordless email provider / spam folder |
| `Configure Auth0 in js/config.js` | Replace placeholder domain and clientId |
