// ---------- SCAM CHECK ----------
function checkScam() {
    const msg = document.getElementById("message").value.trim();
    if (!msg) return;

    const btn = document.getElementById("analyze-btn");
    const spinner = document.getElementById("loading-spinner");
    const resultBox = document.getElementById("result");
    
    // UI Loading State
    btn.disabled = true;
    spinner.classList.remove("hidden");
    resultBox.classList.add("hidden");

    fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg })
    })
    .then(res => res.json())
    .then(data => {
        // Remove Loading State
        btn.disabled = false;
        spinner.classList.add("hidden");
        resultBox.classList.remove("hidden");

        const statusEl = document.getElementById("status");
        const highlightBox = document.getElementById("highlighted-message");
        const donutBar = document.querySelector(".donut-bar");
        const riskText = document.getElementById("risk");
        const explainBox = document.getElementById("explain");

        const radius = 70;
        const circumference = 2 * Math.PI * radius;
        // risk maps to confidence in the new API
        const riskValue = data.confidence;
        const offset = circumference - (riskValue / 100) * circumference;

        // ---------- STATUS + PULSE ----------
        statusEl.classList.remove("scam-pulse");

        if (data.label === "scam") {
            statusEl.innerText = "⚠ SCAM DETECTED";
            statusEl.classList.add("scam-pulse");
        } else {
            statusEl.innerText = "✅ SAFE MESSAGE";
        }

        // ---------- DONUT ----------
        donutBar.style.strokeDashoffset = offset;
        riskText.innerText = riskValue + "%";

        // ---------- DONUT COLOR ----------
        if (data.label === "scam") {
            if (riskValue < 50) {
                donutBar.style.stroke = "#fbc02d";
            } else if (riskValue < 80) {
                donutBar.style.stroke = "#fb8c00";
            } else {
                donutBar.style.stroke = "#e53935";
            }
        } else {
            donutBar.style.stroke = "#43a047";
        }

        // ---------- HIGHLIGHTS ----------
        if (data.highlights && data.highlights.length > 0) {
            let highlightedHtml = msg;
            // Sorting by length descending ensures we don't partially replace sub-words if one highlight is a substring of another
            const sortedHighlights = data.highlights.sort((a,b) => b.length - a.length);
            sortedHighlights.forEach(word => {
                // Ensure we only replace full words ignoring case
                const regex = new RegExp(`\\b(${word})\\b`, 'gi');
                highlightedHtml = highlightedHtml.replace(regex, `<span class="highlight-scam">$1</span>`);
            });
            highlightBox.innerHTML = `<strong>Analyzed Text:</strong><br/>${highlightedHtml}`;
            highlightBox.classList.remove("hidden");
        } else {
            highlightBox.classList.add("hidden");
        }

        // ---------- EXPLAINABLE AI ----------
        explainBox.innerHTML = `<b>Why this result?</b><br/>${data.reason}`;

        // ---------- SAVE TO HISTORY ----------
        saveHistory({
            message: msg,
            risk: riskValue,
            prediction: data.label,
            type: data.label === "scam" ? "Suspected Scam" : "Safe",
            time: new Date().toLocaleString()
        });
    })
    .catch(err => {
        console.error(err);
        btn.disabled = false;
        spinner.classList.add("hidden");
        alert("An error occurred while analyzing the message. Please ensure the backend is running.");
    });
}

// ---------- SCAN HISTORY ----------
function saveHistory(entry) {
    let history = JSON.parse(localStorage.getItem("scanHistory")) || [];
    history.unshift(entry);
    localStorage.setItem("scanHistory", JSON.stringify(history.slice(0, 20)));
}

// ---------- THEME ----------
function toggleTheme() {
    document.body.classList.toggle("dark");
    localStorage.setItem(
        "theme",
        document.body.classList.contains("dark") ? "dark" : "light"
    );
}

window.onload = () => {
    if (localStorage.getItem("theme") === "dark") {
        document.body.classList.add("dark");
    }
};
