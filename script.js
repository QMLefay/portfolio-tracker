const API_KEY = "d2kbec9r01qs23a1gh2gd2kbec9r01qs23a1gh30";
const BASE_URL = "https://finnhub.io/api/v1/quote";

let portfolio = [];
let pieChart = null;
let selectedSymbol = null;

// Real-time date & time
function updateDateTime() {
  const now = new Date();
  const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', 
                    hour: '2-digit', minute: '2-digit', second: '2-digit' };
  document.getElementById('date-time').innerText = now.toLocaleString('en-US', options);
}
setInterval(updateDateTime, 1000);
updateDateTime();

// Add stock
document.getElementById("addStock").addEventListener("click", async () => {
  const symbol = document.getElementById("symbol").value.trim().toUpperCase();
  const shares = parseInt(document.getElementById("shares").value, 10);

  if (!symbol || isNaN(shares) || shares <= 0) { alert("Enter valid symbol and shares"); return; }
  if (portfolio.some(s => s.symbol === symbol)) { alert("Stock already in portfolio"); return; }

  try {
    const res = await fetch(`${BASE_URL}?symbol=${symbol}&token=${API_KEY}`);
    const data = await res.json();
    if (!data.c) { alert("Invalid symbol"); return; }

    portfolio.push({ symbol, shares, price: data.c, total: data.c * shares });
    renderPortfolio();
    updateCharts();
  } catch (err) { console.error(err); alert("Failed to fetch stock"); }

  document.getElementById("symbol").value = "";
  document.getElementById("shares").value = "";
});

// Render table
function renderPortfolio() {
  const tbody = document.getElementById("portfolio-body");
  tbody.innerHTML = "";
  let totalValue = 0;

  portfolio.forEach((s, i) => {
    totalValue += s.total;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${s.symbol}</td>
      <td>${s.shares}</td>
      <td>$${s.price.toFixed(2)}</td>
      <td>$${s.total.toFixed(2)}</td>
      <td><button onclick="removeStock(${i})">Remove</button></td>
    `;
    tr.style.cursor = "pointer";
    tr.addEventListener("click", () => { selectedSymbol = s.symbol; highlightTableRow(s.symbol); updateStockCard(s.symbol); });
    tbody.appendChild(tr);
  });

  document.getElementById("total-value").innerText = `$${totalValue.toFixed(2)}`;
  if (portfolio.length > 0 && !selectedSymbol) { selectedSymbol = portfolio[0].symbol; updateStockCard(selectedSymbol); highlightTableRow(selectedSymbol); }
}

// Highlight row
function highlightTableRow(symbol) {
  const tbody = document.getElementById("portfolio-body");
  Array.from(tbody.children).forEach(tr => { tr.style.backgroundColor = tr.children[0].innerText === symbol ? "#f1faff" : ""; });
}

// Remove stock
function removeStock(index) {
  const removed = portfolio.splice(index, 1)[0];
  if (removed.symbol === selectedSymbol) selectedSymbol = null;
  renderPortfolio();
  updateCharts();
}

// Refresh prices
document.getElementById("refresh").addEventListener("click", async () => {
  for (let s of portfolio) {
    try {
      const res = await fetch(`${BASE_URL}?symbol=${s.symbol}&token=${API_KEY}`);
      const data = await res.json();
      if (data.c) { s.price = data.c; s.total = s.price * s.shares; }
    } catch (err) { console.error(err); }
  }
  renderPortfolio();
  updateCharts();
});

// Export CSV
document.getElementById("exportCSV").addEventListener("click", () => {
  if (portfolio.length === 0) { alert("Portfolio is empty"); return; }

  let csvContent = "data:text/csv;charset=utf-8,Symbol,Shares,Price,Total Value\n";
  portfolio.forEach(s => { csvContent += `${s.symbol},${s.shares},${s.price.toFixed(2)},${s.total.toFixed(2)}\n`; });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "portfolio_summary.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// Charts
async function updateCharts() {
  updatePieChart();
  if (portfolio.length > 0 && selectedSymbol) updateStockCard(selectedSymbol);
  else document.getElementById("stock-info").innerHTML = "<p>Select a stock to see details</p>";
}

// Pie chart
function updatePieChart() {
  const ctx = document.getElementById("pieChart").getContext("2d");
  const labels = portfolio.map(s => s.symbol);
  const data = portfolio.map(s => s.total);

  if (pieChart) pieChart.destroy();
  pieChart = new Chart(ctx, {
    type: "pie",
    data: { labels, datasets: [{ data, backgroundColor: generateColors(data.length) }] },
    options: { responsive: true, animation: { animateRotate: true, duration: 1000 },
      onClick: (evt, item) => { if (item.length > 0) { selectedSymbol = labels[item[0].index]; highlightTableRow(selectedSymbol); updateStockCard(selectedSymbol); } } }
  });
}

// Stock info card
async function updateStockCard(symbol) {
  const stock = portfolio.find(s => s.symbol === symbol);
  if (!stock) return;

  try {
    const res = await fetch(`${BASE_URL}?symbol=${symbol}&token=${API_KEY}`);
    const data = await res.json();

    const price = data.c;
    const change = ((data.c - data.pc)/data.pc*100).toFixed(2);
    const changeColor = change >= 0 ? "green" : "red";
    const changeEmoji = change >= 0 ? "📈" : "📉";

    document.getElementById("stock-info").innerHTML = `
      <p><span>Symbol:</span> ${symbol}</p>
      <p><span>Price:</span> $${price.toFixed(2)}</p>
      <p><span>Change:</span> <span style="color:${changeColor}">${changeEmoji} ${change}%</span></p>
      <p><span>Shares owned:</span> ${stock.shares}</p>
      <p><span>Total Value:</span> $${(stock.shares * price).toFixed(2)}</p>
    `;
  } catch (err) {
    console.error(err);
    document.getElementById("stock-info").innerHTML = "<p>Failed to fetch stock info</p>";
  }
}

// Helper: generate colors
function generateColors(n) {
  const colors = [];
  for (let i = 0; i < n; i++) colors.push(`hsl(${i*360/n},70%,50%)`);
  return colors;
}



