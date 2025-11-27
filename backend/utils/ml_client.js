const axios = require('axios');

async function predictSpoilage(mlUrl, item) {
  try {
    const resp = await axios.post(mlUrl, { item });
    return resp.data;
  } catch (err) {
    console.error('ML service error:', err.message || err);
    return null;
  }
}

module.exports = { predictSpoilage };
