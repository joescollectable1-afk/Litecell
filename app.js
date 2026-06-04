(() => {
  const BLOCK_TIME = 35; // seconds per block
  const BASE_REWARD = 0.05; // CELL per block (example)

  const el = id => document.getElementById(id);
  const hrEl = el('hashrate');
  const blocksEl = el('blocks');
  const balEl = el('balance');
  const btn = el('mineBtn');
  const status = el('status');
  const connectBtn = el('connectWallet');
  const walletAddressEl = el('walletAddress');

  let mining = false;
  let seconds = 0;
  let hashrate = 0; // simulated H/s
  let blocks = Number(localStorage.getItem('lite_blocks') || 0);
  let balance = Number(localStorage.getItem('lite_balance') || 0);
  let walletAddress = localStorage.getItem('lite_wallet') || '';

  function save() {
    localStorage.setItem('lite_blocks', String(blocks));
    localStorage.setItem('lite_balance', String(balance));
    if (walletAddress) {
      localStorage.setItem('lite_wallet', walletAddress);
    } else {
      localStorage.removeItem('lite_wallet');
    }
  }

  function formatBalance(v){return v.toFixed(6)}

  function updateUI(){
    hrEl.textContent = Math.round(hashrate);
    blocksEl.textContent = blocks;
    balEl.textContent = formatBalance(balance);
    walletAddressEl.textContent = walletAddress || 'No wallet connected';
    connectBtn.textContent = walletAddress ? 'Disconnect Wallet' : 'Connect Wallet';
  }

  async function connectWallet(address) {
    if (!address) return;
    try {
      const response = await fetch('/api/connect-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address })
      });
      const data = await response.json();
      if (!response.ok) {
        status.textContent = data.error || 'Wallet connect failed';
        return;
      }

      walletAddress = data.address;
      balance = Number(data.balance || 0);
      save();
      status.textContent = `Wallet connected: ${walletAddress}`;
      updateUI();
    } catch (error) {
      status.textContent = 'Unable to reach payout backend';
    }
  }

  async function submitBlock(reward) {
    if (!walletAddress) {
      return;
    }

    try {
      const response = await fetch('/api/submit-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: walletAddress, reward })
      });
      const result = await response.json();
      if (response.ok) {
        balance = Number(result.newBalance);
        save();
        status.textContent = `Payout submitted: +${reward.toFixed(6)} $CELL`;
      } else {
        status.textContent = result.error || 'Payout failed';
      }
    } catch (error) {
      status.textContent = 'Payout backend unreachable';
    }
  }

  function tick(){
    if(mining){
      // jitter the hashrate while mining
      hashrate = Math.max(20, hashrate + (Math.random()-0.5)*80);
      seconds++;
      status.textContent = `Mining — ${BLOCK_TIME - seconds}s to next block`;
      if(seconds >= BLOCK_TIME){
        seconds = 0;
        blocks++;
        const reward = BASE_REWARD * (Math.min(hashrate, 2000) / 1000);
        balance += reward;
        save();
        updateUI();
        status.textContent = `Found block! +${reward.toFixed(6)} $CELL`;
        submitBlock(reward);
        setTimeout(()=>{
          status.textContent = 'Mining — continuing';
        }, 1500);
      }
    } else {
      hashrate = 0;
    }
    updateUI();
  }

  // One-second interval is lightweight and battery-friendly
  setInterval(tick, 1000);

  connectBtn.addEventListener('click', async () => {
    if (walletAddress) {
      walletAddress = '';
      save();
      status.textContent = 'Wallet disconnected';
      updateUI();
      return;
    }

    const address = window.prompt('Enter your wallet address');
    if (!address) {
      status.textContent = 'Wallet connection canceled';
      return;
    }

    await connectWallet(address.trim());
  });

  btn.addEventListener('click', () => {
    mining = !mining;
    if(mining){
      // start with a simulated baseline hashrate between 200 and 900 H/s
      hashrate = 200 + Math.random()*700;
      btn.textContent = 'STOP MINING';
      status.textContent = 'Mining — warming up';
    } else {
      btn.textContent = 'START MINING';
      status.textContent = 'Stopped — Ready to mine';
    }
  });

  async function initWallet() {
    if (!walletAddress) {
      updateUI();
      return;
    }

    await connectWallet(walletAddress);
  }

  // initialize UI and wallet state
  initWallet();
  updateUI();
})();
