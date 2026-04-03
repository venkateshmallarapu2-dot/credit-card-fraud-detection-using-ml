import "./KPICards.css";

const cards = [
  { key: "total_transactions", label: "Total Transactions", icon: "📊", color: "#6c63ff" },
  { key: "fraud_transactions", label: "Fraud Transactions", icon: "🚨", color: "#ff6584" },
  { key: "genuine_transactions", label: "Genuine Transactions", icon: "✅", color: "#43d19e" },
  { key: "fraud_percentage", label: "Fraud Rate", icon: "📈", color: "#ffb347", suffix: "%" },
  { key: "total_amount", label: "Total Amount", icon: "💰", color: "#4fc3f7", prefix: "$" },
  { key: "avg_amount", label: "Avg Transaction", icon: "💳", color: "#ce93d8", prefix: "$" },
  { key: "high_risk_transactions", label: "High-Risk (≥70%)", icon: "⚠️", color: "#ff8a65" },
];

export default function KPICards({ kpis }) {
  return (
    <div className="kpi-grid">
      {cards.map((c) => (
        <div className="kpi-card" key={c.key} style={{ borderTop: `3px solid ${c.color}` }}>
          <div className="kpi-icon">{c.icon}</div>
          <div className="kpi-value" style={{ color: c.color }}>
            {c.prefix || ""}{typeof kpis[c.key] === "number" ? kpis[c.key].toLocaleString() : kpis[c.key]}{c.suffix || ""}
          </div>
          <div className="kpi-label">{c.label}</div>
        </div>
      ))}
    </div>
  );
}
