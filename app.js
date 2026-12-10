const STORAGE_KEY = "nano_system_barberia_la_paz_v1";

// Elementos del DOM
const datePicker = document.getElementById("datePicker");
const btnPrevDay = document.getElementById("btnPrevDay");
const btnNextDay = document.getElementById("btnNextDay");
const btnToday = document.getElementById("btnToday");
const selectedDateLabel = document.getElementById("selectedDateLabel");

const dayTotalEl = document.getElementById("dayTotal");
const dayCashEl = document.getElementById("dayCash");
const dayTransferEl = document.getElementById("dayTransfer");
const dayCountEl = document.getElementById("dayCount");

const monthNameTitleEl = document.getElementById("monthNameTitle");
const monthTotalEl = document.getElementById("monthTotal");
const monthCashEl = document.getElementById("monthCash");
const monthTransferEl = document.getElementById("monthTransfer");
const monthCountEl = document.getElementById("monthCount");

const paymentForm = document.getElementById("paymentForm");
const amountInput = document.getElementById("amountInput");
const noteInput = document.getElementById("noteInput");
const transactionsList = document.getElementById("transactionsList");
const listBadge = document.getElementById("listBadge");

const btnExport = document.getElementById("btnExport");
const importFile = document.getElementById("importFile");
const btnInstall = document.getElementById("btnInstall");

// Obtener fecha local actual en formato YYYY-MM-DD (evita desfases horarios UTC)
function getTodayLocalString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Obtener hora local actual en formato HH:MM
function getCurrentTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

// Formatear dinero en pesos argentinos sin decimales innecesarios
function formatMoney(value) {
  return "$" + Number(value).toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

// Leer y guardar en localStorage
function getRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Error leyendo almacenamiento:", e);
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// Formatear etiqueta legible de fecha
function updateDateLabels(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const dateObj = new Date(year, month - 1, day);

  const dayFormatted = dateObj.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "short"
  });
  selectedDateLabel.textContent = dayFormatted;

  const monthFormatted = dateObj.toLocaleDateString("es-AR", {
    month: "long",
    year: "numeric"
  });
  monthNameTitleEl.textContent = monthFormatted;
}

// Renderizar toda la pantalla según la fecha elegida en el calendario
function render() {
  const selectedDate = datePicker.value || getTodayLocalString();
  const selectedYearMonth = selectedDate.slice(0, 7); // "YYYY-MM"
  updateDateLabels(selectedDate);

  const allRecords = getRecords();

  // Totales del DÍA
  let dayCash = 0;
  let dayTransfer = 0;
  const dayRecords = [];

  // Totales del MES
  let monthCash = 0;
  let monthTransfer = 0;
  let monthCount = 0;

  allRecords.forEach((item) => {
    const amount = Number(item.amount) || 0;

    // Si pertenece al mes y año seleccionados
    if (item.date && item.date.startsWith(selectedYearMonth)) {
      monthCount++;
      if (item.method === "efectivo") {
        monthCash += amount;
      } else {
        monthTransfer += amount;
      }
    }

    // Si pertenece al día exacto seleccionado
    if (item.date === selectedDate) {
      dayRecords.push(item);
      if (item.method === "efectivo") {
        dayCash += amount;
      } else {
        dayTransfer += amount;
      }
    }
  });

  // Actualizar tarjetas del Día
  const dayTotal = dayCash + dayTransfer;
  dayTotalEl.textContent = formatMoney(dayTotal);
  dayCashEl.textContent = formatMoney(dayCash);
  dayTransferEl.textContent = formatMoney(dayTransfer);
  dayCountEl.textContent = `${dayRecords.length} ${dayRecords.length === 1 ? "corte registrado" : "cortes registrados"}`;

  // Actualizar tarjeta del Mes
  const monthTotal = monthCash + monthTransfer;
  monthTotalEl.textContent = formatMoney(monthTotal);
  monthCashEl.textContent = formatMoney(monthCash);
  monthTransferEl.textContent = formatMoney(monthTransfer);
  monthCountEl.textContent = monthCount;

  // Renderizar listado de movimientos del día (más recientes arriba)
  listBadge.textContent = `${dayRecords.length} ${dayRecords.length === 1 ? "registro" : "registros"}`;
  transactionsList.innerHTML = "";

  if (dayRecords.length === 0) {
    transactionsList.innerHTML = `<li class="empty-msg">No hay ingresos cargados en esta fecha.</li>`;
    return;
  }

  dayRecords.slice().reverse().forEach((tx) => {
    const li = document.createElement("li");
    li.className = `tx-item ${tx.method}`;

    const methodText = tx.method === "efectivo" ? "💵 Efectivo" : "📲 Transferencia";
    const noteText = tx.note ? tx.note : "Corte / Servicio";

    li.innerHTML = `
      <div class="tx-info">
        <div class="tx-top">
          <span class="tx-time">🕒 ${tx.time} hs</span>
          <span class="tx-method-tag ${tx.method}">${methodText}</span>
        </div>
        <span class="tx-note">${escapeHtml(noteText)}</span>
      </div>
      <div class="tx-right">
        <span class="tx-amount">${formatMoney(tx.amount)}</span>
        <button class="btn-delete" type="button" title="Eliminar registro" data-id="${tx.id}">✕</button>
      </div>
    `;
    transactionsList.appendChild(li);
  });
}

// Evitar inyección de HTML en notas
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Cambiar día sumando o restando días
function shiftDay(offset) {
  const [year, month, day] = datePicker.value.split("-").map(Number);
  const d = new Date(year, month - 1, day + offset);
  const newYear = d.getFullYear();
  const newMonth = String(d.getMonth() + 1).padStart(2, "0");
  const newDay = String(d.getDate()).padStart(2, "0");
  datePicker.value = `${newYear}-${newMonth}-${newDay}`;
  render();
}

// Evento: Cargar nuevo cobro
paymentForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const amount = parseFloat(amountInput.value);
  if (isNaN(amount) || amount <= 0) return;

  const method = document.querySelector('input[name="paymentMethod"]:checked').value;
  const note = noteInput.value.trim();
  const selectedDate = datePicker.value || getTodayLocalString();

  const newRecord = {
    id: Date.now(),
    date: selectedDate,
    time: getCurrentTimeString(),
    amount: amount,
    method: method,
    note: note
  };

  const records = getRecords();
  records.push(newRecord);
  saveRecords(records);

  amountInput.value = "";
  noteInput.value = "";
  render();
});

// Evento: Eliminar un registro
transactionsList.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-delete");
  if (!btn) return;

  const id = Number(btn.dataset.id);
  if (confirm("¿Seguro que querés borrar este ingreso?")) {
    const records = getRecords().filter((item) => item.id !== id);
    saveRecords(records);
    render();
  }
});

// Eventos del calendario
datePicker.addEventListener("change", render);
btnPrevDay.addEventListener("click", () => shiftDay(-1));
btnNextDay.addEventListener("click", () => shiftDay(1));
btnToday.addEventListener("click", () => {
  datePicker.value = getTodayLocalString();
  render();
});

// Exportar respaldo JSON
btnExport.addEventListener("click", () => {
  const data = JSON.stringify(getRecords(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `respaldo-barberia-la-paz-${getTodayLocalString()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// Importar respaldo JSON
importFile.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      if (Array.isArray(imported)) {
        if (confirm(`Se encontraron ${imported.length} registros. ¿Querés reemplazar los datos actuales por este respaldo?`)) {
          saveRecords(imported);
          render();
          alert("Respaldo restaurado correctamente.");
        }
      } else {
        alert("El archivo seleccionado no es válido.");
      }
    } catch {
      alert("Error al leer el archivo de respaldo.");
    }
    importFile.value = "";
  };
  reader.readAsText(file);
});

/// --- Instalación PWA (Android/PC y guía automática para iPhone) ---
let deferredPrompt = null;
const iosModal = document.getElementById("iosModal");
const btnCloseIosModal = document.getElementById("btnCloseIosModal");
const btnOkIosModal = document.getElementById("btnOkIosModal");

const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
const isInStandaloneMode =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

// Si es iPhone y todavía no la agregó a la pantalla de inicio, mostrar botón
if (isIos && !isInStandaloneMode) {
  btnInstall.textContent = "📲 Instalar en iPhone";
  btnInstall.classList.remove("hidden");
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  btnInstall.textContent = "📲 Instalar App";
  btnInstall.classList.remove("hidden");
});

btnInstall.addEventListener("click", async () => {
  if (isIos && !isInStandaloneMode) {
    iosModal.classList.remove("hidden");
    return;
  }

  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if (outcome === "accepted") {
    btnInstall.classList.add("hidden");
  }
  deferredPrompt = null;
});

if (btnCloseIosModal) {
  btnCloseIosModal.addEventListener("click", () => iosModal.classList.add("hidden"));
}
if (btnOkIosModal) {
  btnOkIosModal.addEventListener("click", () => iosModal.classList.add("hidden"));
}

window.addEventListener("appinstalled", () => {
  btnInstall.classList.add("hidden");
  deferredPrompt = null;
});

// Registrar Service Worker para modo Offline
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.log("Error registrando Service Worker:", err);
    });
  });
}

// Inicializar app en la fecha de hoy
datePicker.value = getTodayLocalString();
render();