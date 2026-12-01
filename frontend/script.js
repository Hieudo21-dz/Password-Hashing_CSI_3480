// The frontend logic handles strength metrics, entropy calculation,
// and backend API calls.

const input = document.getElementById("password");
const bar = document.getElementById("meter-bar");
const ratingText = document.getElementById("ratingText");

function check(ok) { return ok ? "✓" : "✗"; }

function analyze(pw) {
  const lower = /[a-z]/.test(pw);
  const upper = /[A-Z]/.test(pw);
  const digit = /[0-9]/.test(pw);
  const symbol = /[^a-zA-Z0-9]/.test(pw);

  // Entropy estimate = length * log2(size of character pool)
  let pool = 0;
  if (lower) pool += 26;
  if (upper) pool += 26;
  if (digit) pool += 10;
  if (symbol) pool += 32;
  const entropy = pw.length && pool ? Math.round(pw.length * Math.log2(pool)) : 0;

  return { length: pw.length, lower, upper, digit, symbol, entropy };
}

function update() {
  const m = analyze(input.value);
  document.getElementById("m-length").textContent = m.length;
  document.getElementById("m-lower").textContent = check(m.lower);
  document.getElementById("m-upper").textContent = check(m.upper);
  document.getElementById("m-digit").textContent = check(m.digit);
  document.getElementById("m-symbol").textContent = check(m.symbol);
  document.getElementById("m-entropy").textContent = m.entropy;

  let label = "Very weak", color = "#ef4444"; // red
  if (m.entropy >= 80) { label = "Very strong"; color = "#10b981"; } // neon green
  else if (m.entropy >= 60) { label = "Strong"; color = "#34d399"; }
  else if (m.entropy >= 40) { label = "Fair"; color = "#fbbf24"; } // yellow
  else if (m.entropy >= 28) { label = "Weak"; color = "#f97316"; } // orange

  bar.style.width = Math.min(100, (m.entropy / 100) * 100) + "%";
  bar.style.background = color;
  ratingText.textContent = "Strength: " + (m.length ? label : "–");
}

input.addEventListener("input", update);

document.getElementById("generateBtn").addEventListener("click", async () => {
  try {
    const res = await fetch("/api/generate?length=16");
    const data = await res.json();
    input.value = data.password;
    update();
  } catch (err) {
    console.error("Failed to generate password:", err);
  }
});

document.getElementById("hashBtn").addEventListener("click", async () => {
  if (!input.value) return;
  try {
    const res = await fetch("/api/hash", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: input.value }),
    });
    const data = await res.json();

    const [salt, digest] = (data.sha256 || "").split("$");
    document.getElementById("sha-salt").textContent = salt || "";
    document.getElementById("sha-hash").textContent = digest || data.sha256 || "";
    document.getElementById("bc-hash").textContent = data.bcrypt || "";
    document.getElementById("resultsCard").hidden = false;
  } catch (err) {
    console.error("Failed to fetch hashes:", err);
  }
});