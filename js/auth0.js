/** Auth0 passwordless OTP (email/SMS) for Velvet Grind SPA */
const AUTH0_SESSION_KEY = "velvet-grind-auth0-session";
const AUTH0_PROFILES_KEY = "velvet-grind-profiles";

function getAuth0Config() {
  return window.VELVET_AUTH0 || {};
}

function isConfigured() {
  const { domain, clientId } = getAuth0Config();
  return Boolean(
    domain &&
      clientId &&
      !domain.includes("YOUR_TENANT") &&
      !clientId.includes("YOUR_AUTH0")
  );
}

function loadSession() {
  try {
    const raw = localStorage.getItem(AUTH0_SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session.expiresAt || Date.now() >= session.expiresAt) {
      localStorage.removeItem(AUTH0_SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function saveSession(session) {
  localStorage.setItem(AUTH0_SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(AUTH0_SESSION_KEY);
}

function loadProfiles() {
  try {
    return JSON.parse(localStorage.getItem(AUTH0_PROFILES_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveProfiles(profiles) {
  localStorage.setItem(AUTH0_PROFILES_KEY, JSON.stringify(profiles));
}

function getLocalProfile(email) {
  return loadProfiles()[email] || null;
}

function saveLocalProfile(email, { username, mobile }) {
  const profiles = loadProfiles();
  profiles[email] = { username, mobile };
  saveProfiles(profiles);
}

async function auth0Fetch(path, body) {
  const { domain } = getAuth0Config();
  const res = await fetch(`https://${domain}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data.error_description ||
      data.error ||
      data.message ||
      "Auth0 request failed";
    throw new Error(msg);
  }
  return data;
}

async function fetchUserInfo(accessToken) {
  const { domain } = getAuth0Config();
  const res = await fetch(`https://${domain}/userinfo`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error_description || data.error || "Could not load profile");
  }
  return data;
}

function mapToAppUser(auth0Profile, localProfile) {
  const email = (auth0Profile.email || "").toLowerCase();
  const meta = auth0Profile.user_metadata || {};
  const username =
    localProfile?.username ||
    meta.full_name ||
    meta.name ||
    auth0Profile.name ||
    auth0Profile.nickname ||
    email.split("@")[0];
  const mobile =
    localProfile?.mobile ||
    meta.mobile ||
    meta.phone_number?.replace(/\D/g, "").slice(-10) ||
    "";

  return {
    username,
    email,
    mobile,
    auth0Sub: auth0Profile.sub,
  };
}

async function startPasswordlessOtp(emailOrPhone) {
  if (!isConfigured()) {
    throw new Error("Auth0 is not configured. Set domain and clientId in js/config.js");
  }

  const { clientId, connection } = getAuth0Config();
  const isSms = connection === "sms";
  const body = {
    client_id: clientId,
    connection,
    send: "code",
  };

  if (isSms) {
    body.phone_number = emailOrPhone;
  } else {
    body.email = emailOrPhone;
  }

  await auth0Fetch("/passwordless/start", body);
  return {
    message: isSms
      ? "Verification code sent to your mobile"
      : "Verification code sent to your email",
  };
}

async function verifyPasswordlessOtp(identifier, otp) {
  if (!isConfigured()) {
    throw new Error("Auth0 is not configured. Set domain and clientId in js/config.js");
  }

  const { clientId, connection, audience } = getAuth0Config();
  const isSms = connection === "sms";

  const body = {
    grant_type: "http://auth0.com/oauth/grant-type/passwordless/otp",
    client_id: clientId,
    otp: String(otp).trim(),
    realm: connection,
    scope: "openid profile email",
  };

  if (isSms) {
    body.username = identifier;
  } else {
    body.username = identifier;
  }

  if (audience) body.audience = audience;

  const tokens = await auth0Fetch("/oauth/token", body);
  const auth0Profile = await fetchUserInfo(tokens.access_token);
  const email = (auth0Profile.email || (isSms ? "" : identifier)).toLowerCase();

  const session = {
    accessToken: tokens.access_token,
    idToken: tokens.id_token,
    expiresAt: Date.now() + (tokens.expires_in || 3600) * 1000,
    auth0Profile,
    email,
  };
  saveSession(session);
  return session;
}

function isAuthenticated() {
  return Boolean(loadSession());
}

function getSession() {
  return loadSession();
}

function getAppUser() {
  const session = loadSession();
  if (!session) return null;
  const email = session.email || session.auth0Profile?.email?.toLowerCase();
  if (!email) return null;
  const localProfile = getLocalProfile(email);
  return mapToAppUser(session.auth0Profile, localProfile);
}

function completeProfile({ username, mobile }) {
  const session = loadSession();
  if (!session) throw new Error("Not signed in");
  const email = session.email || session.auth0Profile?.email?.toLowerCase();
  if (!email) throw new Error("Missing email on session");

  saveLocalProfile(email, { username, mobile });
  return mapToAppUser(session.auth0Profile, { username, mobile });
}

function logout() {
  clearSession();
}

async function init() {
  if (!isConfigured()) {
    console.warn(
      "[Velvet Grind] Auth0 not configured — set VELVET_AUTH0 in js/config.js"
    );
    return false;
  }
  return isAuthenticated();
}

window.VelvetAuth0 = {
  isConfigured,
  init,
  startPasswordlessOtp,
  verifyPasswordlessOtp,
  isAuthenticated,
  getAppUser,
  completeProfile,
  getLocalProfile,
  logout,
};
