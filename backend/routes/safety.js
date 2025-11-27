const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const safetyPath = path.join(__dirname, '..', 'data', 'food_safety.json');
let safety = {};
if (fs.existsSync(safetyPath)) safety = JSON.parse(fs.readFileSync(safetyPath,'utf8'));

router.get('/:food', (req, res) => {
  const key = req.params.food.toLowerCase();
  if (safety[key]) return res.json(safety[key]);
  return res.status(404).json({ error: "No safety info found" });
});

module.exports = router;
