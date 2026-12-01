
(() => {
  const $ = (id) => document.getElementById(id);

  const tg = window.Telegram?.WebApp;
  const config = window.GUESS2EARN_CONFIG || {};
  const apiBase = (config.API_BASE_URL || "").replace(/\/+$/, "");

  const money = (value) => {
    const n = Number(value);
    return Number.isFinite(n)
      ? n.toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })
      : "0.00";
  };

  const number = (value) =>
    Number(value || 0).toLocaleString("en-PH");

  function setStatus(ok, label) {
    const el = $("connection");
    if (!el) return;

    el.className = "status " + (ok ? "online" : "offline");
    el.innerHTML = `<i></i>${label}`;
  }

  function showError(message) {
    const box = $("errorBox");
    if (!box) return;

    box.hidden = false;
    box.textContent = message;
  }

  function hideError() {
    const box = $("errorBox");
    if (box) box.hidden = true;
  }

  function render(data) {
    const user = data.user || {};
    const firstName =
      user.first_name ||
      user.username ||
      "Player";

    $("welcomeText").textContent =
      `Good to see you, ${firstName}. Keep your streak going.`;

    $("avatar").textContent =
      (firstName.trim()[0] || "G").toUpperCase();

    $("balancePhp").textContent = money(data.balance_php);
    $("balancePoints").textContent =
      `${number(data.balance_points)} pts`;

    $("tierChip").textContent =
      `TIER ${data.tier} · ${String(data.tier_name || "FREE").toUpperCase()}`;

    $("captchaUsed").textContent = number(data.captcha_used);
    $("captchaLimit").textContent =
      `/ ${number(data.captcha_limit)}`;

    const used = Number(data.captcha_used || 0);
    const limit = Math.max(1, Number(data.captcha_limit || 1));

    $("captchaProgress").style.width =
      `${Math.min(100, (used / limit) * 100)}%`;

    $("captchaRemaining").textContent =
      `${number(data.captcha_remaining)} remaining today`;

    $("dailyBonus").textContent = number(data.daily_bonus);
    $("solvedCount").textContent = number(data.solved_count);
    $("referrals").textContent = number(data.referrals);

    const conversion = Number(data.points_per_peso || 40);
    $("conversion").textContent = `${conversion} pts = ₱1`;

    [1, 2, 3].forEach((tier) => {
      const card = $(`tier${tier}`);
      if (!card) return;

      const currentTier = Number(data.tier || 1);
      card.classList.toggle("current", currentTier === tier);

      const state = card.querySelector(".tier-state");
      if (state) {
        state.textContent =
          currentTier === tier
            ? "YOUR CURRENT TIER"
            : tier < currentTier
              ? "PREVIOUS TIER"
              : "UPGRADE";
      }
    });
  }

  async function loadAccount() {
    hideError();

    if (!apiBase) {
      setStatus(false, "API not configured");
      showError("Please configure your Render API URL in config.js.");
      return;
    }

    const initData = tg?.initData || "";

    if (!initData) {
      setStatus(false, "Open in Telegram");
      showError(
        "Your account can only load securely inside Telegram. Open the dashboard using the Open Dashboard button in your Guess2Earn bot."
      );
      return;
    }

    try {
      setStatus(false, "Syncing");

      const response = await fetch(`${apiBase}/api/me`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ initData })
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          payload.message ||
          payload.error ||
          payload.text ||
          `API error (${response.status})`
        );
      }

      render(payload);
      setStatus(true, "Connected");

    } catch (err) {
      console.error("Guess2Earn API error:", err);

      setStatus(false, "Connection failed");

      showError(
        `Could not load your account: ${err.message}. Please check your internet connection and Render API settings.`
      );
    }
  }

  // Initialize Telegram Mini App
  if (tg) {
    tg.ready();
    tg.expand();

    tg.setHeaderColor?.("#090914");
    tg.setBackgroundColor?.("#090914");
  }

  // Refresh account button
  const refreshBtn = $("refreshBtn");

  if (refreshBtn) {
    refreshBtn.addEventListener("click", loadAccount);
  }

  // Load account on startup
  loadAccount();

})();
