import React, { useEffect, useState } from 'react';
import api from './api';

function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get('/api/dashboard');
        setStats(response.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data");
      }
    };
    fetchStats();
  }, []);

  if (!stats) return <div>Loading...</div>;

  return (
    <div>
      <h2 className="mb-4">Dashboard</h2>
      <div className="row mb-4">
        <div className="col-md-4">
          <div className="card text-white bg-primary mb-3">
            <div className="card-header">Total Members</div>
            <div className="card-body">
              <h5 className="card-title display-4">{stats.total_members}</h5>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card text-white bg-success mb-3">
            <div className="card-header">Present Today</div>
            <div className="card-body">
              <h5 className="card-title display-4">{stats.present_today}</h5>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card text-white bg-danger mb-3">
            <div className="card-header">Absent Today</div>
            <div className="card-body">
              <h5 className="card-title display-4">{stats.absent_today}</h5>
            </div>
          </div>
        </div>
      </div>

      <h3>Recent Attendance</h3>
      <table className="table table-striped">
        <thead>
          <tr>
            <th>Name</th>
            <th>Time</th>
            <th>Status</th>
            <th>Confidence</th>
          </tr>
        </thead>
        <tbody>
          {stats.recent_attendance.map((record, index) => (
            <tr key={index}>
              <td>{record.name}</td>
              <td>{record.timestamp}</td>
              <td><span className={`badge bg-${record.status === 'present' ? 'success' : 'secondary'}`}>{record.status}</span></td>
              <td>{parseFloat(record.confidence).toFixed(2)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Dashboard;
