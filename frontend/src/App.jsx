import { useEffect, useState } from 'react'
import api from './api/axios.js'
import './App.css'

function App() {
  const [healthData, setHealthData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    // When the component mounts, ask Django for data!
    const fetchHealth = async () => {
      try {
        const response = await api.get('/health/');
        setHealthData(response.data);
      } catch (err) {
        console.error("Fetch error:", err);
        setError(true);
      }
    };

    fetchHealth();
  }, []);

  return (
    <div className="App">
      <h1>Event Management System</h1>
      <div className="status-box">
        <h2>Backend Connection Status:</h2>

        {error ? (
          <p style={{color: 'red'}}>❌ Failed to connect to Django. Check CORS or server status.</p>
        ) : healthData ? (
          <div style={{color: 'green'}}>
            <p>✅ Connection Successful!</p>
            <p><strong>Django says:</strong> {healthData.message}</p>
          </div>
        ) : (
          <p>Loading...</p>
        )}
      </div>
    </div>
  )
}

export default App
