const express = require('express');
const router = express.Router();
const Grocery = require('../models/Grocery');
const axios = require('axios');

const ML_PREDICT_URL = process.env.ML_PREDICT_URL || null;

// list groceries
router.get('/', async (req, res) => {
  try {
    const list = await Grocery.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// add grocery (auto expiry calculation if needed)
router.post('/', async (req, res) => {
  try {
    const { name,info, purchaseDate, expiryDate, quantity, typicalShelfLifeDays, storage, foodType, userEmail } = req.body;

    let finalExpiry;
    if (expiryDate) finalExpiry = new Date(expiryDate);
    else if (purchaseDate && typicalShelfLifeDays) finalExpiry = new Date(new Date(purchaseDate).getTime() + Number(typicalShelfLifeDays)*24*60*60*1000);
    else finalExpiry = new Date(Date.now() + (typicalShelfLifeDays || 7) * 24*60*60*1000);

    const g = new Grocery({
      name,
      info,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
      expiryDate: finalExpiry,
      quantity: quantity || 1,
      typicalShelfLifeDays: typicalShelfLifeDays || 7,
      storage: storage || 'fridge',
      foodType: foodType || 'generic',
      userEmail: userEmail || null
    });

    await g.save();

    // best-effort call to spoilage predictor
    if (ML_PREDICT_URL) {
      axios.post(ML_PREDICT_URL, { item: { name, purchaseDate, typicalShelfLifeDays, storage, foodType } })
        .then(()=>{})
        .catch(()=>{});
    }

    res.status(201).json(g);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save grocery' });
  }
});

// subscribe email for a grocery (simple)
router.post('/subscribe', async (req, res) => {
  try {
    const { groceryId, email } = req.body;
    const g = await Grocery.findById(groceryId);
    if (!g) return res.status(404).json({ error:'not found' });
    g.userEmail = email;
    await g.save();
    res.json({ ok:true });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

// predict spoilage via ML microservice (proxy)
router.post('/predict', async (req, res) => {
  const item = req.body.item;
  if (!process.env.ML_PREDICT_URL) return res.status(500).json({ error: 'ML service URL not configured' });
  try {
    const r = await axios.post(process.env.ML_PREDICT_URL, { item });
    res.json(r.data);
  } catch(e) {
    res.status(500).json({ error: 'Prediction failed' });
  }
});

module.exports = router;
