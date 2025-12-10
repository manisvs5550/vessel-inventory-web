const localDB = new Dexie("VesselInventoryDB");
localDB.version(1).stores({
  items: "++id, name, unit, current, min, vesselId",
  robReports: "++id, date, vesselId, submitted"
});

let currentVessel = "";
let currentUser = null;

// Login
function loginAnonymously() {
  auth.signInAnonymously()
    .then((user) => {
      currentUser = user;
      document.getElementById("loginScreen").style.display = "none";
      document.getElementById("mainApp").style.display = "block";
      loadVessels();
    })
    .catch((err) => alert("Login error: " + err.message));
}

// Dummy vessels – you can replace with real list later
function loadVessels() {
  const select = document.getElementById("vesselSelect");
  const vessels = ["MV Ocean Star", "MV Pacific Dawn", "MV Atlantic Queen", "MV Sea Breeze"];
  vessels.forEach(v => {
    let opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    select.appendChild(opt);
  });
  select.onchange = () => {
    currentVessel = select.value;
    loadInventory();
  };
  select.value = vessels[0];
  currentVessel = vessels[0];
  loadInventory();
}

// Load inventory from IndexedDB (offline)
async function loadInventory() {
  const tbody = document.querySelector("#inventoryTable tbody");
  tbody.innerHTML = "";
  const items = await localDB.items.where({vesselId: currentVessel}).toArray();

  items.forEach(item => {
    const tr = document.createElement("tr");
    let status = "";
    if (item.current < item.min && item.min > 0) {
      status = item.current <= item.min * 0.5 ? "critical-stock" : "low-stock";
    }
    tr.className = status;
    tr.innerHTML = `
      <td>${item.name}</td>
      <td>${item.unit}</td>
      <td>${item.current}</td>
      <td>${item.min || "-"}</td>
      <td>${status ? (status === "critical-stock" ? "CRITICAL" : "LOW") : "OK"}</td>
      <td><button class="btn btn-sm btn-outline-primary" onclick="editItem('${item.id}')">Edit</button></td>
    `;
    tbody.appendChild(tr);
  });
}

// Add sample items (for testing)
async function addSampleItems() {
  await localDB.items.bulkPut([
    {name:"Bleach", unit:"L", current:45, min:20, vesselId: currentVessel},
    {name:"Detergent Powder", unit:"kg", current:8, min:15, vesselId: currentVessel},
    {name:"Hand Soap", unit:"L", current:12, min:10, vesselId: currentVessel},
    {name:"Gloves", unit:"pairs", current:35, min:50, vesselId: currentVessel}
  ]);
  loadInventory();
}

// Open modal to add new item
function openAddItemModal() {
  document.getElementById("modalTitle").textContent = "Add New Item";
  document.getElementById("editId").value = "";
  document.getElementById("itemName").value = "";
  document.getElementById("itemUnit").value = "";
  document.getElementById("itemCurrent").value = "";
  document.getElementById("itemMin").value = "";
  new bootstrap.Modal(document.getElementById('itemModal')).show();
}

// Save item (offline first)
async function saveItem() {
  const id = document.getElementById("editId").value || Date.now().toString();
  const item = {
    id: id,
    name: document.getElementById("itemName").value,
    unit: document.getElementById("itemUnit").value,
    current: parseFloat(document.getElementById("itemCurrent").value || 0),
    min: parseFloat(document.getElementById("itemMin").value || 0),
    vesselId: currentVessel
  };
  await localDB.items.put(item);
  bootstrap.Modal.getInstance(document.getElementById('itemModal')).hide();
  loadInventory();
}

// Sync everything to Firebase when online
async function syncAllData() {
  if (!navigator.onLine) { alert("No internet – will sync next time"); return; }
  alert("Syncing…");
  const items = await localDB.items.where({vesselId: currentVessel}).toArray();
  const batch = db.batch();
  items.forEach(item => {
    const ref = db.collection("vessels").doc(currentVessel).collection("items").doc(item.id);
    batch.set(ref, item, {merge:true});
  });
  await batch.commit();
  alert("All data synced successfully!");
}

// Create ROB report (simple version)
function createROBReport() {
  const date = new Date().toISOString().slice(0,10);
  const report = {
    id: Date.now().toString(),
    date: date,
    vesselId: currentVessel,
    submitted: false
  };
  localDB.robReports.put(report);
  alert("ROB Report created for " + date + "\nOpen the app when online to sync.");
}

// Edit item (you can expand this later)
function editItem(id) {
  localDB.items.get(id).then(item => {
    document.getElementById("modalTitle").textContent = "Edit Item";
    document.getElementById("editId").value = item.id;
    document.getElementById("itemName").value = item.name;
    document.getElementById("itemUnit").value = item.unit;
    document.getElementById("itemCurrent").value = item.current;
    document.getElementById("itemMin").value = item.min;
    new bootstrap.Modal(document.getElementById('itemModal')).show();
  });
}