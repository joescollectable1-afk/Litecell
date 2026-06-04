const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const storePath = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

function loadStore() {
  try {
    return JSON.parse(fs.readFileSync(storePath, 'utf8'));
  } catch {
    return { userBalances: {} };
  }
}

function saveStore(store) {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2));
}

const store = loadStore();

// Connect wallet endpoint
app.post('/api/connect-wallet', (req, res) => {
  const { address } = req.body;
  if (!address || typeof address !== 'string') {
    return res.status(400).json({ error: 'Invalid address' });
  }
  
  if (!store.userBalances[address]) {
    store.userBalances[address] = 0;
    saveStore(store);
  }
  
  res.json({
    success: true,
    address,
    balance: store.userBalances[address]
  });
});

// Submit mined block for payout
app.post('/api/submit-block', (req, res) => {
  const { address, reward } = req.body;
  
  if (!address || typeof reward !== 'number' || reward <= 0) {
    return res.status(400).json({ error: 'Invalid submission' });
  }
  
  if (!store.userBalances[address]) {
    return res.status(401).json({ error: 'Wallet not connected' });
  }
  
  store.userBalances[address] += reward;
  saveStore(store);
  
  res.json({
    success: true,
    address,
    newBalance: store.userBalances[address],
    reward
  });
});

// Get balance endpoint
app.get('/api/balance/:address', (req, res) => {
  const { address } = req.params;
  const balance = store.userBalances[address] || 0;
  
  res.json({
    address,
    balance
  });
});

app.listen(PORT, () => {
  console.log(`Litecell backend running on http://localhost:${PORT}`);
});
