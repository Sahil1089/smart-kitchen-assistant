
const API_BASE = 'http://127.0.0.1:3001'; // according to backend uses port
const LOOKUP = API_BASE + '/api/lookup/barcode';
const GROCERIES = API_BASE + '/api/groceries';
const SAFETY = API_BASE + '/api/safety/';

const readerEl = document.getElementById('reader');
const scanMsg = document.getElementById('scanMsg');
const startBarcodeBtn = document.getElementById('startBarcode');
const stopBarcodeBtn = document.getElementById('stopBarcode');
const startQRBtn = document.getElementById('startQR');
const stopQRBtn = document.getElementById('stopQR');
const imgInput = document.getElementById('imageInput');
const scanImageBtn = document.getElementById('scanImageBtn');

let quaggaRunning = false;
let html5QrScanner = null;

// load products
async function loadProducts(){
  const res = await fetch(GROCERIES);
  const arr = await res.json();
  const cont = document.getElementById('productsList');
  cont.innerHTML = '';
  arr.forEach(it=>{
    const daysLeft = Math.ceil((new Date(it.expiryDate) - new Date())/(24*60*60*1000));
    const status = daysLeft <=0 ? `<span class="badge bg-danger badge-status">Expired</span>` : daysLeft<=2 ? `<span class="badge bg-warning text-dark badge-status">${daysLeft}d</span>` : `<span class="badge bg-success badge-status">${daysLeft}d</span>`;
    const el = document.createElement('div');
    el.className = 'item-card p-3 mb-3';
    el.innerHTML = `
      <div class="d-flex justify-content-between align-items-start">
        <div>
          <div class="item-title">${it.name}</div>
          <small class="text-muted">Storage: ${it.storage} | Shelf life: ${it.typicalShelfLifeDays} days</small>
        </div>
        <div>${status}</div>
      </div>
      <div class="mt-3 d-flex gap-2">
        <button class="btn btn-success btn-sm predict" data-id="${it._id}">Predict</button>
        <button class="btn btn-warning btn-sm safety" data-name="${encodeURIComponent(it.name)}">Safety Info</button>
        <button class="btn btn-outline-primary btn-sm subscribe" data-id="${it._id}">Subscribe (email)</button>
      </div>
      <div class="mt-2 out"></div>
    `;
    cont.appendChild(el);
  });
  attachProductListeners();
}

function attachProductListeners(){
  document.querySelectorAll('.predict').forEach(b=>b.onclick=async e=>{
    const id = e.target.dataset.id;
    const out = e.target.closest('.item-card').querySelector('.out');
    const list = await (await fetch(GROCERIES)).json();
    const item = list.find(x=>x._id===id);
    const resp = await fetch(GROCERIES + '/predict', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ item }) });
    const data = await resp.json();
    out.innerText = JSON.stringify(data);
  });

  document.querySelectorAll('.safety').forEach(b=>b.onclick=async e=>{
    const name = decodeURIComponent(e.target.dataset.name).toLowerCase();
    const r = await fetch(SAFETY + encodeURIComponent(name));
    const d = await r.json();
    if (d.error) alert('No safety info');
    else alert('Side effects:\n' + d.sideEffects.join('\n') + '\n\nRemedies:\n' + d.remedies.join('\n'));
  });

  document.querySelectorAll('.subscribe').forEach(b=>b.onclick=async e=>{
    const id = e.target.dataset.id;
    const email = prompt('Enter email to receive alerts for this product:');
    if (!email) return;
    await fetch(GROCERIES + '/subscribe', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ groceryId: id, email }) });
    alert('Subscribed for email alerts');
  });
}

// Manual add
// document.getElementById('addManual').onclick = async ()=>{
//   const name = document.getElementById('name').value || 'Unknown';
//   const typical = parseInt(document.getElementById('typical').value||7,10);
//   const storage = document.getElementById('storage').value;
//   const email = document.getElementById('email').value || null;
//   await fetch(GROCERIES, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ name, purchaseDate: new Date().toISOString(), typicalShelfLifeDays: typical, storage, userEmail: email }) });
//   loadProducts();
// };
document.getElementById("addManual").addEventListener("click", async () => {
    console.log("ADD BUTTON CLICKED ✅");

    const name = document.getElementById("name").value.trim();
    const info = document.getElementById("info").value.trim();
    const shelf = document.getElementById("typical").value;
    const storage = document.getElementById("storage").value;
    const email = document.getElementById("email").value;

    if (!name) return alert("Enter product name");
    if (!info) return alert("please don't remove grocery info");

    const data = {

        name: name,
        info:info,
        purchaseDate: new Date().toISOString(),
        typicalShelfLifeDays: shelf || 7,
        storage: storage,
        userEmail: email || null
    };

    console.log("Sending to backend:", data);

    try {
        const response = await fetch("http://127.0.0.1:3001/api/groceries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        console.log("Server response:", result);

        alert("✅ Item added successfully!");
        // fetch('http://localhost:3001/api/products',{
        //   method:"POST",
        //   headers: { "Content-Type": "application/json" },
        //   body:JSON.stringify(result)
        // })
        loadProducts(); // refresh list

    } catch (err) {
        console.error("ADD ERROR ❌", err);
        alert("Failed to add item. Is backend running?");
    }
});


// Barcode via Quagga (EAN/UPC)
startBarcodeBtn.onclick = () => {
  if (quaggaRunning) return;
  Quagga.init({
    inputStream: { name: "Live", type: "LiveStream", target: readerEl },
    decoder: { readers: ["ean_reader","ean_8_reader","upc_reader","code_128_reader"] }
  }, function(err) {
    if (err) { console.error(err); scanMsg.innerText = 'Quagga init failed'; return; }
    Quagga.start(); quaggaRunning = true;
    scanMsg.innerText = 'Scanning barcodes...';
  });

  Quagga.onDetected(async result => {
    const code = result.codeResult.code;
    scanMsg.innerText = 'Scanned code: ' + code;
    await handleScannedData(code);
    Quagga.stop(); quaggaRunning=false;
    scanMsg.innerText = 'Scan complete';
  });
};
stopBarcodeBtn.onclick = ()=>{ if(quaggaRunning){ Quagga.stop(); quaggaRunning=false; scanMsg.innerText='Barcode stopped'; } };

// QR using html5-qrcode
startQRBtn.onclick = async ()=>{
  if (html5QrScanner) return;
  html5QrScanner = new Html5Qrcode("reader");
  try {
    await html5QrScanner.start({ facingMode: "environment" }, { fps: 10, qrbox: 250 }, async (decodedText) => {
      scanMsg.innerText = 'QR: ' + decodedText;
      await handleScannedData(decodedText);
      await html5QrScanner.stop();
      html5QrScanner = null;
    });
  } catch(e) {
    console.error(e);
    scanMsg.innerText = 'QR init failed';
  }
};
stopQRBtn.onclick = async ()=>{
  if (html5QrScanner) { await html5QrScanner.stop(); html5QrScanner=null; scanMsg.innerText='QR stopped'; }
};

// handle scanned data: try lookup, fallback to set name field
async function handleScannedData(text){
  try {
    const parsed = JSON.parse(text);
    if (parsed.name) {
      document.getElementById('name').value = parsed.name;
      if (parsed.typical) document.getElementById('typical').value = parsed.typical;
      if (parsed.storage) document.getElementById('storage').value = parsed.storage;
      scanMsg.innerText = 'Parsed JSON from QR, fields filled';
      return;
    }
  } catch(e) {}

  try {
    const r = await fetch(LOOKUP + '/' + encodeURIComponent(text));
    if (!r.ok) throw new Error('lookup failed');
    const j = await r.json();
    const data = j.data || j;
    document.getElementById('name').value = data.name || text;
    if (data.typicalShelfLifeDays) document.getElementById('typical').value = data.typicalShelfLifeDays;
    scanMsg.innerText = 'Lookup success: ' + (data.name || text);
    await fetch(GROCERIES, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ name: data.name||text, purchaseDate: new Date().toISOString(), typicalShelfLifeDays: data.typicalShelfLifeDays||7, storage: 'fridge' }) });
    loadProducts();
  } catch(err) {
    console.warn('lookup failed', err);
    scanMsg.innerText = 'Lookup failed — filled name for manual review';
    document.getElementById('name').value = text;
  }
}

// Image OCR scan (call ML service)
scanImageBtn.onclick = async ()=>{
  const file = imgInput.files[0];
  if (!file) { alert('Choose an image'); return; }
  scanMsg.innerText = 'Uploading image for OCR...';
  const fd = new FormData();
  fd.append('image', file);
  try {
    const r = await fetch('http://127.0.0.1:5000/scan', { method:'POST', body: fd });
    const j = await r.json();
    document.getElementById('info').value = j.name || '';
    if (j.expiry && j.expiry !== 'Not found') {
      const expiryDate = new Date(j.expiry);
      if (!isNaN(expiryDate)) {
        const diffDays = Math.ceil((expiryDate - new Date())/(24*60*60*1000));
        document.getElementById('typical').value = Math.max(1, diffDays);
      }
    }
    scanMsg.innerText = 'OCR OK — fields filled, review and add';
  } catch(e) {
    console.error(e);
    scanMsg.innerText = 'OCR failed';
  }
};

loadProducts();
async function loadProducts() {
    const res = await fetch("http://127.0.0.1:3001/api/groceries");
    const data = await res.json();
    renderProducts(data);
};
function renderProducts(items) {
    const box = document.getElementById("productsList");
    if (!items.length) {
        box.innerHTML = "<p>No groceries added</p>";
        return;
    }

   

    box.innerHTML = items.map(item => `
        <div style="border-bottom:1px solid #ddd;padding:8px">
            <b>Name: </b> ${item.name}<br>
            <b>Purchase Date : </b>${new Date(item.purchaseDate).toLocaleDateString('en-IN')}<br>
            <b>Expiry Date : </b>${new Date(item.expiryDate).toLocaleDateString('en-IN')}<br>
            <b>Food Type : </b>${item.foodType}<br>
            <b>User Email : </b>${item.userEmail}<br>
            <b>Storage : </b>${item.storage}<br>
            <b>Shelf life :</b> ${item.typicalShelfLifeDays} days<br>
            <b>Added : </b>${new Date(item.purchaseDate).toLocaleDateString('en-IN')}
        </div>
    `).join("");
};
async function scanImage() {
 
  const file = document.getElementById("imageFile").files[0];
  if (!file) return alert("Select image");

  const form = new FormData();
  form.append("image", file);
  // console.log(form);

  const res = await fetch("http://127.0.0.1:3001/api/image/scan", {
    method: "POST",
    body: form
  });

  const data = await res.json();
  console.log(data);

  // alert("Detected: " + (data.labels[0] || "Unknown"));
  // document.getElementById("itemName").value = data.labels[0] || "Unknown";
};

document.getElementById('scanImage').addEventListener('click',async function (e) {
  e.preventDefault();
  console.log("hello");
  await scanImage();
  
})
// let chart;

// async function loadDashboard() {
//   const res = await fetch("http://127.0.0.1:3001/api/products");
//   const products = await res.json();

//   buildChart(products);
//   buildCalendar(products);
// }

// function buildChart(products) {
//   const map = {};
//   products.forEach(p => map[p.name] = (map[p.name] || 0) + 1);

//   const labels = Object.keys(map);
//   const values = Object.values(map);

//   const ctx = document.getElementById("expiryChart").getContext("2d");

//   if (chart) chart.destroy();

//   chart = new Chart(ctx, {
//     type: "doughnut",
//     data: {
//       labels,
//       datasets: [{
//         data: values,
//         backgroundColor: ["#ff6384","#36a2eb","#ffce56","#8bc34a","#ff9800"]
//       }]
//     },
//     options: { responsive: true }
//   });
// }

// function buildCalendar(products) {
//   const events = products.map(p => ({
//     title: p.name,
//     date: p.expiryDate
//   }));

//   const calendarEl = document.getElementById("calendar");
//   calendarEl.innerHTML = "";

//   const cal = new FullCalendar.Calendar(calendarEl, {
//     initialView: "dayGridMonth",
//     events
//   });

//   cal.render();
// }

// loadDashboard();

// ========================
// FIXED ANALYTICS & CALENDAR
// ========================

let chart = null;
let calendarInstance = null;

async function loadDashboard() {
  try {
    const res = await fetch("http://127.0.0.1:3001/api/groceries");
    const products = await res.json();
    buildChart(products);
    buildCalendar(products);
  } catch (err) {
    console.error("Dashboard load error:", err);
  }
}

function buildChart(products) {

  const today = new Date();
  let expired = 0, expiring = 0, fresh = 0;

  products.forEach(p => {
    const expiry = new Date(p.expiryDate);
    const diff = Math.ceil((expiry - today) / (24 * 60 * 60 * 1000));

    if (diff < 0) expired++;
    else if (diff <= 2) expiring++;
    else fresh++;
  });

  const ctx = document.getElementById("expiryChart").getContext("2d");

  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Expired", "Expiring Soon", "Fresh"],
      datasets: [{
        data: [expired, expiring, fresh],
        backgroundColor: ["#ff4d4d", "#ffc107", "#4cd964"]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "white" } }
      }
    }
  });
}

function buildCalendar(products) {

  const events = products.map(p => ({
    title: p.name,
    start: p.expiryDate,
    color: "#ff5c5c"
  }));

  const calendarEl = document.getElementById("calendar");

  if (calendarInstance) {
    calendarInstance.destroy(); // Remove old one cleanly
  }

  calendarInstance = new FullCalendar.Calendar(calendarEl, {
    initialView: "dayGridMonth",
    height: "auto",
    events,
    headerToolbar: {
      left: "prev,next today",
      center: "title",
      right: ""
    }
  });

  calendarInstance.render();
}

// ========================
// RELOAD DASHBOARD WHEN DATA CHANGES
// ========================
const oldLoadProducts = loadProducts;

loadProducts = async function () {
  await oldLoadProducts();
  loadDashboard();
};

// Initial load
loadDashboard();



