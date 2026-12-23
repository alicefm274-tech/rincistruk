const items = [{ name: "", category: "Lainnya", qty: 1, price: 0 }];

const rows = document.querySelector("#itemRows");
const subtotalEl = document.querySelector("#subtotal");
const taxAmountEl = document.querySelector("#taxAmount");
const grandTotalEl = document.querySelector("#grandTotal");
const taxToggle = document.querySelector("#taxToggle");
const toast = document.querySelector("#toast");

const rupiah = (value) => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
}).format(value).replace("Rp", "Rp ");

function renderRows() {
  rows.innerHTML = "";
  items.forEach((item, index) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="line-number">${index + 1}</td>
      <td><input class="item-name" aria-label="Nama barang" value="${escapeHtml(item.name)}" placeholder=""></td>
      <td>
        <select class="item-category" aria-label="Kategori">
          ${["Lainnya", "Makanan", "Minuman", "Transport", "Belanja"].map(category =>
            `<option${item.category === category ? " selected" : ""}>${category}</option>`
          ).join("")}
        </select>
      </td>
      <td><input class="item-qty" aria-label="Jumlah" type="number" min="1" value="${item.qty}"></td>
      <td><input class="item-price" aria-label="Harga" type="number" min="0" value="${item.price}"></td>
      <td>
        <div class="amount-cell">
          <span>${rupiah(item.qty * item.price)}</span>
          <button class="remove-item" type="button" aria-label="Hapus item" ${items.length === 1 ? "disabled" : ""}>×</button>
        </div>
      </td>
    `;

    tr.querySelector(".item-name").addEventListener("input", (event) => {
      items[index].name = event.target.value;
    });
    tr.querySelector(".item-category").addEventListener("change", (event) => {
      items[index].category = event.target.value;
    });
    tr.querySelector(".item-qty").addEventListener("input", (event) => {
      items[index].qty = Math.max(1, Number(event.target.value) || 1);
      renderRows();
      calculateTotals();
    });
    tr.querySelector(".item-price").addEventListener("input", (event) => {
      items[index].price = Math.max(0, Number(event.target.value) || 0);
      renderRows();
      calculateTotals();
    });
    tr.querySelector(".remove-item").addEventListener("click", () => {
      items.splice(index, 1);
      if (!items.length) items.push({ name: "", category: "Lainnya", qty: 1, price: 0 });
      renderRows();
      calculateTotals();
    });
    rows.appendChild(tr);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function calculateTotals() {
  const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
  const tax = taxToggle.checked ? subtotal * 0.11 : 0;
  subtotalEl.textContent = rupiah(subtotal);
  taxAmountEl.textContent = rupiah(tax);
  grandTotalEl.textContent = rupiah(subtotal + tax);
}

function addItem() {
  items.push({ name: "", category: "Lainnya", qty: 1, price: 0 });
  renderRows();
  calculateTotals();
  rows.lastElementChild?.querySelector(".item-name")?.focus();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function getShareText() {
  const store = document.querySelector("#storeName").value.trim() || "-";
  const date = document.querySelector("#receiptDate").value.trim();
  const lines = items.map((item, index) =>
    `${index + 1}. ${item.name || "Barang"} x${item.qty} - ${rupiah(item.qty * item.price)}`
  );
  return `Rinci Struk\nToko: ${store}\nTanggal: ${date}\n\n${lines.join("\n")}\n\nSubtotal: ${subtotalEl.textContent}\nPPN: ${taxAmountEl.textContent}\nTotal: ${grandTotalEl.textContent}`;
}

document.querySelector("#addItem").addEventListener("click", addItem);
document.querySelector("#floatingAdd").addEventListener("click", addItem);
taxToggle.addEventListener("change", calculateTotals);

document.querySelector("#receiptInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const preview = document.querySelector("#receiptPreview");
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  document.querySelector("#uploadCopy").hidden = true;
  document.querySelector("#uploadBox").classList.add("has-image");
  document.querySelector("#otherReceipt").textContent = "Ganti Foto Struk";
});

document.querySelector("#otherReceipt").addEventListener("click", () => {
  document.querySelector("#receiptInput").click();
});

document.querySelector("#shareText").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(getShareText());
    showToast("Teks berhasil disalin");
  } catch {
    showToast("Gagal menyalin teks");
  }
});

document.querySelector("#copyCsv").addEventListener("click", async () => {
  const csv = [
    ["Barang", "Kategori", "Qty", "Harga", "Jumlah"].join(","),
    ...items.map(item => [
      `"${item.name.replaceAll('"', '""')}"`,
      item.category,
      item.qty,
      item.price,
      item.qty * item.price
    ].join(","))
  ].join("\n");
  try {
    await navigator.clipboard.writeText(csv);
    showToast("CSV berhasil disalin");
  } catch {
    showToast("Gagal menyalin CSV");
  }
});

document.querySelector("#saveReceipt").addEventListener("click", () => {
  const saved = {
    store: document.querySelector("#storeName").value,
    date: document.querySelector("#receiptDate").value,
    time: document.querySelector("#receiptTime").value,
    payer: document.querySelector("#payer").value,
    items,
    tax: taxToggle.checked,
    total: grandTotalEl.textContent
  };
  const history = JSON.parse(localStorage.getItem("rinciStrukHistory") || "[]");
  history.unshift(saved);
  localStorage.setItem("rinciStrukHistory", JSON.stringify(history.slice(0, 20)));
  showToast("Rincian disimpan ke Rekap");
});

document.querySelector("#splitBill").addEventListener("click", () => {
  document.querySelector("#splitDialog").showModal();
  calculateSplit();
});

function calculateSplit() {
  const people = Math.max(1, Number(document.querySelector("#peopleCount").value) || 1);
  const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
  const total = subtotal + (taxToggle.checked ? subtotal * 0.11 : 0);
  document.querySelector("#splitResult").textContent = `${rupiah(Math.ceil(total / people))} per orang`;
}

document.querySelector("#peopleCount").addEventListener("input", calculateSplit);
document.querySelector("#calculateSplit").addEventListener("click", calculateSplit);

renderRows();
calculateTotals();
