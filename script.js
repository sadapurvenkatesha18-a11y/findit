const photoInput = document.getElementById("photo");
const preview = document.getElementById("preview");
let currentPhoto = "";
const form = document.getElementById("item-form");
const itemsDiv = document.getElementById("items");
const searchBox = document.getElementById("search");
const filterButtons = document.querySelectorAll(".filter");

let items = JSON.parse(localStorage.getItem("findit-items")) || [];
items.forEach((item, index) => {
  if (!item.id) item.id = Date.now() + index;
});

function saveItems() {
  try {
    localStorage.setItem("findit-items", JSON.stringify(items));
  } catch (error) {
    alert("Storage is full. Delete some items and try again.");
  }
}

let currentFilter = "All";

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
// Shrinks a photo to a small JPEG so it fits in storage
function resizeImage(file, maxWidth, callback) {
  const reader = new FileReader();
  reader.onload = function () {
    const img = new Image();
    img.onload = function () {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL("image/jpeg", 0.7));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

photoInput.addEventListener("change", function () {
  const file = photoInput.files[0];
  if (!file) return;

  resizeImage(file, 400, function (dataUrl) {
    currentPhoto = dataUrl;
    preview.src = dataUrl;
    preview.style.display = "block";
  });
});

function showItems() {
  const searchText = searchBox.value.toLowerCase();

  // Keep only items that match the filter AND the search text
  const visible = items.filter(item => {
    const matchesType = currentFilter === "All" || item.type === currentFilter;
    const matchesSearch =
      item.title.toLowerCase().includes(searchText) ||
      item.description.toLowerCase().includes(searchText) ||
      item.place.toLowerCase().includes(searchText);
    return matchesType && matchesSearch;
  });

  if (visible.length === 0) {
    itemsDiv.innerHTML = "<p class='empty'>No items found.</p>";
    return;
  }

  itemsDiv.innerHTML = visible.map(item => `
    <div class="card">
        <div class="card ${item.returned ? "returned" : ""}">
      ${item.photo ? `<img class="item-photo" src="${item.photo}" alt="Item photo">` : ""}
      <span class="tag ${item.type.toLowerCase()}">${item.type}</span>
      <span class="tag ${item.type.toLowerCase()}">${item.type}</span>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.description)}</p>
      <p>📍 ${escapeHTML(item.place)}</p>
      <p>📞 ${escapeHTML(item.contact)}</p>
    </div>
  `).join("");
}

// Posting a new item
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const newItem = {
    id: Date.now(),
    returned: false, 
      photo: currentPhoto,
    type: document.getElementById("type").value,
    title: document.getElementById("title").value,
    description: document.getElementById("description").value,
    place: document.getElementById("place").value,
    contact: document.getElementById("contact").value
  };

  items.unshift(newItem);
  saveItems();
  showItems();
  form.reset();
    form.reset();
  currentPhoto = "";               // ← ADD
  preview.style.display = "none";  // ← ADD
  preview.src = "";                // ← ADD
});

// Search: runs every time you type a letter
searchBox.addEventListener("input", showItems);

// Filter buttons
filterButtons.forEach(button => {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;

    filterButtons.forEach(b => b.classList.remove("active"));
    button.classList.add("active");

    showItems();
  });
});
itemsDiv.addEventListener("click", function (event) {
  const id = Number(event.target.dataset.id);
  if (!id) return;

  if (event.target.classList.contains("delete-btn")) {
    if (!confirm("Delete this item?")) return;
    items = items.filter(item => item.id !== id);
  } else if (event.target.classList.contains("return-btn")) {
    const item = items.find(item => item.id === id);
    item.returned = !item.returned;
  }

  saveItems();
  showItems();
});

showItems();
  itemsDiv.innerHTML = visible.map(item => `
    <div class="card ${item.returned ? "returned" : ""}">
      <span class="tag ${item.type.toLowerCase()}">${item.type}</span>
      ${item.returned ? "<span class='tag done'>Returned ✔</span>" : ""}
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.description)}</p>
      <p>📍 ${escapeHTML(item.place)}</p>
      <p>📞 ${escapeHTML(item.contact)}</p>
      <div class="card-actions">
        <button class="return-btn" data-id="${item.id}">
          ${item.returned ? "Undo" : "Mark as returned"}
        </button>
        <button class="delete-btn" data-id="${item.id}">Delete</button>
      </div>
    </div>
  `).join("");