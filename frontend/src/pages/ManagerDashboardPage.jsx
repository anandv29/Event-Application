import { useState, useEffect } from 'react';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import api from '../../api/axios';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export default function ManagerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/dashboard/')
      .then(res => setData(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen">Loading dashboard...</div>;
  if (!data) return <div className="auth-error">Failed to load analytics.</div>;

  const occupancyChartData = {
    labels: data.occupancy.map(e => e.title),
    datasets: [
      {
        label: 'Fill Rate (%)',
        data: data.occupancy.map(e => e.fill_rate),
        backgroundColor: 'rgba(99, 102, 241, 0.6)',
        borderColor: 'rgb(99, 102, 241)',
        borderWidth: 1,
      }
    ]
  };

  const statusChartData = {
    labels: data.status_distribution.map(s => s.status.toUpperCase()),
    datasets: [
      {
        data: data.status_distribution.map(s => s.count),
        backgroundColor: [
          'rgba(34, 197, 94, 0.6)',
          'rgba(239, 68, 68, 0.6)',
          'rgba(234, 179, 8, 0.6)'
        ],
        borderWidth: 1,
      }
    ]
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', color: '#fff' }}>
      <h2 style={{ marginBottom: '2rem' }}>Analytics Dashboard</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '3rem' }}>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '12px' }}>
          <h3>Total Events</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#6366f1' }}>{data.overview.total_events}</p>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '12px' }}>
          <h3>Total Registrations</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#22c55e' }}>{data.overview.total_registrations}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '12px' }}>
          <h3 style={{ marginBottom: '1rem' }}>Occupancy Rates (Top 5)</h3>
          <Bar data={occupancyChartData} options={{ responsive: true, scales: { y: { max: 100 } } }} />
        </div>
        
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '12px' }}>
          <h3 style={{ marginBottom: '1rem' }}>Registration Status</h3>
          <div style={{ maxWidth: '300px', margin: '0 auto' }}>
            <Pie data={statusChartData} />
          </div>
        </div>
      </div>
    </div>
  );
}
