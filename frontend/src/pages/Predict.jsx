import { useState } from "react";
import Receipt from "../components/Receipt";
import "./Predict.css";

// ── High-risk geo regions ──────────────────────────────────────────────────
const HIGH_RISK_REGIONS = [
  "Eastern Europe", "West Africa", "Southeast Asia",
  "Central America", "Middle East", "South Asia",
];
const MED_RISK_REGIONS = ["South America", "North Africa", "Caribbean"];

// ── Step definitions ───────────────────────────────────────────────────────
const STEP1_FIELDS = [
  { key: "transaction_amount", label: "Transaction Amount ($)", icon: "💰", type: "number", step: "0.01", min: "0", placeholder: "e.g. 2500.00", desc: "Larger-than-usual amounts may indicate fraud" },
  { key: "transaction_type",   label: "Transaction Type",       icon: "🔄", type: "select", placeholder: "Select type",     desc: "Nature of the transaction",                 options: ["Purchase", "Withdrawal", "Transfer", "Online Payment"] },
  { key: "merchant_category",  label: "Merchant Category",      icon: "🏪", type: "select", placeholder: "Select category", desc: "Category of the merchant",                  options: ["Electronics", "Grocery", "Travel", "Dining", "Healthcare", "Entertainment", "Clothing", "Other"] },
  { key: "payment_channel",    label: "Payment Channel",        icon: "📡", type: "select", placeholder: "Select channel",  desc: "How the payment was made",                  options: ["Online", "POS Terminal", "ATM", "Mobile App"] },
  { key: "currency",           label: "Currency",               icon: "💱", type: "select", placeholder: "Select currency", desc: "Foreign currency may be suspicious",         options: ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "INR", "Other"] },
  { key: "time_of_day",        label: "Time of Day",            icon: "🕐", type: "select", placeholder: "Select time",     desc: "Late-night transactions carry higher risk",  options: ["Morning (6am–12pm)", "Afternoon (12pm–6pm)", "Evening (6pm–10pm)", "Night (10pm–6am)"] },
  { key: "day_of_week",        label: "Day of Week",            icon: "📅", type: "select", placeholder: "Select day",      desc: "Weekend transactions may differ in pattern", options: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] },
];

const STEP2_FIELDS = [
  { key: "ip_address",       label: "IP Address",             icon: "🌐", type: "text",   placeholder: "e.g. 192.168.1.1",  desc: "Unusual or foreign IP increases risk" },
  { key: "device_type",      label: "Device Type",            icon: "💻", type: "select", placeholder: "Select device",     desc: "Unknown devices are higher risk",           options: ["Known Desktop", "Known Mobile", "Unknown Device", "VPN / Proxy", "Tor Browser"] },
  { key: "device_match",     label: "Device Fingerprint",     icon: "🔑", type: "select", placeholder: "Select match",      desc: "Does device match user's registered device?", options: ["Matches registered device", "New device", "Suspicious / spoofed"] },
  { key: "current_location", label: "Current Location",       icon: "📍", type: "text",   placeholder: "e.g. New York, USA", desc: "Where this transaction is originating from" },
  { key: "usual_location",   label: "User's Usual Location",  icon: "🏠", type: "text",   placeholder: "e.g. Chicago, USA",  desc: "User's typical transaction location" },
  { key: "distance_km",      label: "Distance from Usual (km)", icon: "📏", type: "number", step: "1", min: "0", placeholder: "e.g. 1200", desc: "Large distance from usual location is suspicious" },
  { key: "geo_region",       label: "Geographical Region",    icon: "🗺️", type: "select", placeholder: "Select region",     desc: "Some regions have higher fraud probability", options: ["North America", "Western Europe", "Eastern Europe", "West Africa", "Southeast Asia", "South Asia", "East Asia", "South America", "Central America", "Middle East", "North Africa", "Caribbean", "Oceania"] },
  { key: "ip_country_match", label: "IP Country Match",       icon: "🔍", type: "select", placeholder: "Select match",      desc: "Does IP country match card's home country?", options: ["Matches home country", "Different country", "High-risk country"] },
];

const EMPTY_S1 = Object.fromEntries(STEP1_FIELDS.map((f) => [f.key, ""]));
const EMPTY_S2 = Object.fromEntries(STEP2_FIELDS.map((f) => [f.key, ""]));

// ── Rule-based scoring engine ──────────────────────────────────────────────
function analyzeTransaction(s1, s2) {
  const flags = [];
  let score = 0;

  // Transaction signals
  const amt = parseFloat(s1.transaction_amount) || 0;
  if (amt > 10000) { score += 30; flags.push({ label: `Very high amount ($${amt.toLocaleString()})`, level: "high" }); }
  else if (amt > 5000) { score += 15; flags.push({ label: `High transaction amount ($${amt.toLocaleString()})`, level: "medium" }); }

  if (s1.transaction_type === "Withdrawal" || s1.transaction_type === "Transfer") {
    score += 10; flags.push({ label: `${s1.transaction_type} — elevated risk type`, level: "medium" });
  }
  if (s1.merchant_category === "Electronics" || s1.merchant_category === "Travel") {
    score += 8; flags.push({ label: `${s1.merchant_category} — high-fraud merchant category`, level: "medium" });
  }
  if (s1.payment_channel === "Online" || s1.payment_channel === "ATM") {
    score += 8; flags.push({ label: `${s1.payment_channel} — elevated fraud channel`, level: "medium" });
  }
  if (s1.currency && s1.currency !== "USD") {
    score += 12; flags.push({ label: `Foreign currency detected (${s1.currency})`, level: "high" });
  }
  if (s1.time_of_day === "Night (10pm–6am)") {
    score += 15; flags.push({ label: "Late-night transaction — unusual activity window", level: "high" });
  }
  if (s1.day_of_week === "Saturday" || s1.day_of_week === "Sunday") {
    score += 5; flags.push({ label: "Weekend transaction pattern", level: "low" });
  }

  // Device & IP signals
  if (s2.device_type === "VPN / Proxy") {
    score += 20; flags.push({ label: "VPN / Proxy detected — identity masking", level: "high" });
  } else if (s2.device_type === "Tor Browser") {
    score += 25; flags.push({ label: "Tor Browser — anonymized connection", level: "high" });
  } else if (s2.device_type === "Unknown Device") {
    score += 12; flags.push({ label: "Unknown device — not previously seen", level: "medium" });
  }

  if (s2.device_match === "Suspicious / spoofed") {
    score += 20; flags.push({ label: "Device fingerprint mismatch / spoofed", level: "high" });
  } else if (s2.device_match === "New device") {
    score += 10; flags.push({ label: "New device — first-time fingerprint", level: "medium" });
  }

  if (s2.ip_country_match === "High-risk country") {
    score += 20; flags.push({ label: "IP originates from a high-risk country", level: "high" });
  } else if (s2.ip_country_match === "Different country") {
    score += 12; flags.push({ label: "IP country differs from card's home country", level: "medium" });
  }

  // Location / distance signals
  const dist = parseFloat(s2.distance_km) || 0;
  if (dist > 5000) {
    score += 25; flags.push({ label: `Extreme distance from usual location (${dist.toLocaleString()} km)`, level: "high" });
  } else if (dist > 1000) {
    score += 15; flags.push({ label: `Large distance from usual location (${dist.toLocaleString()} km)`, level: "medium" });
  } else if (dist > 200) {
    score += 6; flags.push({ label: `Moderate distance from usual location (${dist.toLocaleString()} km)`, level: "low" });
  }

  // Geo region risk
  if (HIGH_RISK_REGIONS.includes(s2.geo_region)) {
    score += 18; flags.push({ label: `High-risk geographical region: ${s2.geo_region}`, level: "high" });
  } else if (MED_RISK_REGIONS.includes(s2.geo_region)) {
    score += 8; flags.push({ label: `Moderate-risk geographical region: ${s2.geo_region}`, level: "medium" });
  }

  const risk_score = Math.min(Math.round(score), 99);
  const prediction = risk_score >= 50 ? "Fraud" : "Genuine";
  return { prediction, risk_score, flags };
}

// ── Field renderer ─────────────────────────────────────────────────────────
function FieldInput({ f, value, onChange }) {
  return (
    <div className="ctx-field">
      <label>
        <span className="ctx-icon">{f.icon}</span>
        <span className="ctx-label">{f.label}</span>
      </label>
      <span className="ctx-desc">{f.desc}</span>
      {f.type === "select" ? (
        <select value={value} onChange={(e) => onChange(f.key, e.target.value)}>
          <option value="">{f.placeholder}</option>
          {f.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input
          type={f.type}
          step={f.step}
          min={f.min}
          placeholder={f.placeholder}
          value={value}
          onChange={(e) => onChange(f.key, e.target.value)}
        />
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export default function Predict() {
  const [s1, setS1]           = useState(EMPTY_S1);
  const [s2, setS2]           = useState(EMPTY_S2);
  const [step, setStep]       = useState(1);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleS1 = (k, v) => setS1((p) => ({ ...p, [k]: v }));
  const handleS2 = (k, v) => setS2((p) => ({ ...p, [k]: v }));

  const handleAnalyze = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const result = analyzeTransaction(s1, s2);
      setReceipt({
        ...result,
        txn: s1,
        device: s2,
        timestamp: new Date().toLocaleString(),
        receiptId: "TXN-" + Math.random().toString(36).slice(2, 10).toUpperCase(),
      });
      setLoading(false);
    }, 800); // brief delay for UX
  };

  const handleReset = () => {
    setS1(EMPTY_S1); setS2(EMPTY_S2);
    setReceipt(null); setStep(1);
  };

  return (
    <div className="predict-page">
      <div className="predict-header">
        <h2>🔍 Transaction Fraud Predictor</h2>
        <p>Enter transaction details and device / location signals to get an instant fraud risk analysis.</p>
      </div>

      <form className="predict-form" onSubmit={handleAnalyze}>
        {/* Step tabs */}
        <div className="section-tabs">
          {[
            { id: 1, label: "📋 Transaction Details" },
            { id: 2, label: "🌐 Device & Location" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`stab ${step === t.id ? "active" : ""} ${step > t.id ? "done" : ""}`}
              onClick={() => setStep(t.id)}
            >
              <span className="step-num">{step > t.id ? "✓" : t.id}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Step 1 ── */}
        {step === 1 && (
          <div className="ctx-grid">
            {STEP1_FIELDS.map((f) => (
              <FieldInput key={f.key} f={f} value={s1[f.key]} onChange={handleS1} />
            ))}
            <div className="ctx-next">
              <button type="button" className="btn-next" onClick={() => setStep(2)}>
                Next: Device & Location →
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2 ── */}
        {step === 2 && (
          <div className="ctx-grid">
            {STEP2_FIELDS.map((f) => (
              <FieldInput key={f.key} f={f} value={s2[f.key]} onChange={handleS2} />
            ))}
            <div className="ctx-next" style={{ justifyContent: "space-between" }}>
              <button type="button" className="btn-reset" onClick={() => setStep(1)}>← Back</button>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="btn-reset" onClick={handleReset}>↺ Reset</button>
                <button type="submit" className="btn-next" disabled={loading}>
                  {loading ? "⏳ Analyzing..." : "🔍 Analyze Transaction"}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      {receipt && <Receipt data={receipt} onClose={handleReset} />}
    </div>
  );
}
