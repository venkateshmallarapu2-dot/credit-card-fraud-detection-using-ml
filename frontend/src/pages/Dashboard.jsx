import { useEffect, useState } from "react";
import api from "../api";
import KPICards from "../components/KPICards";
import Charts from "../components/Charts";
import Predict from "./Predict";
import "./Dashboard.css";

const TABS = [
  { id: "overview", label: "📊 Overview" },
  { id: "predict",  label: "🔍 Predict"  },
];

export default function Dashboard({ user, onLogout }) {
  const [kpis, setKpis] = useState(null);
  const [fraudVsGenuine, setFraudVsGenuine] = useState(null);
  const [riskDist, setRiskDist] = useState(null);
  const [featureDist, setFeatureDist] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    api.get("/kpis").then((r) => setKpis(r.data));
    api.get("/fraud-vs-genuine").then((r) => setFraudVsGenuine(r.data));
    api.get("/risk-distribution").then((r) => setRiskDist(r.data));
    api.get("/feature-distribution").then((r) => setFeatureDist(r.data));
  }, []);

  const handleLogout = async () => {
    await api.post("/logout");
    onLogout();
  };

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="nav-brand">🛡️ FraudGuard</div>
        <div className="nav-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={activeTab === t.id ? "active" : ""}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="nav-user">
          <span>👤 {user}</span>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </nav>

      <main className="main-content">
        {activeTab === "overview" && (
          <>
            <h2 className="section-title">Dashboard Overview</h2>
            {kpis && <KPICards kpis={kpis} />}
            {fraudVsGenuine && riskDist && featureDist && (
              <Charts
                fraudVsGenuine={fraudVsGenuine}
                riskDist={riskDist}
                featureDist={featureDist}
              />
            )}
          </>
        )}
        {activeTab === "predict" && <Predict />}
      </main>
    </div>
  );
}
