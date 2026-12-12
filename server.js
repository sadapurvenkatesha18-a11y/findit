const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const FILE = path.join(__dirname, "items.json");

app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

function readItems() {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch (error) {
    return [];
  }
}

function writeItems(items) {
  fs.writeFileSync(FILE, JSON.stringify(items, null, 2));
}

// 1. Get all items
app.get("/api/items", (req, res) => {
  res.json(readItems());
});

// 2. Add a new item
app.post("/api/items", (req, res) => {
  const { type, title, description, place, contact, photo } = req.body;

  if (!title || !place || !contact) {
    return res.status(400).json({ error: "Title, place and contact are required" });
  }

  const newItem = {
    id: Date.now(),
    returned: false,
    type: type === "Found" ? "Found" : "Lost",
    title,
    description: description || "",
    place,
    contact,
    photo: photo || ""
  };

  const items = readItems();
  items.unshift(newItem);
  writeItems(items);
  res.json(newItem);
});

// 3. Mark returned / undo
app.patch("/api/items/:id/returned", (req, res) => {
  const items = readItems();
  const item = items.find(i => i.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "Item not found" });

  item.returned = !item.returned;
  writeItems(items);
  res.json(item);
});

// 4. Delete an item
app.delete("/api/items/:id", (req, res) => {
  const items = readItems().filter(i => i.id !== Number(req.params.id));
  writeItems(items);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("FindIt running on port " + PORT);
});