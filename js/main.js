/* ==========================================================================
   MAIN.JS — Hotel Oblívio
   Controlador de UI: tema, idioma, scroll reveal, filtros, simulador sticky,
   modal de detalhes, fluxo multi-etapas com POO, validação, LGPD e toast.
   ========================================================================== */

(function () {
  "use strict";

  const { Hospede, FabricaReserva, GerenciadorReservas } = window.HotelDomain;
  const I18N = window.HOTEL_I18N;
  const gerenciador = new GerenciadorReservas();

  /* ---------------- DADOS DAS ACOMODAÇÕES & ADICIONAIS ---------------- */
  const ROOMS = {
    horizonte: {
      id: "horizonte",
      nameKey: "room.horizonte.name",
      catKey: "room.horizonte.cat",
      descKey: "room.horizonte.desc",
      price: 780,
      area: "48 m²",
      bed: { "pt-BR": "Cama Queen", es: "Cama Queen", en: "Queen Bed" },
      guests: 2,
      img: "./assets/img/suite-horizonte.jpg",
      amenities: {
        "pt-BR": ["Ar-condicionado silencioso", "Café da manhã incluso", "Wi-Fi fibra óptica", "Blackout em linho", "Chuveiro de alta pressão", "Cafeteira de grãos"],
        es: ["Aire acondicionado silencioso", "Desayuno incluido", "Wi-Fi fibra óptica", "Blackout de lino", "Ducha de alta presión", "Cafetera de grano"],
        en: ["Silent A/C", "Breakfast included", "Fiber Wi-Fi", "Linen blackout drapes", "Rain shower", "Bean coffee maker"]
      }
    },
    patio: {
      id: "patio",
      nameKey: "room.patio.name",
      catKey: "room.patio.cat",
      descKey: "room.patio.desc",
      price: 560,
      area: "36 m²",
      bed: { "pt-BR": "Cama Queen", es: "Cama Queen", en: "Queen Bed" },
      guests: 2,
      img: "./assets/img/quarto-patio.jpg",
      amenities: {
        "pt-BR": ["Banheira de pedra", "Jardim privativo murado", "Café da manhã incluso", "Wi-Fi fibra óptica", "Roupões de algodão", "Amenities botânicos"],
        es: ["Bañera de piedra", "Jardín privado", "Desayuno incluido", "Wi-Fi fibra óptica", "Batas de algodón", "Amenities botánicos"],
        en: ["Stone soaking tub", "Private olive courtyard", "Breakfast included", "Fiber Wi-Fi", "Cotton robes", "Botanical toiletries"]
      }
    },
    neblina: {
      id: "neblina",
      nameKey: "room.neblina.name",
      catKey: "room.neblina.cat",
      descKey: "room.neblina.desc",
      price: 920,
      area: "68 m²",
      bed: { "pt-BR": "Cama King", es: "Cama King", en: "King Bed" },
      guests: 3,
      img: "./assets/img/suite-neblina.jpg",
      amenities: {
        "pt-BR": ["Terraço com deck", "Banheira aquecida externa", "Cama King extra conforto", "Café da manhã incluso", "Sala de leitura", "Espreguiçadeira dupla"],
        es: ["Terraza con deck", "Bañera exterior climatizada", "Cama King", "Desayuno incluido", "Zona de lectura", "Tumbona doble"],
        en: ["Private timber deck", "Heated outdoor tub", "Extra-comfort King bed", "Breakfast included", "Reading lounge", "Sun daybed"]
      }
    }
  };

  const ADDONS = {
    cafe: { id: "cafe", labelKey: "addon.breakfast", preco: 90 },
    spa: { id: "spa", labelKey: "addon.spa", preco: 180 },
    transfer: { id: "transfer", labelKey: "addon.transfer", preco: 120 }
  };

  /* ---------------- ESTADO ---------------- */
  let currentLang = readStorage("hotel-oblivio-language") || "pt-BR";
  if (!I18N[currentLang]) currentLang = "pt-BR";

  let selectedRoomId = "horizonte";
  let pendingItems = [];
  let toastTimer = null;

  /* ---------------- UTILITÁRIOS ---------------- */
  function readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function writeStorage(key, val) {
    try { localStorage.setItem(key, val); } catch { /* noop */ }
  }

  function t(key, vars = {}) {
    const dict = I18N[currentLang] || I18N["pt-BR"];
    let str = dict[key] ?? I18N["pt-BR"][key] ?? key;
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    });
    return str;
  }

  function formatMoney(value) {
    return new Intl.NumberFormat(currentLang, {
      style: "currency",
      currency: "BRL"
    }).format(value);
  }

  function toDateValue(date) {
    const off = date.getTimezoneOffset();
    return new Date(date.getTime() - off * 60000).toISOString().split("T")[0];
  }

  function calcNights(checkinStr, checkoutStr) {
    if (!checkinStr || !checkoutStr) return 0;
    const ms = Date.parse(`${checkoutStr}T00:00:00Z`) - Date.parse(`${checkinStr}T00:00:00Z`);
    const days = Math.round(ms / 86_400_000);
    return Number.isInteger(days) && days > 0 ? days : 0;
  }

  function showToast(message) {
    const el = document.querySelector("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove("is-visible"), 3000);
  }

  /* ---------------- DATAS PADRÃO ---------------- */
  const heroCheckin = document.querySelector("#checkin");
  const heroCheckout = document.querySelector("#checkout");
  const heroGuests = document.querySelector("#guests");
  const builderCheckin = document.querySelector("#builder-checkin");
  const builderCheckout = document.querySelector("#builder-checkout");
  const builderGuests = document.querySelector("#builder-guests");
  const dockCaption = document.querySelector("#dock-caption");

  const today = new Date();
  const defaultIn = new Date(today);
  defaultIn.setDate(today.getDate() + 1);
  const defaultOut = new Date(today);
  defaultOut.setDate(today.getDate() + 3);

  const minToday = toDateValue(today);
  const minTomorrow = toDateValue(defaultIn);

  [heroCheckin, builderCheckin].forEach((input) => {
    input.min = minToday;
    input.value = toDateValue(defaultIn);
  });
  [heroCheckout, builderCheckout].forEach((input) => {
    input.min = minTomorrow;
    input.value = toDateValue(defaultOut);
  });

  function syncDates(sourceIn, sourceOut, sourceGuests) {
    const inVal = sourceIn.value;
    let outVal = sourceOut.value;
    if (inVal) {
      const next = new Date(`${inVal}T12:00:00`);
      next.setDate(next.getDate() + 1);
      const nextStr = toDateValue(next);
      heroCheckout.min = nextStr;
      builderCheckout.min = nextStr;
      if (!outVal || outVal <= inVal) outVal = nextStr;
    }
    heroCheckin.value = inVal;
    builderCheckin.value = inVal;
    heroCheckout.value = outVal;
    builderCheckout.value = outVal;
    heroGuests.value = sourceGuests.value;
    builderGuests.value = sourceGuests.value;
    updateBuilderSummary();
  }

  [heroCheckin, heroCheckout, heroGuests].forEach((el) =>
    el.addEventListener("change", () => syncDates(heroCheckin, heroCheckout, heroGuests))
  );
  [builderCheckin, builderCheckout, builderGuests].forEach((el) =>
    el.addEventListener("change", () => syncDates(builderCheckin, builderCheckout, builderGuests))
  );

  document.querySelector("#availability-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const nights = calcNights(heroCheckin.value, heroCheckout.value);
    if (!nights) {
      dockCaption.textContent = t("booking.invalid");
      dockCaption.classList.add("is-highlight");
      return;
    }
    const unit = nights === 1 ? t("unit.night") : t("unit.nights");
    dockCaption.textContent = t("booking.ready", { n: nights, unit });
    dockCaption.classList.add("is-highlight");
    document.querySelector("#acomodacoes").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------------- HEADER SCROLL & DRAWER MOBILE ---------------- */
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector("#menu-toggle");
  const mobileDrawer = document.querySelector("#mobile-drawer");

  const updateHeader = () => {
    header.classList.toggle("scrolled", window.scrollY > 36);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  function setDrawerOpen(open) {
    mobileDrawer.classList.toggle("is-open", open);
    header.classList.toggle("menu-open", open);
    mobileDrawer.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("locked", open);
  }

  menuToggle.addEventListener("click", () => {
    setDrawerOpen(!mobileDrawer.classList.contains("is-open"));
  });

  mobileDrawer.addEventListener("click", (e) => {
    if (e.target === mobileDrawer) setDrawerOpen(false);
  });

  mobileDrawer.querySelectorAll("a, [data-open-reservation]").forEach((el) => {
    el.addEventListener("click", () => setDrawerOpen(false));
  });

  /* ---------------- TEMA CLARO / ESCURO ---------------- */
  document.querySelector("#theme-toggle").addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    writeStorage("hotel-oblivio-theme", next);
  });

  /* ---------------- INTERNACIONALIZAÇÃO (PT / ES / EN) ---------------- */
  function applyLanguage(lang) {
    if (!I18N[lang]) return;
    currentLang = lang;
    document.documentElement.lang = lang;
    writeStorage("hotel-oblivio-language", lang);

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-placeholder-i18n]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.placeholderI18n));
    });
    document.querySelectorAll(".language-button").forEach((btn) => {
      const active = btn.dataset.language === lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    updateRoomSelectionUI();
    updateBuilderSummary();
    renderPendingList();
  }

  document.querySelectorAll(".language-button").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.language));
  });

  /* ---------------- SCROLL REVEAL ---------------- */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  /* ---------------- FILTRO DE SUÍTES ---------------- */
  document.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const filter = chip.dataset.filter;
      document.querySelectorAll(".filter-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
      document.querySelectorAll("#rooms-list .room-card").forEach((card) => {
        const tags = (card.dataset.tags || "").split(" ");
        card.hidden = filter !== "all" && !tags.includes(filter);
      });
    });
  });

  /* ---------------- SIMULADOR STICKY & SELEÇÃO DE SUÍTE ---------------- */
  function getSelectedAddons() {
    const list = [];
    document.querySelectorAll(".addon-check").forEach((chk) => {
      const wrap = chk.closest(".addon-option");
      wrap.classList.toggle("is-checked", chk.checked);
      if (chk.checked && ADDONS[chk.dataset.addonId]) {
        const info = ADDONS[chk.dataset.addonId];
        list.push({ id: info.id, nome: t(info.labelKey), labelKey: info.labelKey, preco: info.preco });
      }
    });
    return list;
  }

  function updateRoomSelectionUI() {
    const room = ROOMS[selectedRoomId];
    if (!room) return;
    document.querySelectorAll("#rooms-list .room-card").forEach((card) => {
      const isSelected = card.dataset.roomId === selectedRoomId;
      card.classList.toggle("is-selected", isSelected);
      const btn = card.querySelector(".btn--select");
      if (btn) btn.textContent = isSelected ? t("room.selected") : t("room.select");
    });
    const img = document.querySelector("#builder-img");
    if (img.getAttribute("src") !== room.img) {
      img.setAttribute("src", room.img);
      img.setAttribute("alt", t(room.nameKey));
    }
    document.querySelector("#builder-room-name").textContent = t(room.nameKey);
  }

  function updateBuilderSummary() {
    const room = ROOMS[selectedRoomId];
    const nights = Math.max(1, calcNights(builderCheckin.value, builderCheckout.value));
    const addons = getSelectedAddons();
    const roomSubtotal = room.price * nights;
    const addonsSubtotal = addons.reduce((acc, item) => acc + item.preco, 0);
    const total = roomSubtotal + addonsSubtotal;
    const unit = nights === 1 ? t("unit.night") : t("unit.nights");

    document.querySelector("#summary-nights-label").textContent = t("builder.nightsLabel", { n: nights, unit });
    document.querySelector("#summary-room-subtotal").textContent = formatMoney(roomSubtotal);
    const addonsRow = document.querySelector("#summary-addons-row");
    addonsRow.hidden = addonsSubtotal === 0;
    document.querySelector("#summary-addons-subtotal").textContent = formatMoney(addonsSubtotal);
    document.querySelector("#summary-total").textContent = formatMoney(total);
  }

  document.querySelectorAll("[data-select-room]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRoomId = btn.dataset.selectRoom;
      updateRoomSelectionUI();
      updateBuilderSummary();
      if (window.innerWidth <= 1080) {
        document.querySelector(".builder-sticky-col").scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  });

  document.querySelectorAll(".addon-check").forEach((chk) => {
    chk.addEventListener("change", updateBuilderSummary);
  });

  /* ---------------- MODAL DETALHES DA SUÍTE ---------------- */
  const detailDialog = document.querySelector("#room-detail-dialog");
  let detailRoomId = null;

  function openRoomDetails(roomId) {
    const room = ROOMS[roomId];
    if (!room) return;
    detailRoomId = roomId;
    document.querySelector("#detail-room-cat").textContent = t(room.catKey);
    document.querySelector("#detail-room-title").textContent = t(room.nameKey);
    document.querySelector("#detail-room-img").src = room.img;
    document.querySelector("#detail-room-img").alt = t(room.nameKey);
    document.querySelector("#detail-room-desc").textContent = t(room.descKey);

    const metaGrid = document.querySelector("#detail-meta-grid");
    metaGrid.innerHTML = `
      <div class="detail-meta-cell"><small>${t("detail.area")}</small><strong>${room.area}</strong></div>
      <div class="detail-meta-cell"><small>${t("detail.bed")}</small><strong>${room.bed[currentLang] || room.bed["pt-BR"]}</strong></div>
      <div class="detail-meta-cell"><small>${t("detail.guests")}</small><strong>${room.guests}</strong></div>
      <div class="detail-meta-cell"><small>${t("detail.rate")}</small><strong class="tabular">${formatMoney(room.price)}</strong></div>
    `;

    const amenitiesEl = document.querySelector("#detail-amenities");
    const list = room.amenities[currentLang] || room.amenities["pt-BR"];
    amenitiesEl.innerHTML = list.map((item) => `
      <div class="detail-amenity">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        <span>${item}</span>
      </div>
    `).join("");

    detailDialog.showModal();
    document.body.classList.add("locked");
  }

  document.querySelectorAll("[data-room-details]").forEach((btn) => {
    btn.addEventListener("click", () => openRoomDetails(btn.dataset.roomDetails));
  });

  document.querySelector("#detail-select-btn").addEventListener("click", () => {
    if (detailRoomId) {
      selectedRoomId = detailRoomId;
      updateRoomSelectionUI();
      updateBuilderSummary();
    }
    detailDialog.close();
    document.querySelector(".builder-sticky-col").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  /* ---------------- MODAL DE RESERVA MULTI-ETAPAS ---------------- */
  const reservationDialog = document.querySelector("#reservation-dialog");
  const reservationForm = document.querySelector("#reservation-form");
  const stepPending = document.querySelector("#step-pending");
  const stepPayment = document.querySelector("#step-payment");
  const stepSuccess = document.querySelector("#step-success");
  const pendingList = document.querySelector("#pending-list");
  const pendingEmpty = document.querySelector("#pending-empty");
  const pendingSummary = document.querySelector("#pending-summary");
  const pendingActions = document.querySelector("#pending-actions");
  const pendingTotalEl = document.querySelector("#pending-total");
  const paymentTotalEl = document.querySelector("#payment-total");
  const badgeEl = document.querySelector("#reservation-badge");
  const paymentError = document.querySelector("#payment-error");

  function setStep(step) {
    stepPending.hidden = step !== "pending";
    stepPayment.hidden = step !== "payment";
    stepSuccess.hidden = step !== "success";
    paymentError.textContent = "";

    const titleMap = {
      pending: "res.titlePending",
      payment: "res.titlePayment",
      success: "res.titleSuccess"
    };
    document.querySelector("#reservation-title").textContent = t(titleMap[step]);

    const order = ["pending", "payment", "success"];
    const activeIdx = order.indexOf(step);
    document.querySelectorAll("[data-step-indicator]").forEach((pill) => {
      const idx = order.indexOf(pill.dataset.stepIndicator);
      pill.classList.toggle("is-active", idx === activeIdx);
      pill.classList.toggle("is-done", idx < activeIdx);
    });
  }

  function calcTotalPending() {
    return pendingItems.reduce((sum, item) => {
      const nights = Math.max(1, calcNights(item.checkin, item.checkout));
      const room = ROOMS[item.roomId];
      const addonsTotal = item.beneficios.reduce((s, b) => s + b.preco, 0);
      return sum + room.price * nights + addonsTotal;
    }, 0);
  }

  function renderPendingList() {
    pendingList.innerHTML = "";
    const count = pendingItems.length;
    pendingEmpty.hidden = count > 0;
    pendingSummary.hidden = count === 0;
    pendingActions.hidden = count === 0;
    badgeEl.hidden = count === 0;
    badgeEl.textContent = String(count);

    pendingItems.forEach((item, index) => {
      const room = ROOMS[item.roomId];
      const nights = Math.max(1, calcNights(item.checkin, item.checkout));
      const unit = nights === 1 ? t("unit.night") : t("unit.nights");
      const addonsTotal = item.beneficios.reduce((s, b) => s + b.preco, 0);
      const lineTotal = room.price * nights + addonsTotal;
      const addonsNames = item.beneficios.map((b) => t(b.labelKey)).join(" · ");

      const row = document.createElement("article");
      row.className = "pending-item";
      row.innerHTML = `
        <img src="${room.img}" alt="${t(room.nameKey)}">
        <div class="pending-item-info">
          <strong>${t(room.nameKey)}</strong>
          <p class="pending-item-meta tabular">${item.checkin} → ${item.checkout} · ${nights} ${unit} · ${t("guests." + item.guests)}</p>
          ${addonsNames ? `<p class="pending-item-addons">+ ${addonsNames}</p>` : ""}
        </div>
        <div class="pending-item-right">
          <span class="pending-item-price tabular">${formatMoney(lineTotal)}</span>
          <button type="button" class="btn-remove">${t("res.remove")}</button>
        </div>
      `;
      row.querySelector(".btn-remove").addEventListener("click", () => {
        pendingItems.splice(index, 1);
        renderPendingList();
      });
      pendingList.appendChild(row);
    });

    const total = calcTotalPending();
    pendingTotalEl.textContent = formatMoney(total);
    paymentTotalEl.textContent = formatMoney(total);
  }

  function openReservationModal(step = "pending") {
    renderPendingList();
    setStep(step);
    if (!reservationDialog.open) reservationDialog.showModal();
    document.body.classList.add("locked");
  }

  document.querySelector("#builder-add-btn").addEventListener("click", () => {
    const nights = calcNights(builderCheckin.value, builderCheckout.value);
    if (!nights) {
      showToast(t("booking.invalid"));
      builderCheckout.focus();
      return;
    }
    const room = ROOMS[selectedRoomId];
    const item = {
      roomId: selectedRoomId,
      checkin: builderCheckin.value,
      checkout: builderCheckout.value,
      guests: builderGuests.value,
      beneficios: getSelectedAddons()
    };
    const existingIdx = pendingItems.findIndex((i) => i.roomId === selectedRoomId);
    if (existingIdx >= 0) pendingItems[existingIdx] = item;
    else pendingItems.push(item);

    showToast(t("toast.added", { room: t(room.nameKey) }));
    openReservationModal("pending");
  });

  document.querySelectorAll("[data-open-reservation]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openReservationModal("pending");
    });
  });

  document.querySelector("#empty-browse-btn").addEventListener("click", () => {
    reservationDialog.close();
    document.querySelector("#acomodacoes").scrollIntoView({ behavior: "smooth" });
  });

  document.querySelector("#go-payment-btn").addEventListener("click", () => {
    if (!pendingItems.length) return;
    setStep("payment");
  });

  document.querySelector("#back-to-pending-btn").addEventListener("click", () => setStep("pending"));

  /* Tabs de Pagamento */
  const paymentTabs = document.querySelectorAll(".payment-tab");
  const panelPix = document.querySelector("#panel-pix");
  const panelCard = document.querySelector("#panel-card");
  const panelBoleto = document.querySelector("#panel-boleto");

  function syncPaymentTab() {
    const method = reservationForm.elements.paymentMethod.value;
    paymentTabs.forEach((tab) => {
      const radio = tab.querySelector("input");
      tab.classList.toggle("is-active", radio.value === method);
    });
    panelPix.hidden = method !== "pix";
    panelCard.hidden = method !== "card";
    panelBoleto.hidden = method !== "boleto";
  }

  paymentTabs.forEach((tab) => {
    tab.querySelector("input").addEventListener("change", syncPaymentTab);
  });

  document.querySelector("#copy-pix-btn").addEventListener("click", async () => {
    const key = document.querySelector("#pix-key").textContent.trim();
    try {
      await navigator.clipboard.writeText(key);
    } catch { /* fallback silencioso */ }
    showToast(t("pay.copied"));
  });

  /* Máscaras de formulário */
  document.querySelectorAll('input[name="phone"]').forEach((input) => {
    input.addEventListener("input", () => {
      const d = input.value.replace(/\D/g, "").slice(0, 11);
      if (d.length <= 2) input.value = d;
      else if (d.length <= 6) input.value = `(${d.slice(0, 2)}) ${d.slice(2)}`;
      else if (d.length <= 10) input.value = `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
      else input.value = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    });
  });

  const cardNum = reservationForm.elements.cardNumber;
  const cardName = reservationForm.elements.cardName;
  const cardExp = reservationForm.elements.cardExpiry;
  const cardCvv = reservationForm.elements.cardCvv;

  cardNum.addEventListener("input", () => {
    cardNum.value = cardNum.value.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
  });
  cardName.addEventListener("input", () => {
    cardName.value = cardName.value.replace(/[^A-Za-zÀ-ÿ ]/g, "").toUpperCase();
  });
  cardExp.addEventListener("input", () => {
    let d = cardExp.value.replace(/\D/g, "").slice(0, 4);
    if (d.length > 2) d = `${d.slice(0, 2)}/${d.slice(2)}`;
    cardExp.value = d;
  });
  cardCvv.addEventListener("input", () => {
    cardCvv.value = cardCvv.value.replace(/\D/g, "").slice(0, 4);
  });

  /* Confirmação usando as classes POO de reservas-model.js */
  reservationForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (stepPayment.hidden || !pendingItems.length) return;
    paymentError.textContent = "";

    const gName = reservationForm.elements.guestName.value.trim();
    const gDoc = reservationForm.elements.guestDoc.value.trim();
    const gEmail = reservationForm.elements.guestEmail.value.trim();
    const gPhone = reservationForm.elements.phone.value.replace(/\D/g, "");

    if (!gName || !gDoc || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gEmail) || gPhone.length < 10) {
      paymentError.textContent = t("pay.errFields");
      return;
    }

    const method = reservationForm.elements.paymentMethod.value;
    if (method === "card") {
      const digits = cardNum.value.replace(/\D/g, "");
      const m = cardExp.value.match(/^(\d{2})\/(\d{2})$/);
      const now = new Date();
      const month = m ? Number(m[1]) : 0;
      const year = m ? Number(m[2]) : 0;
      const curY = now.getFullYear() % 100;
      const validExp = m && month >= 1 && month <= 12 && (year > curY || (year === curY && month >= now.getMonth() + 1));
      if (digits.length < 13 || digits.length > 19 || !cardName.value.trim() || cardCvv.value.length < 3 || !validExp) {
        paymentError.textContent = t("pay.errCard");
        return;
      }
    }

    const hospede = new Hospede(gName, gDoc, gEmail, gPhone);
    const createdCodes = [];
    let grandTotal = 0;
    let hasPremium = false;

    pendingItems.forEach((item, idx) => {
      const room = ROOMS[item.roomId];
      const code = `HOB-${Date.now().toString().slice(-5)}${idx}`;
      const reserva = FabricaReserva.criar({
        codigo: code,
        hospede,
        entrada: new Date(`${item.checkin}T15:00:00`),
        saida: new Date(`${item.checkout}T12:00:00`),
        roomId: room.id,
        roomName: t(room.nameKey),
        hospedes: item.guests,
        diaria: room.price,
        beneficios: item.beneficios
      });
      gerenciador.adicionar(reserva);
      const calc = reserva.calcularValor();
      grandTotal += calc.valor;
      if (calc.tipo === "premium") hasPremium = true;
      createdCodes.push(reserva.codigo);
    });

    const methodLabel = method === "pix" ? "Pix" : method === "card" ? t("pay.card") : "Boleto";
    const roomNames = pendingItems.map((i) => t(ROOMS[i.roomId].nameKey)).join(", ");

    document.querySelector("#success-receipt").innerHTML = `
      <div class="receipt-row"><span>${t("receipt.code")}</span><strong class="tabular">${createdCodes.join(" · ")}</strong></div>
      <div class="receipt-row"><span>${t("receipt.guest")}</span><strong>${hospede.descrever()}</strong></div>
      <div class="receipt-row"><span>${t("receipt.rooms")}</span><strong>${roomNames}</strong></div>
      <div class="receipt-row"><span>${t("receipt.type")}</span><strong>${hasPremium ? t("type.premium") : t("type.standard")}</strong></div>
      <div class="receipt-row"><span>${t("receipt.method")}</span><strong>${methodLabel}</strong></div>
      <div class="receipt-row" style="border-top:1px solid var(--border);padding-top:8px;margin-top:4px;"><span>${t("receipt.total")}</span><strong class="tabular">${formatMoney(grandTotal)}</strong></div>
    `;

    pendingItems = [];
    renderPendingList();
    setStep("success");
    reservationForm.reset();
    syncPaymentTab();
  });

  /* ---------------- FAQ ACORDEÃO SUAVE ---------------- */
  document.querySelectorAll(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const willOpen = !item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach((other) => {
        other.classList.remove("open");
        other.querySelector(".faq-trigger").setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        item.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------------- FORMULÁRIO DE CONTATO ---------------- */
  const contactForm = document.querySelector("#contact-form");
  const contactFeedback = document.querySelector("#contact-feedback");

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!contactForm.checkValidity()) {
      contactForm.reportValidity();
      return;
    }
    contactFeedback.textContent = t("form.sent");
    contactFeedback.classList.add("is-success");
    contactForm.reset();
    showToast(t("form.sent"));
  });

  /* ---------------- FECHAMENTO UNIVERSAL DE DIÁLOGOS ---------------- */
  const policyDialog = document.querySelector("#policy-dialog");
  document.querySelectorAll("[data-open-policy]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      if (!policyDialog.open) policyDialog.showModal();
      document.body.classList.add("locked");
    });
  });

  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dlg = document.getElementById(btn.dataset.closeDialog);
      if (dlg) dlg.close();
    });
  });

  document.querySelectorAll("dialog").forEach((dlg) => {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener("close", () => {
      if (!document.querySelector("dialog[open]") && !mobileDrawer.classList.contains("is-open")) {
        document.body.classList.remove("locked");
      }
    });
  });

  /* ---------------- BANNER DE COOKIES ---------------- */
  const cookieBanner = document.querySelector("#cookie-banner");
  const cookieKey = "hotel-oblivio-cookie-consent";
  if (!readStorage(cookieKey)) {
    window.setTimeout(() => cookieBanner.classList.add("show"), 900);
  }
  document.querySelector("#accept-cookies").addEventListener("click", () => {
    writeStorage(cookieKey, "accepted");
    cookieBanner.classList.remove("show");
  });
  document.querySelector("#reject-cookies").addEventListener("click", () => {
    writeStorage(cookieKey, "rejected");
    cookieBanner.classList.remove("show");
  });

  /* ---------------- INICIALIZAÇÃO ---------------- */
  applyLanguage(currentLang);
})();
