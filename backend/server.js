require('dotenv').config();
require("./alert");

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.json())

const db = require("./db");
const { checkExpiries } = require("./alert");
setInterval(checkExpiries, 60000);

// Routes
app.use("/api/image", require("./routes/image"));

app.use("/api/products", require("./routes/products"));



const groceriesRouter = require('./routes/groceries');
const lookupRouter = require('./routes/lookup');
const safetyRouter = require('./routes/safety');

app.use('/api/groceries', groceriesRouter);
app.use('/api/lookup', lookupRouter);
app.use('/api/safety', safetyRouter);

// Static (optional) serve frontend if you want
// app.use(express.static(path.join(__dirname, '..', 'frontend')));

const PORT = process.env.PORT || 3001;

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ska_db', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('✅ MongoDB connected');
  app.listen(PORT, () => console.log(`🚀 Backend listening on ${PORT}`));
}).catch(err => {
  console.error('❌ DB connection error', err);
  app.listen(PORT, () => console.log(`⚠️ Backend running without DB on ${PORT}`));
});

// --- Cron job for expiry alerts ---
const cron = require('node-cron');
const GroceryModel = require('./models/Grocery');
const { sendExpiryEmail } = require('./utils/alerter');

// Runs every day at 08:00 server time. For testing change to '* * * * *'
cron.schedule('0 8 * * *', async () => {
  try {
    console.log('[cron] running expiry check');
    const now = new Date();
    const in3 = new Date(now.getTime() + 3*24*60*60*1000);
    const soon = await GroceryModel.find({ expiryDate: { $gte: now, $lte: in3 } }).lean();
    for (const g of soon) {
      const days = Math.ceil((new Date(g.expiryDate) - now) / (24*60*60*1000));
      console.log(`[alert] ${g.name} expires in ${days} day(s)`);
      if (g.userEmail) {
        try {
          await sendExpiryEmail(g.userEmail, g, days);
        } catch(e) {
          console.error('email send failed', e.message || e);
        }
      }
    }
  } catch(e) {
    console.error('cron error', e);
  }
});
