const express = require("express");
const router = express.Router();
const db = require("../db");

router.get("/", (req, res) => {
  res.json(db.getAll());
});

router.post("/", (req, res) => {
  const { name, shelfLife, storage } = req.body;

  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + Number(shelfLife));

  db.add({ name, shelfLife, storage, expiryDate });
  res.json({ success: true });
});

module.exports = router;
