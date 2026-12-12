import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export default function GlucoseChart({ trend }) {
  if (!trend || trend.length === 0) {
    return null;
  }

  return (
    <div className="card">
      <h3>Month-to-Date Glucose Trend (mg/dl)</h3>
      <p className="subtitle">Daily average, highest, and lowest readings</p>
      <div style={{ width: '100%', height: 280, marginTop: '1rem' }}>
        <ResponsiveContainer>
          <LineChart data={trend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis domain={[40, 'auto']} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="average"
              name="Daily Avg"
              stroke="#2563eb"
              strokeWidth={2.5}
              dot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="highest"
              name="Highest"
              stroke="#dc2626"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
            <Line
              type="monotone"
              dataKey="lowest"
              name="Lowest"
              stroke="#16a34a"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
