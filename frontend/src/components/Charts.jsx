import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import "./Charts.css";

const COLORS = { Fraud: "#ff6584", Genuine: "#43d19e" };
const RISK_COLORS = ["#43d19e", "#4fc3f7", "#ffb347", "#ff8a65", "#ff6584"];

export default function Charts({ fraudVsGenuine, riskDist, featureDist }) {
  const pieData = Object.entries(fraudVsGenuine).map(([name, value]) => ({ name, value }));

  const riskData = Object.entries(riskDist).map(([range, count], i) => ({
    range, count, fill: RISK_COLORS[i] || "#6c63ff",
  }));

  const featureData = Object.entries(featureDist).map(([feature, vals]) => ({
    feature,
    Fraud: vals.fraud_mean,
    Genuine: vals.genuine_mean,
  }));

  return (
    <div className="charts-grid">
      {/* Pie Chart */}
      <div className="chart-card">
        <h3>Fraud vs Genuine</h3>
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}>
              {pieData.map((entry) => (
                <Cell key={entry.name} fill={COLORS[entry.name] || "#6c63ff"} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ background: "#1e2235", border: "1px solid #2c2f45", color: "#e8eaf6" }} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Risk Score Distribution */}
      <div className="chart-card">
        <h3>Risk Score Distribution</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={riskData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2c2f45" />
            <XAxis dataKey="range" tick={{ fill: "#9fa8da", fontSize: 12 }} />
            <YAxis tick={{ fill: "#9fa8da", fontSize: 12 }} />
            <Tooltip contentStyle={{ background: "#1e2235", border: "1px solid #2c2f45", color: "#e8eaf6" }} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {riskData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Feature Comparison */}
      <div className="chart-card chart-wide">
        <h3>Feature Means: Fraud vs Genuine</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={featureData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2c2f45" />
            <XAxis dataKey="feature" tick={{ fill: "#9fa8da", fontSize: 12 }} />
            <YAxis tick={{ fill: "#9fa8da", fontSize: 12 }} />
            <Tooltip contentStyle={{ background: "#1e2235", border: "1px solid #2c2f45", color: "#e8eaf6" }} />
            <Legend />
            <Bar dataKey="Fraud" fill="#ff6584" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Genuine" fill="#43d19e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
