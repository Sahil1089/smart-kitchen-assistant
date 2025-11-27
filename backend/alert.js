const db = require("./db");

function checkExpiries() {
  const today = new Date();

  db.getAll().forEach(product => {
    const exp = new Date(product.expiryDate);
    const diff = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));

    if (diff <= 2) {
      console.log(`⚠️ ALERT: ${product.name} is expiring in ${diff} days`);
    }
  });
}

module.exports = { checkExpiries };
