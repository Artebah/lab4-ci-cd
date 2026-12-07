const express = require("express");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yaml");
const path = require("path");
const fs = require("node:fs");
const { Item } = require("./db");

const app = express();
app.use(express.json());

app.get("/api/ready", async (req, res) => {
  await Item.findOne({ attributes: ["id"] });
  res.sendStatus(200);
});

app.get("/api/items", async (req, res) => {
  res.json(await Item.findAll({ order: [["id", "ASC"]] }));
});

async function findItem(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(404).json({ error: "Item not found!" });
  }
  req.item = await Item.findByPk(id);
  if (!req.item) return res.status(404).json({ error: "Item not found!" });
  next();
}

app.get("/api/items/:id", findItem, (req, res) => res.json(req.item));

function validateItem(req, res, next) {
  const { name, description } = req.body || {};
  if ((req.method === "POST" || name !== undefined) &&
      (typeof name !== "string" || !name.trim() || name.trim().length > 255)) {
    return res.status(400).json({ error: "Name must contain 1–255 characters" });
  }
  if (description !== undefined && typeof description !== "string") {
    return res.status(400).json({ error: "Description must be a string" });
  }
  req.changes = {};
  if (name !== undefined) req.changes.name = name.trim();
  if (description !== undefined) req.changes.description = description;
  next();
}

app.post("/api/items", validateItem, async (req, res) => {
  res.status(201).json(await Item.create(req.changes));
});
app.put("/api/items/:id", findItem, validateItem, async (req, res) => {
  res.json(await req.item.update(req.changes));
});
app.delete("/api/items/:id", findItem, async (req, res) => {
  await req.item.destroy();
  res.json(req.item);
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(YAML.parse(fs.readFileSync(path.join(__dirname, "swagger.yaml"), "utf8"))));
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  console.error(error.message);
  res.status(503).json({ error: "Service unavailable" });
});

if (require.main === module) app.listen(process.env.PORT || 3000);
module.exports = app;
