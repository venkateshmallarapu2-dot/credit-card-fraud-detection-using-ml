import { useEffect, useState } from "react";
import api from "../api";
import "./TransactionTable.css";

const FEATURES = ["A_1","A_2","A_3","A_4","A_5","A_6","A_7","A_8","A_9","A_10","A_11","A_12","A_13","A_14"];

export default function TransactionTable() {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const perPage = 20;

  useEffect(() => {
    api.get(`/transactions?page=${page}&per_page=${perPage}&filter=${filter}`)
      .then((r) => { setData(r.data.data); setTotal(r.data.total); });
  }, [page, filter]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="table-section">
      <div className="table-header">
        <h2 className="section-title">Transaction Details</h2>
        <div className="filter-group">
          {["all", "fraud", "genuine"].map((f) => (
            <button
              key={f}
              className={filter === f ? "active" : ""}
              onClick={() => { setFilter(f); setPage(1); }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer ID</th>
              {FEATURES.map((f) => <th key={f}>{f}</th>)}
              <th>Prediction</th>
              <th>Risk Score</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i} className={row.Prediction === "Fraud" ? "fraud-row" : ""}>
                <td>{row.Customer_ID}</td>
                {FEATURES.map((f) => <td key={f}>{row[f]}</td>)}
                <td>
                  <span className={`badge ${row.Prediction === "Fraud" ? "badge-fraud" : "badge-genuine"}`}>
                    {row.Prediction}
                  </span>
                </td>
                <td>
                  <div className="risk-bar-wrap">
                    <div className="risk-bar" style={{
                      width: `${row.Risk_Score}%`,
                      background: row.Risk_Score >= 70 ? "#ff6584" : row.Risk_Score >= 40 ? "#ffb347" : "#43d19e"
                    }} />
                    <span>{row.Risk_Score}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button onClick={() => setPage(1)} disabled={page === 1}>«</button>
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
        <span>Page {page} of {totalPages} ({total} records)</span>
        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>›</button>
        <button onClick={() => setPage(totalPages)} disabled={page === totalPages}>»</button>
      </div>
    </div>
  );
}
