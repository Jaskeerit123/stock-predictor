import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

function AccuracyDashboard() {
  const [overall, setOverall] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/accuracy`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setOverall(data);
        }
      })
      .catch(() => setError("Couldn't reach the server."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="dashboard-note">Loading accuracy...</p>;

  if (error) {
    return (
      <div className="dashboard">
        <h3>Accuracy Dashboard</h3>
        <p className="dashboard-note">{error}</p>
      </div>
    );
  }

  if (!overall || overall.totalResolved === 0) {
    return (
      <div className="dashboard">
        <h3>Accuracy Dashboard</h3>
        <p className="dashboard-note">
          No predictions resolved yet. Predictions get graded automatically once they're at
          least a day old — check back after the app's been making predictions for a day or two.
        </p>
      </div>
    );
  }

  const correct = overall.correct;
  const incorrect = overall.totalResolved - overall.correct;
  const chartData = [
    { name: "Correct", count: correct, fill: "#2F9E44" },
    { name: "Incorrect", count: incorrect, fill: "#D32F2F" },
  ];

  return (
    <div className="dashboard">
      <h3>Accuracy Dashboard</h3>
      <p className="dashboard-summary">
        {Math.round(overall.accuracy * 100)}% accuracy across {overall.totalResolved} resolved
        predictions
      </p>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={chartData} layout="vertical">
          <XAxis type="number" allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={70} />
          <Tooltip />
          <Bar dataKey="count">
            {chartData.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default AccuracyDashboard;
