const mongoose = require('mongoose');

const GrocerySchema = new mongoose.Schema({
  name: { type: String, required: true },
  info: { type: String, required: true },
  purchaseDate: { type: Date, required: true },
  expiryDate: { type: Date, required: true },
  quantity: { type: Number, default: 1 },
  typicalShelfLifeDays: { type: Number, default: 7 },
  storage: { type: String, enum: ['fridge','pantry'], default: 'fridge' },
  foodType: { type: String, default: 'generic' },
  userEmail: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Grocery', GrocerySchema);
