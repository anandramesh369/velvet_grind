/**
 * Auth0 — Passwordless OTP (email)
 * Dashboard: https://manage.auth0.com/
 * 1. Create SPA application
 * 2. Enable Passwordless → Email (connection name usually "email")
 * 3. Application → Settings: Callback/Logout/Web Origins = your site URL (e.g. http://127.0.0.1:5500)
 * 4. Application → Advanced → Grant Types: enable Passwordless OTP
 */
window.VELVET_AUTH0 = {
  domain: "YOUR_TENANT.auth0.com",
  clientId: "YOUR_AUTH0_CLIENT_ID",
  /** Passwordless connection: "email" (OTP to email) or "sms" (OTP to phone) */
  connection: "email",
  audience: "",
};

/** Order backend — Google Form: https://forms.gle/DNaVNiRKcAVDUK4BA */
window.VELVET_GOOGLE_FORM = {
  actionUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSdLR1dN3QCoQc2-QUZeCfuwOfIahrPL6pI7gcfCsWvk2_TwRg/formResponse",
  viewUrl: "https://forms.gle/DNaVNiRKcAVDUK4BA",
  entries: {
    coffeeWeight: "entry.1173508407",
    customerName: "entry.625566073",
    mobileNumber: "entry.633828523",
    address: "entry.973477008",
    paymentMode: "entry.65880305",
  },
};
