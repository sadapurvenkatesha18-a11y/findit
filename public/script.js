const form = document.getElementById("item-form");
const itemsDiv = document.getElementById("items");
const searchBox = document.getElementById("search");
const filterButtons = document.querySelectorAll(".filter");
const photoInput = document.getElementById("photo");
const preview = document.getElementById("preview");

let items = [];
let currentFilter = "All";
let currentPhoto = "";

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Shrinks a photo to a small JPEG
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

// Load all items from the server
async function loadItems() {
  try {
    const response = await fetch("/api/items");
    items = await response.json();
    showItems();
  } catch (error) {
    itemsDiv.innerHTML = "<p class='empty'>Could not reach the server.</p>";
  }
}

function showItems() {
  const searchText = searchBox.value.toLowerCase();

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

    itemsDiv.innerHTML = visible.map((item, index) => `
    <div class="card ${item.returned ? "returned" : ""}" style="animation-delay: ${index * 0.08}s">
      ${item.photo ? `<img class="item-photo" src="${item.photo}" alt="Item photo">` : ""}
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
}

// Post an item to the server
form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const newItem = {
    type: document.getElementById("type").value,
    title: document.getElementById("title").value,
    description: document.getElementById("description").value,
    place: document.getElementById("place").value,
    contact: document.getElementById("contact").value,
    photo: currentPhoto
  };

  try {
    const response = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem)
    });

    if (!response.ok) {
      const data = await response.json();
      alert(data.error || "Could not post the item");
      return;
    }

    form.reset();
    currentPhoto = "";
    preview.style.display = "none";
    preview.src = "";
    loadItems();
  } catch (error) {
    alert("Could not reach the server. Is it running?");
  }
});

searchBox.addEventListener("input", showItems);

filterButtons.forEach(button => {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;
    filterButtons.forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    showItems();
  });
});

// Return / Delete buttons call the server
itemsDiv.addEventListener("click", async function (event) {
  const id = Number(event.target.dataset.id);
  if (!id) return;

  try {
    if (event.target.classList.contains("delete-btn")) {
      if (!confirm("Delete this item?")) return;
      await fetch("/api/items/" + id, { method: "DELETE" });
    } else if (event.target.classList.contains("return-btn")) {
      await fetch("/api/items/" + id + "/returned", { method: "PATCH" });
    }
    loadItems();
  } catch (error) {
    alert("Could not reach the server. Is it running?");
  }
});

loadItems();