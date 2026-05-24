const checkoutFlow = document.getElementById("checkoutFlow");
const shopView = document.getElementById("shopView");
const shopFooter = document.getElementById("shopFooter");
const checkoutOrder = document.getElementById("checkoutOrder");
const checkoutPersonal = document.getElementById("checkoutPersonal");
const checkoutPayment = document.getElementById("checkoutPayment");
const checkoutOrderList = document.getElementById("checkoutOrderList");
const checkoutOrderTotalEl = document.getElementById("checkoutOrderTotal");
const personalForm = document.getElementById("personalForm");
const paymentForm = document.getElementById("paymentForm");
const checkoutTotalEl = document.getElementById("checkoutTotal");
const payNowBtn = paymentForm?.closest(".checkout-panel")?.querySelector(
  '[form="paymentForm"]'
);

const CATEGORY_ORDER = { single: 0, blend: 1, infused: 2 };
const CATEGORY_LABELS = {
  single: "Single origin",
  blend: "Signature blend",
  infused: "Infused",
};

let checkoutPersonalData = null;

function getApp() {
  return window.VelvetGrind;
}

function getFormConfig() {
  return window.VELVET_GOOGLE_FORM;
}

function getCartTotal() {
  const app = getApp();
  return app.cart.reduce((n, l) => n + l.price * l.qty, 0);
}

function getProductMeta(productId) {
  if (typeof CATALOG === "undefined") return { category: "single", name: "" };
  const product = CATALOG.find((p) => p.id === productId);
  return product || { category: "single", name: productId };
}

/** Group by coffee name; similar types (category) sorted next to each other */
function getSortedCartGroups() {
  const groups = getApp().getGroupedCart();

  return groups
    .map((group) => {
      const meta = getProductMeta(group.productId);
      return {
        ...group,
        category: meta.category,
        name: group.name || meta.name,
      };
    })
    .sort((a, b) => {
      const cat = (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9);
      if (cat !== 0) return cat;
      return a.name.localeCompare(b.name);
    });
}

function formatLineForDisplay(line) {
  const app = getApp();
  return `${line.grams}g · ${line.sizeLabel} × ${line.qty} — ${app.formatMoney(line.price * line.qty)}`;
}

function formatCartForForm() {
  const groups = getSortedCartGroups();
  const blocks = [];

  let lastCategory = null;
  groups.forEach((group) => {
    if (group.category !== lastCategory) {
      blocks.push(`[${CATEGORY_LABELS[group.category] || group.category}]`);
      lastCategory = group.category;
    }
    blocks.push(group.name);
    group.lines.forEach((line) => {
      blocks.push(`  ${line.grams}g × ${line.qty} (${getApp().formatMoney(line.price * line.qty)})`);
    });
    blocks.push("");
  });

  blocks.push(`Total: ₹${getCartTotal()}`);
  return blocks.join("\n").trim();
}

function renderCheckoutOrderList() {
  const app = getApp();
  const groups = getSortedCartGroups();
  const total = getCartTotal();

  if (groups.length === 0) {
    checkoutOrderList.innerHTML =
      '<p class="checkout-order-empty">Your cart is empty.</p>';
    checkoutOrderTotalEl.textContent = app.formatMoney(0);
    return;
  }

  let lastCategory = null;
  const html = groups
    .map((group) => {
      let categoryHeader = "";
      if (group.category !== lastCategory) {
        categoryHeader = `<p class="checkout-order-category">${CATEGORY_LABELS[group.category] || group.category}</p>`;
        lastCategory = group.category;
      }

      const lines = group.lines
        .map(
          (line) =>
            `<li class="checkout-order-line"><span class="checkout-order-weight">${line.grams}g</span><span class="checkout-order-detail">${line.sizeLabel} × ${line.qty}</span><span class="checkout-order-price">${app.formatMoney(line.price * line.qty)}</span></li>`
        )
        .join("");

      return `
        ${categoryHeader}
        <div class="checkout-order-group" role="listitem">
          <p class="checkout-order-name">${group.name}</p>
          <ul class="checkout-order-lines">${lines}</ul>
        </div>
      `;
    })
    .join("");

  checkoutOrderList.innerHTML = html;
  checkoutOrderTotalEl.textContent = app.formatMoney(total);
  checkoutTotalEl.textContent = app.formatMoney(total);
}

function showCheckoutStep(step) {
  checkoutOrder.hidden = step !== "order";
  checkoutPersonal.hidden = step !== "personal";
  checkoutPayment.hidden = step !== "payment";

  document.querySelectorAll("[data-step-indicator]").forEach((el) => {
    el.classList.toggle("active", el.dataset.stepIndicator === step);
  });

  if (step === "order") renderCheckoutOrderList();
}

function prefillPersonalForm() {
  const app = getApp();
  const user = app.user;
  const data = checkoutPersonalData || user;

  document.getElementById("checkoutName").value = data?.username || data?.name || "";
  document.getElementById("checkoutMobile").value = data?.mobile || "";
  document.getElementById("checkoutAddress").value = data?.address || "";
}

function setPayButtonLoading(loading) {
  if (!payNowBtn) return;
  payNowBtn.disabled = loading;
  payNowBtn.textContent = loading ? "Submitting order…" : "Place order";
}

function openCheckout() {
  const app = getApp();
  app.closeCartPanel();

  checkoutPersonalData = app.user ? { ...app.user } : null;
  prefillPersonalForm();

  shopView.hidden = true;
  shopFooter.hidden = true;
  checkoutFlow.hidden = false;
  checkoutFlow.classList.add("is-active");
  document.body.classList.add("checkout-active");
  showCheckoutStep("order");
  window.scrollTo(0, 0);
}

function closeCheckout() {
  shopView.hidden = false;
  shopFooter.hidden = false;
  checkoutFlow.hidden = true;
  checkoutFlow.classList.remove("is-active");
  document.body.classList.remove("checkout-active");
}

function validatePersonal(data) {
  if (!data.name || !data.mobile || !data.address) {
    getApp().showToast("Fill all personal details");
    return false;
  }
  if (!/^[0-9]{10}$/.test(data.mobile)) {
    getApp().showToast("Enter a valid 10-digit mobile");
    return false;
  }
  return true;
}

async function submitOrderToGoogleForm(paymentMode) {
  const form = getFormConfig();
  if (!form?.actionUrl || !form?.entries) {
    throw new Error("Google Form is not configured");
  }

  const body = new FormData();
  body.append(form.entries.coffeeWeight, formatCartForForm());
  body.append(form.entries.customerName, checkoutPersonalData.name);
  body.append(form.entries.mobileNumber, checkoutPersonalData.mobile);
  body.append(form.entries.address, checkoutPersonalData.address);
  body.append(form.entries.paymentMode, paymentMode);

  await fetch(form.actionUrl, {
    method: "POST",
    mode: "no-cors",
    body,
  });
}

async function processPayment(e) {
  e.preventDefault();
  const app = getApp();

  if (!checkoutPersonalData) {
    app.showToast("Complete personal details first");
    showCheckoutStep("personal");
    return;
  }

  if (app.cart.length === 0) {
    app.showToast("Your cart is empty");
    closeCheckout();
    return;
  }

  const paymentMode = document.getElementById("checkoutPaymentMode").value.trim();
  if (!paymentMode) {
    app.showToast("Select mode of payment");
    return;
  }

  setPayButtonLoading(true);

  try {
    await submitOrderToGoogleForm(paymentMode);

    app.cart = [];
    app.saveCart();
    app.updateCartUI();
    closeCheckout();
    app.showToast("Order submitted successfully");
  } catch (err) {
    app.showToast(err.message || "Could not submit order");
  } finally {
    setPayButtonLoading(false);
  }
}

document.getElementById("checkoutContinueToPersonal").addEventListener("click", () => {
  showCheckoutStep("personal");
});

document.getElementById("checkoutBackToShopFromOrder").addEventListener("click", closeCheckout);

personalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    name: document.getElementById("checkoutName").value.trim(),
    mobile: document.getElementById("checkoutMobile").value.trim(),
    address: document.getElementById("checkoutAddress").value.trim(),
  };

  if (!validatePersonal(data)) return;

  checkoutPersonalData = data;
  checkoutTotalEl.textContent = getApp().formatMoney(getCartTotal());
  showCheckoutStep("payment");
});

paymentForm.addEventListener("submit", processPayment);

document.getElementById("checkoutBackToOrder").addEventListener("click", () => {
  showCheckoutStep("order");
});

document.getElementById("checkoutBackToPersonal").addEventListener("click", () => {
  showCheckoutStep("personal");
});

document.getElementById("checkoutBtn").addEventListener("click", () => {
  const app = getApp();
  if (!app.isLoggedIn()) {
    app.requireAuth({ type: "checkout" });
    return;
  }
  if (app.cart.length === 0) {
    app.showToast("Add items before checkout");
    return;
  }
  openCheckout();
});

window.openCheckout = openCheckout;
