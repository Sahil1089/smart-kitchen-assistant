// backend/db.js
let products = [];

// Add new product
function add(product) {
  product.id = Date.now().toString();
  products.push(product);
}

// Get all products
function getAll() {
  return products;
}

// Delete product
function remove(id) {
  products = products.filter(p => p.id !== id);
}

module.exports = {
  add,
  getAll,
  remove
};
