const express = require('express');
const router = express.Router();
const axios = require('axios');
const path = require('path');
const fs = require('fs');

const localDbPath = path.join(__dirname,'..','data','barcode_db.json');
let localDb = {};
if (fs.existsSync(localDbPath)) localDb = JSON.parse(fs.readFileSync(localDbPath,'utf8'));

router.get('/barcode/:code', async (req, res) => {
  const code = req.params.code;
  // local DB first
  if (localDb[code]) return res.json({ source: 'local', data: localDb[code] });
  // fallback to OpenFoodFacts
  try {
    const url = `https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(code)}.json`;
    const r = await axios.get(url);
    if (r.data && r.data.status === 1) {
      const prod = r.data.product;
      const name = prod.product_name || prod.generic_name || prod.brands || 'unknown';
      const categories = prod.categories || '';
      const mapping = { 'milk':7,'cheese':30,'bread':5,'egg':21,'canned':365,'juice':7,'yogurt':14 };
      let typical = 14;
      for (const k in mapping) if (categories.toLowerCase().includes(k)) typical = mapping[k];
      return res.json({ source:'openfoodfacts', data: { name, typicalShelfLifeDays: typical } });
    }
    return res.status(404).json({ error: 'product not found' });
  } catch(e) {
    console.error('lookup error', e.message || e);
    return res.status(500).json({ error: 'lookup failed' });
  }
});

module.exports = router;
