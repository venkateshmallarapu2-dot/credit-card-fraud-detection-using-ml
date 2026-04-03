import { useRef } from "react";
import "./Receipt.css";

export default function Receipt({ data, onClose }) {
  const printRef = useRef();
  const { prediction, risk_score, flags, txn, device, timestamp, receiptId } = data;

  const riskColor = risk_score >= 70 ? "#ff6584" : risk_score >= 50 ? "#ff6584" : risk_score >= 30 ? "#ffb347" : "#43d19e";
  const riskLabel = risk_score >= 50 ? "High Risk" : risk_score >= 30 ? "Medium Risk" : "Low Risk";
  const isFraud   = prediction === "Fraud";

  const handlePrint = () => {
    const content = printRef.current.innerHTML;
    const win = window.open("", "_blank");
    win.document.write(`
      <html><head><title>FraudGuard Receipt – ${receiptId}</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: #fff; color: #111; margin: 0; padding: 28px; max-width: 600px; margin: 0 auto; }
        .rp-header { text-align: center; border-bottom: 2px dashed #ccc; padding-bottom: 16px; margin-bottom: 16px; }
        .rp-brand  { font-size: 22px; font-weight: 700; }
        .rp-sub    { font-size: 12px; color: #666; margin-top: 4px; }
        .rp-verdict { text-align: center; padding: 14px 0 6px; }
        .rp-verdict .icon  { font-size: 48px; }
        .rp-verdict .label { font-size: 28px; font-weight: 700; color: ${riskColor}; margin: 6px 0 4px; }
        .rp-verdict .badge { display: inline-block; padding: 4px 14px; border-radius: 20px; background: ${riskColor}22; color: ${riskColor}; font-size: 13px; font-weight: 600; }
        .rp-score       { text-align: center; font-size: 42px; font-weight: 700; color: ${riskColor}; margin: 10px 0 2px; }
        .rp-score-label { text-align: center; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #888; margin-bottom: 10px; }
        .meter-wrap { background: #eee; border-radius: 4px; height: 8px; margin-bottom: 6px; overflow: hidden; }
        .meter-fill { height: 8px; border-radius: 4px; background: ${riskColor}; width: ${risk_score}%; }
        .meter-legend { display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 4px; }
        .rp-divider { border: none; border-top: 2px dashed #ccc; margin: 16px 0; }
        .section-title { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #888; margin-bottom: 8px; border-bottom: 1px solid #eee; padding-bottom: 4px; }
        .rp-row { display: flex; justify-content: space-between; font-size: 13px; padding: 5px 8px; background: #f9f9f9; border-radius: 4px; margin-bottom: 4px; }
        .rp-row span:first-child { color: #555; }
        .rp-row span:last-child  { font-weight: 600; }
        .rp-flag { display: flex; align-items: center; gap: 8px; font-size: 12px; padding: 4px 0; color: #333; }
        .flag-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .flag-high   .flag-dot { background: #ff6584; }
        .flag-medium .flag-dot { background: #ffb347; }
        .flag-low    .flag-dot { background: #43d19e; }
        .rp-conclusion { font-size: 13px; padding: 12px 14px; border-left: 3px solid ${riskColor}; background: #f5f5f5; border-radius: 4px; margin-bottom: 16px; line-height: 1.6; }
        .rp-footer { text-align: center; font-size: 11px; color: #aaa; border-top: 2px dashed #ccc; padding-top: 12px; margin-top: 16px; line-height: 1.8; }
      </style></head><body>${content}</body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const TxnRow = ({ label, value }) =>
    value ? <div className="rp-row"><span>{label}</span><span>{value}</span></div> : null;

  return (
    <div className="receipt-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="receipt-modal">

        <div className="receipt-actions">
          <button className="btn-print" onClick={handlePrint}>🖨️ Print Receipt</button>
          <button className="btn-close" onClick={onClose}>✕ Close</button>
        </div>

        <div className="receipt-paper" ref={printRef}>

          {/* Header */}
          <div className="rp-header">
            <div className="rp-brand">🛡️ FraudGuard</div>
            <div className="rp-sub">Credit Card Fraud Detection System</div>
            <div className="rp-sub" style={{ marginTop: 6 }}>
              Receipt ID: <strong>{receiptId}</strong> &nbsp;|&nbsp; {timestamp}
            </div>
          </div>

          {/* Verdict */}
          <div className="rp-verdict">
            <div className="icon">{isFraud ? "🚨" : "✅"}</div>
            <div className="label" style={{ color: riskColor }}>{prediction}</div>
            <div className="badge" style={{ background: riskColor + "22", color: riskColor }}>{riskLabel}</div>
          </div>

          {/* Score + meter */}
          <div className="rp-score" style={{ color: riskColor }}>{risk_score}%</div>
          <div className="rp-score-label">Risk Score</div>
          <div className="meter-wrap">
            <div className="meter-fill" style={{ width: `${risk_score}%`, background: riskColor }} />
          </div>
          <div className="meter-legend">
            <span style={{ color: "#43d19e" }}>Low (0–29)</span>
            <span style={{ color: "#ffb347" }}>Medium (30–49)</span>
            <span style={{ color: "#ff6584" }}>High (50+)</span>
          </div>

          <div className="rp-divider" />

          {/* Transaction details */}
          <div className="section">
            <div className="section-title">💳 Transaction Details</div>
            <div className="rp-rows">
              <TxnRow label="Amount"           value={txn.transaction_amount ? `$${parseFloat(txn.transaction_amount).toLocaleString()}` : ""} />
              <TxnRow label="Type"             value={txn.transaction_type} />
              <TxnRow label="Merchant Category" value={txn.merchant_category} />
              <TxnRow label="Payment Channel"  value={txn.payment_channel} />
              <TxnRow label="Currency"         value={txn.currency} />
              <TxnRow label="Time of Day"      value={txn.time_of_day} />
              <TxnRow label="Day of Week"      value={txn.day_of_week} />
            </div>
          </div>

          <div className="rp-divider" />

          {/* Device & Location */}
          <div className="section">
            <div className="section-title">🌐 Device & Location</div>
            <div className="rp-rows">
              <TxnRow label="IP Address"            value={device.ip_address} />
              <TxnRow label="Device Type"           value={device.device_type} />
              <TxnRow label="Device Fingerprint"    value={device.device_match} />
              <TxnRow label="Current Location"      value={device.current_location} />
              <TxnRow label="Usual Location"        value={device.usual_location} />
              <TxnRow label="Distance from Usual"   value={device.distance_km ? `${parseFloat(device.distance_km).toLocaleString()} km` : ""} />
              <TxnRow label="Geographical Region"   value={device.geo_region} />
              <TxnRow label="IP Country Match"      value={device.ip_country_match} />
            </div>
          </div>

          {/* Risk flags */}
          {flags && flags.length > 0 && (
            <>
              <div className="rp-divider" />
              <div className="section">
                <div className="section-title">⚠️ Risk Indicators Detected</div>
                {flags.map((fl, i) => (
                  <div key={i} className={`rp-flag flag-${fl.level}`}>
                    <span className="flag-dot" />
                    {fl.label}
                  </div>
                ))}
              </div>
            </>
          )}

          {flags && flags.length === 0 && (
            <>
              <div className="rp-divider" />
              <div className="section">
                <div className="section-title">✅ Risk Indicators</div>
                <div className="rp-flag flag-low">
                  <span className="flag-dot" />
                  No significant risk indicators detected
                </div>
              </div>
            </>
          )}

          <div className="rp-divider" />

          {/* Conclusion */}
          <div className="rp-conclusion" style={{ borderLeft: `3px solid ${riskColor}` }}>
            {isFraud
              ? "⚠️ This transaction shows signs of fraudulent activity based on device, location, and transaction signals. Immediate review is recommended."
              : "✔️ This transaction appears legitimate. No critical fraud signals were detected."}
          </div>

          {/* Footer */}
          <div className="rp-footer">
            Generated by FraudGuard &nbsp;•&nbsp; {timestamp}<br />
            This is an automated risk analysis. Always verify with a human reviewer.
          </div>

        </div>
      </div>
    </div>
  );
}
