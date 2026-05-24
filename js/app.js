const grid = document.getElementById("productGrid");
const navActions = document.getElementById("navActions");
const loginBtn = document.getElementById("loginBtn");
const loginBtnText = document.getElementById("loginBtnText");
const navDivider = document.getElementById("navDivider");
const cartBtn = document.getElementById("cartBtn");
const cartDrawer = document.getElementById("cartDrawer");
const closeCart = document.getElementById("closeCart");
const overlay = document.getElementById("overlay");
const cartItemsEl = document.getElementById("cartItems");
const cartCountEl = document.getElementById("cartCount");
const cartTotalEl = document.getElementById("cartTotal");
const clearCartBtn = document.getElementById("clearCartBtn");
const toast = document.getElementById("toast");
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.querySelector(".nav-links");
const authPromptModal = document.getElementById("authPromptModal");
const closeAuthPrompt = document.getElementById("closeAuthPrompt");
const authPromptSignIn = document.getElementById("authPromptSignIn");
const authPromptCancel = document.getElementById("authPromptCancel");
const loginModal = document.getElementById("loginModal");
const loginForm = document.getElementById("loginForm");
const loginModalLead = document.getElementById("loginModalLead");
const loginOtpSection = document.getElementById("loginOtpSection");
const loginOtpInput = document.getElementById("loginOtp");
const loginOtpHint = document.getElementById("loginOtpHint");
const loginProfileSection = document.getElementById("loginProfileSection");
const sendOtpBtn = document.getElementById("sendOtpBtn");
const loginSubmitBtn = document.getElementById("loginSubmitBtn");
const loginSubmitLabel = document.getElementById("loginSubmitLabel");
const closeLogin = document.getElementById("closeLogin");
const accountModal = document.getElementById("accountModal");
const accountDetails = document.getElementById("accountDetails");
const closeAccount = document.getElementById("closeAccount");
const logoutBtn = document.getElementById("logoutBtn");

const USER_KEY = "velvet-grind-user";
const CART_KEY = "velvet-grind-cart";

let cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
let user = JSON.parse(localStorage.getItem(USER_KEY) || "null");
let pendingAuthAction = null;
let activePanel = null;
let loginOtpSentTo = null;
let loginStep = "email";

const SKU_SUFFIX = /-(10g|50g|100g|250g)$/;

function productIdFromSku(sku) {
  return sku.replace(SKU_SUFFIX, "");
}

function migrateCartLines() {
  cart = cart.map((line) => ({
    ...line,
    productId: line.productId || productIdFromSku(line.sku),
    addedAt: line.addedAt ?? 0,
  }));
}

migrateCartLines();

function getCartSkuSet() {
  return new Set(cart.filter((line) => line.qty > 0).map((line) => line.sku));
}

function getGroupedCart() {
  const groups = new Map();

  cart.forEach((line) => {
    const productId = line.productId || productIdFromSku(line.sku);
    if (!groups.has(productId)) {
      groups.set(productId, {
        productId,
        name: line.name,
        lines: [],
      });
    }
    groups.get(productId).lines.push(line);
  });

  return [...groups.values()]
    .map((group) => ({
      ...group,
      lines: group.lines.sort((a, b) => a.grams - b.grams),
      firstAdded: Math.min(...group.lines.map((l) => l.addedAt ?? 0)),
    }))
    .sort((a, b) => a.firstAdded - b.firstAdded);
}

function clearProductSelection(productId) {
  document
    .querySelectorAll(`input[name="size-${productId}"]`)
    .forEach((input) => {
      input.checked = false;
    });
  const card = document.querySelector(
    `.product-card[data-product-id="${productId}"]`
  );
  if (card) card.classList.add("card-fresh");
}

function syncProductSizeStates() {
  const inCart = getCartSkuSet();

  document.querySelectorAll(".product-card").forEach((card) => {
    const productId = card.dataset.productId;
    if (!productId) return;

    const inputs = [
      ...card.querySelectorAll(`input[name="size-${productId}"]`),
    ];
    let enabledCount = 0;
    let hasInCartSize = false;

    inputs.forEach((input) => {
      const label = input.closest(".size-option");
      const skuInCart = inCart.has(input.dataset.sku);

      const badge = label.querySelector(".in-cart-badge");

      if (skuInCart) {
        const qty =
          cart.find((line) => line.sku === input.dataset.sku)?.qty ?? 1;
        input.disabled = true;
        input.checked = false;
        label.classList.add("in-cart");
        if (badge) {
          badge.textContent = qty > 1 ? `In cart ×${qty}` : "In cart";
        }
        hasInCartSize = true;
      } else {
        input.disabled = false;
        label.classList.remove("in-cart");
        if (badge) badge.textContent = "";
        enabledCount += 1;
      }
    });

    const addBtn = card.querySelector(".btn-add");
    const sizeLabel = card.querySelector(".size-label");

    if (enabledCount === 0) {
      addBtn.disabled = true;
      addBtn.textContent = "All sizes in cart";
      card.classList.add("card-complete");
    } else {
      addBtn.disabled = false;
      addBtn.textContent = "Add to cart";
      card.classList.remove("card-complete");
    }

    if (sizeLabel) {
      sizeLabel.textContent = hasInCartSize
        ? "Choose another weight"
        : "Select weight";
    }

    const hasSelection = inputs.some((i) => i.checked && !i.disabled);
    card.classList.toggle("card-fresh", !hasSelection);
  });
}

function isLoggedIn() {
  return Boolean(
    window.VelvetAuth0?.isAuthenticated() &&
      user &&
      user.email &&
      user.username &&
      /^[0-9]{10}$/.test(user.mobile || "")
  );
}

function syncUserFromAuth0() {
  if (!window.VelvetAuth0?.isAuthenticated()) {
    user = null;
    return;
  }
  user = window.VelvetAuth0.getAppUser();
}

function profileNeedsCompletion(profileUser) {
  return (
    !profileUser?.username ||
    !/^[0-9]{10}$/.test(profileUser?.mobile || "")
  );
}

function resetLoginForm() {
  loginForm.reset();
  loginOtpSentTo = null;
  loginStep = "email";
  loginOtpSection.hidden = true;
  loginProfileSection.hidden = true;
  loginOtpHint.textContent = "";
  loginSubmitBtn.disabled = true;
  sendOtpBtn.disabled = false;
  sendOtpBtn.textContent = "Send code";
  loginSubmitLabel.textContent = "Verify & sign in";
  loginModalLead.textContent = window.VelvetAuth0?.isConfigured()
    ? "Sign in with a one-time code sent to your email (Auth0)."
    : "Configure Auth0 in js/config.js to enable sign-in.";
}

function showLoginOtpStep(identifier) {
  loginStep = "otp";
  loginOtpSection.hidden = false;
  loginOtpHint.textContent = `Enter the 6-digit code sent to ${identifier}.`;
  loginSubmitBtn.disabled = false;
  loginOtpInput.focus();
}

function showLoginProfileStep(prefill) {
  loginStep = "profile";
  loginProfileSection.hidden = false;
  if (prefill?.username) {
    document.getElementById("loginUsername").value = prefill.username;
  }
  if (prefill?.mobile) {
    document.getElementById("loginMobile").value = prefill.mobile;
  }
  loginSubmitLabel.textContent = "Complete sign in";
  loginSubmitBtn.disabled = false;
  document.getElementById("loginUsername").focus();
}

function formatMoney(n) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  setTimeout(() => toast.classList.remove("visible"), 2400);
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function saveUser() {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

function updateAuthUI() {
  if (isLoggedIn()) {
    loginBtnText.textContent = user.username;
    loginBtn.title = `${user.email} · +91 ${user.mobile}`;
    loginBtn.classList.add("is-member");
    navDivider.classList.remove("nav-hidden");
    cartBtn.classList.remove("nav-hidden");
  } else {
    loginBtnText.textContent = "Member Login";
    loginBtn.title = "Sign in to shop premium coffee";
    loginBtn.classList.remove("is-member");
    navDivider.classList.add("nav-hidden");
    cartBtn.classList.add("nav-hidden");
  }
}

function setOverlayVisible(visible) {
  overlay.classList.toggle("visible", visible);
  document.body.style.overflow = visible ? "hidden" : "";
}

function clearPendingAuthAction() {
  pendingAuthAction = null;
}

function openAuthPromptModal() {
  activePanel = "authPrompt";
  authPromptModal.classList.add("open");
  authPromptModal.setAttribute("aria-hidden", "false");
  setOverlayVisible(true);
  authPromptSignIn.focus();
}

function closeAuthPromptModal({ clearPending = false, releaseOverlay = true } = {}) {
  authPromptModal.classList.remove("open");
  authPromptModal.setAttribute("aria-hidden", "true");
  if (clearPending) clearPendingAuthAction();
  if (activePanel === "authPrompt") {
    activePanel = null;
    if (releaseOverlay) setOverlayVisible(false);
  }
}

function openLoginModal() {
  resetLoginForm();
  activePanel = "login";
  loginModal.classList.add("open");
  loginModal.setAttribute("aria-hidden", "false");
  setOverlayVisible(true);
  document.getElementById("loginEmail").focus();
}

function closeLoginModal() {
  loginModal.classList.remove("open");
  loginModal.setAttribute("aria-hidden", "true");
  if (activePanel === "login") {
    activePanel = null;
    setOverlayVisible(false);
    clearPendingAuthAction();
  }
}

function openAccountModal() {
  accountDetails.innerHTML = `
    <dt>Full name</dt>
    <dd>${escapeHtml(user.username)}</dd>
    <dt>Mobile number</dt>
    <dd>+91 ${escapeHtml(user.mobile)}</dd>
    <dt>Email</dt>
    <dd>${escapeHtml(user.email)}</dd>
  `;
  activePanel = "account";
  accountModal.classList.add("open");
  accountModal.setAttribute("aria-hidden", "false");
  setOverlayVisible(true);
}

function closeAccountModal() {
  accountModal.classList.remove("open");
  accountModal.setAttribute("aria-hidden", "true");
  if (activePanel === "account") {
    activePanel = null;
    setOverlayVisible(false);
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function executeAuthAction(action) {
  if (!action) return;
  switch (action.type) {
    case "addToCart":
      if (action.productId) addToCart(action.productId, true);
      break;
    case "openCart":
      openCart();
      break;
    case "checkout":
      if (typeof window.openCheckout === "function") window.openCheckout();
      break;
    default:
      break;
  }
}

function resumePendingAuthAction() {
  if (!pendingAuthAction) return;
  const action = pendingAuthAction;
  clearPendingAuthAction();
  executeAuthAction(action);
}

function requireAuth(action) {
  if (isLoggedIn()) {
    executeAuthAction(action);
    return;
  }
  pendingAuthAction = action;
  openAuthPromptModal();
}

function requireLoginForPurchase(productId) {
  requireAuth({ type: "addToCart", productId });
}

function onAuthPromptSignInClick() {
  closeAuthPromptModal({ clearPending: false, releaseOverlay: false });
  openLoginModal();
}

function onAuthPromptCancelClick() {
  closeAuthPromptModal({ clearPending: true });
}

async function handleSendOtp() {
  if (!window.VelvetAuth0?.isConfigured()) {
    showToast("Configure Auth0 in js/config.js");
    return;
  }

  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast("Enter a valid email address");
    return;
  }

  sendOtpBtn.disabled = true;
  try {
    const data = await window.VelvetAuth0.startPasswordlessOtp(email);
    loginOtpSentTo = email;
    showLoginOtpStep(email);
    showToast(data.message || "Code sent");
  } catch (err) {
    showToast(err.message);
    sendOtpBtn.disabled = false;
  }
}

async function finishAuth0SignIn() {
  syncUserFromAuth0();
  if (profileNeedsCompletion(user)) {
    const local = window.VelvetAuth0.getLocalProfile(user.email);
    showLoginProfileStep(local || user);
    return;
  }
  saveUser();
  closeLoginModal();
  updateAuthUI();
  showToast(`Welcome, ${user.username}`);
  resumePendingAuthAction();
}

async function handleLoginSubmit(e) {
  e.preventDefault();

  if (!window.VelvetAuth0?.isConfigured()) {
    showToast("Configure Auth0 in js/config.js");
    return;
  }

  loginSubmitBtn.disabled = true;

  try {
    if (loginStep === "profile") {
      const username = document.getElementById("loginUsername").value.trim();
      const mobile = document.getElementById("loginMobile").value.trim();
      if (!username || !mobile) {
        showToast("Full name and mobile are required");
        return;
      }
      if (!/^[0-9]{10}$/.test(mobile)) {
        showToast("Enter a valid 10-digit mobile number");
        return;
      }
      user = window.VelvetAuth0.completeProfile({ username, mobile });
      saveUser();
      closeLoginModal();
      updateAuthUI();
      showToast(`Welcome, ${user.username}`);
      resumePendingAuthAction();
      return;
    }

    if (!loginOtpSentTo) {
      showToast("Send a verification code first");
      return;
    }

    const otp = loginOtpInput.value.trim();
    if (!/^[0-9]{6}$/.test(otp)) {
      showToast("Enter the 6-digit code");
      return;
    }

    await window.VelvetAuth0.verifyPasswordlessOtp(loginOtpSentTo, otp);
    await finishAuth0SignIn();
  } catch (err) {
    showToast(err.message);
  } finally {
    loginSubmitBtn.disabled = loginStep === "email";
  }
}

function logout() {
  window.VelvetAuth0?.logout();
  user = null;
  saveUser();
  clearPendingAuthAction();
  closeAccountModal();
  closeAuthPromptModal({ clearPending: true });
  clearCart(true);
  updateAuthUI();
  showToast("Logged out");
}

function renderProducts(filter = "all") {
  const items =
    filter === "all"
      ? CATALOG
      : CATALOG.filter((p) => p.category === filter);

  grid.innerHTML = items
    .map(
      (p) => `
    <article class="product-card card-fresh" data-product-id="${p.id}" data-category="${p.category}" style="--accent: ${p.accent}">
      <div class="card-top">
        <span class="card-roast">${p.roast}</span>
        <span class="card-origin">${p.origin}</span>
      </div>
      <h3 class="card-title">${p.name}</h3>
      <p class="card-tagline">${p.tagline}</p>
      <p class="card-desc">${p.description}</p>
      <div class="size-select">
        <p class="size-label">Select weight</p>
        <div class="size-options" data-product-id="${p.id}">
          ${p.sizes
            .map(
              (s) => `
            <label class="size-option">
              <input type="radio" name="size-${p.id}" value="${s.grams}" data-price="${s.price}" data-sku="${s.sku}" data-label="${s.label}" />
              <span class="in-cart-badge" aria-hidden="true"></span>
              <span class="size-grams">${s.grams}g</span>
              <span class="size-name">${s.label}</span>
              <span class="size-price">${formatMoney(s.price)}</span>
            </label>
          `
            )
            .join("")}
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-add" data-id="${p.id}">
        Add to cart
      </button>
    </article>
  `
    )
    .join("");

  grid.querySelectorAll(".btn-add").forEach((btn) => {
    btn.addEventListener("click", () => addToCart(btn.dataset.id));
  });

  grid.querySelectorAll(".size-option input").forEach((input) => {
    input.addEventListener("change", () => {
      input.closest(".product-card")?.classList.remove("card-fresh");
    });
  });

  syncProductSizeStates();
}

function getSelectedSize(productId) {
  const input = document.querySelector(
    `input[name="size-${productId}"]:checked:not(:disabled)`
  );
  if (!input) return null;
  return {
    grams: Number(input.value),
    price: Number(input.dataset.price),
    sku: input.dataset.sku,
    label: input.dataset.label,
  };
}

function addToCart(productId, skipAuthCheck = false) {
  if (!skipAuthCheck && !isLoggedIn()) {
    requireLoginForPurchase(productId);
    return;
  }

  const product = CATALOG.find((p) => p.id === productId);
  const size = getSelectedSize(productId);
  if (!product) return;
  if (!size) {
    showToast("Select an available weight");
    return;
  }

  const existing = cart.find((line) => line.sku === size.sku);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      sku: size.sku,
      productId: product.id,
      name: product.name,
      grams: size.grams,
      sizeLabel: size.label,
      price: size.price,
      qty: 1,
      addedAt: Date.now(),
    });
  }

  clearProductSelection(productId);
  saveCart();
  updateCartUI();
  showToast(`${product.name} · ${size.grams}g added`);
}

function removeFromCart(sku) {
  cart = cart.filter((line) => line.sku !== sku);
  saveCart();
  updateCartUI();
}

function clearCart(silent = false) {
  cart = [];
  saveCart();
  updateCartUI();
  if (!silent) showToast("Cart cleared");
}

function changeQty(sku, delta) {
  const line = cart.find((l) => l.sku === sku);
  if (!line) return;
  line.qty += delta;
  if (line.qty <= 0) removeFromCart(sku);
  else {
    saveCart();
    updateCartUI();
  }
}

function updateCartUI() {
  const count = cart.reduce((n, l) => n + l.qty, 0);
  const total = cart.reduce((n, l) => n + l.price * l.qty, 0);

  cartCountEl.textContent = count;
  cartTotalEl.textContent = formatMoney(total);
  if (clearCartBtn) {
    clearCartBtn.disabled = cart.length === 0;
  }

  if (cart.length === 0) {
    cartItemsEl.innerHTML =
      '<li class="cart-empty">Your cart is empty. Choose a flavour and weight.</li>';
  } else {
    cartItemsEl.innerHTML = getGroupedCart()
      .map(
        (group) => `
      <li class="cart-group">
        <p class="cart-group-title">${escapeHtml(group.name)}</p>
        <ul class="cart-group-items">
          ${group.lines
            .map(
              (line) => `
            <li class="cart-line">
              <div class="cart-line-info">
                <strong>${line.grams}g</strong>
                <span>${escapeHtml(line.sizeLabel)}</span>
              </div>
              <div class="cart-line-actions">
                <button type="button" class="qty-btn" data-sku="${line.sku}" data-delta="-1" aria-label="Decrease">−</button>
                <span>${line.qty}</span>
                <button type="button" class="qty-btn" data-sku="${line.sku}" data-delta="1" aria-label="Increase">+</button>
              </div>
              <span class="cart-line-price">${formatMoney(line.price * line.qty)}</span>
            </li>
          `
            )
            .join("")}
        </ul>
      </li>
    `
      )
      .join("");

    cartItemsEl.querySelectorAll(".qty-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        changeQty(btn.dataset.sku, Number(btn.dataset.delta));
      });
    });
  }

  syncProductSizeStates();
}

function openCart() {
  if (!isLoggedIn()) {
    requireAuth({ type: "openCart" });
    return;
  }
  activePanel = "cart";
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  setOverlayVisible(true);
}

function closeCartPanel() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  if (activePanel === "cart") {
    activePanel = null;
    setOverlayVisible(false);
  }
}

function closeAllPanels() {
  closeCartPanel();
  closeAuthPromptModal({ clearPending: true });
  closeLoginModal();
  closeAccountModal();
}

loginBtn.addEventListener("click", () => {
  if (isLoggedIn()) openAccountModal();
  else openLoginModal();
});

loginForm.addEventListener("submit", handleLoginSubmit);
sendOtpBtn.addEventListener("click", handleSendOtp);
closeLogin.addEventListener("click", closeLoginModal);
closeAuthPrompt.addEventListener("click", onAuthPromptCancelClick);
authPromptSignIn.addEventListener("click", onAuthPromptSignInClick);
authPromptCancel.addEventListener("click", onAuthPromptCancelClick);
closeAccount.addEventListener("click", closeAccountModal);
logoutBtn.addEventListener("click", logout);

document.querySelectorAll(".filter").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderProducts(btn.dataset.filter);
  });
});

cartBtn.addEventListener("click", openCart);
closeCart.addEventListener("click", closeCartPanel);
clearCartBtn.addEventListener("click", clearCart);
overlay.addEventListener("click", closeAllPanels);

menuToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  menuToggle.classList.toggle("active");
});

document.querySelectorAll('.nav-links a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.classList.remove("active");
  });
});

async function bootstrapApp() {
  if (window.VelvetAuth0?.isConfigured()) {
    await window.VelvetAuth0.init();
    syncUserFromAuth0();
    if (user) saveUser();
  } else if (user && !user.auth0Sub) {
    user = null;
    saveUser();
  }
  resetLoginForm();
  renderProducts();
  updateCartUI();
  updateAuthUI();
}

bootstrapApp();

window.VelvetGrind = {
  get cart() {
    return cart;
  },
  set cart(value) {
    cart = value;
  },
  get user() {
    return user;
  },
  formatMoney,
  getGroupedCart,
  saveCart,
  updateCartUI,
  syncProductSizeStates,
  showToast,
  isLoggedIn,
  requireAuth,
  openLoginModal,
  openAuthPromptModal,
  closeCartPanel,
  clearCart,
};
