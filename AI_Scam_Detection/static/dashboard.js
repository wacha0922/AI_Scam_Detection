// ===================================================
// LOAD HISTORY
// ===================================================
let history = JSON.parse(localStorage.getItem("scanHistory")) || [];

const statsEl = document.getElementById("stats");
const historyEl = document.getElementById("history");

let pieChart = null;
let barChart = null;

// ===================================================
// COUNT-UP ANIMATION
// ===================================================
function animateCount(el, id, value, duration = 800) {
    let start = 0;
    const step = Math.max(1, Math.ceil(value / (duration / 16)));

    function tick() {
        start += step;
        if (start > value) start = value;
        el.querySelector(`#${id}`).innerText = start;
        if (start < value) requestAnimationFrame(tick);
    }
    tick();
}

// ===================================================
// RENDER STATS
// ===================================================
function renderStats() {
    const scamCount = history.filter(h => h.prediction?.toLowerCase() === "scam").length;
    const safeCount = history.length - scamCount;

    statsEl.innerHTML = `
        <b>Total Scans:</b> <span id="total">0</span><br>
        <b>Scam:</b> <span id="scam">0</span><br>
        <b>Safe:</b> <span id="safe">0</span>
    `;

    animateCount(statsEl, "total", history.length);
    animateCount(statsEl, "scam", scamCount);
    animateCount(statsEl, "safe", safeCount);

    return { scamCount, safeCount };
}

// ===================================================
// RENDER HISTORY
// ===================================================
function renderHistoryTable() {
    historyEl.innerHTML = "";

    if (history.length === 0) {
        historyEl.innerHTML = "<li>No scan history available.</li>";
        return;
    }

    history.forEach(h => {
        const li = document.createElement("li");
        li.innerHTML = `
            <b>${h.prediction.toUpperCase()}</b> — ${h.risk}%<br>
            <small>${h.type || "Unknown Scam"} • ${h.time}</small><br>
            "${h.message.slice(0, 60)}..."
        `;
        historyEl.appendChild(li);
    });
}

// ===================================================
// UPDATE CHARTS
// ===================================================
function updateCharts() {
    const { scamCount, safeCount } = renderStats();

    const scamTypes = {};
    history.forEach(h => {
        if (h.prediction?.toLowerCase() === "scam") {
            const type = h.type || "Unknown Scam";
            scamTypes[type] = (scamTypes[type] || 0) + 1;
        }
    });

    if (pieChart) pieChart.destroy();
    if (barChart) barChart.destroy();

    // ---------- PIE CHART ----------
    pieChart = new Chart(document.getElementById("pieChart"), {
        type: "pie",
        data: {
            labels: ["Scam", "Safe"],
            datasets: [{
                data: [scamCount, safeCount],
                backgroundColor: ["#ef4444", "#22c55e"],
                hoverOffset: 18
            }]
        },
        options: {
            animation: {
                duration: 1200,
                easing: "easeOutQuart",
                animateRotate: true,
                animateScale: true
            },
            plugins: {
                legend: { position: "bottom" }
            },
            onHover: (e, el) => {
                e.native.target.style.cursor = el.length ? "pointer" : "default";
            }
        }
    });

    // ---------- BAR CHART ----------
    if (Object.keys(scamTypes).length === 0) {
        document.getElementById("barChart").style.display = "none";
        return;
    }

    document.getElementById("barChart").style.display = "block";

    barChart = new Chart(document.getElementById("barChart"), {
        type: "bar",
        data: {
            labels: Object.keys(scamTypes),
            datasets: [{
                label: "Scam Type Frequency",
                data: Object.values(scamTypes),
                backgroundColor: "#3b82f6",
                hoverBackgroundColor: "#60a5fa",
                borderRadius: 8
            }]
        },
        options: {
            animation: {
                duration: 1400,
                easing: "easeOutBounce",
                delay: ctx => ctx.dataIndex * 120
            },
            scales: {
                y: { beginAtZero: true }
            },
            onHover: (e, el) => {
                e.native.target.style.cursor = el.length ? "pointer" : "default";
            }
        }
    });
}

// ===================================================
// CLEAR HISTORY
// ===================================================
function clearHistory() {
    if (!confirm("⚠ Delete all scan history? This cannot be undone.")) return;

    localStorage.removeItem("scanHistory");
    history = [];

    renderHistoryTable();
    updateCharts();

    alert("✅ Scan history cleared!");
}

// ===================================================
// EXPORT PDF
// ===================================================
function exportPDF() {
    window.print();
}

// ===================================================
// INITIAL LOAD
// ===================================================
renderHistoryTable();
updateCharts();
