// File: client/src/pages/AdminDashboard.jsx
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import './AdminDashboard.css';

const AdminDashboard = () => {
    // 1. State for Data and Loading
    const [markers, setMarkers] = useState([]);
    const [stats, setStats] = useState({ totalClicks: 0, topLocation: 'N/A' });
    const [loading, setLoading] = useState(true);

    // 2. Navigation Hook
    const navigate = useNavigate();

    // 3. Fetch Data on Page Load
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Adjust URL if your server runs on a different port
                const res = await axios.get('http://localhost:5000/api/markers');
                setMarkers(res.data);
                calculateStats(res.data);
                setLoading(false);
            } catch (err) {
                console.error("Error fetching data:", err);
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // 4. Helper: Calculate Analytics
    const calculateStats = (data) => {
        if (data.length === 0) return;

        // Sum up all clicks
        const total = data.reduce((sum, marker) => sum + (marker.click_count || 0), 0);

        // Find the marker with the highest clicks
        const topSpot = data.reduce((prev, current) => {
            return (prev.click_count > current.click_count) ? prev : current;
        });

        setStats({
            totalClicks: total,
            topLocation: topSpot.name
        });
    };

    // 5. Logout Function
    const handleLogout = () => {
        // Remove the security token
        localStorage.removeItem('adminAuth');
        // Redirect to Login Page
        navigate('/login');
    };

    if (loading) return <div className="loading">Loading Dashboard...</div>;

    return (
        <div className="dashboard-container">
            {/* --- SIDEBAR --- */}
            <aside className="sidebar">
                <h2>Admin Panel</h2>
                <nav>
                    {/* Active Button (Dashboard) */}
                    <button className="active">📊 Dashboard</button>

                    {/* Link to Manage Page */}
                    <Link to="/manage">
                        <button>📍 Manage Markers</button>
                    </Link>

                    {/* Logout Button */}
                    <button className="logout" onClick={handleLogout}>
                        🚪 Logout
                    </button>
                </nav>
            </aside>

            {/* --- MAIN CONTENT --- */}
            <main className="main-content">
                <header>
                    <h1>Healing Village Analytics</h1>
                </header>

                {/* Stats Cards */}
                <section className="stats-grid">
                    <div className="card">
                        <h3>Total Interactions</h3>
                        <p className="number">{stats.totalClicks}</p>
                    </div>
                    <div className="card highlight">
                        <h3>Most Popular Spot</h3>
                        <p className="number">{stats.topLocation}</p>
                    </div>
                </section>

                {/* Data Table */}
                <section className="data-table-section">
                    <h2>Current Map Markers</h2>
                    <table>
                        <thead>
                        <tr>
                            <th>Name</th>
                            <th>Type</th>
                            <th>Clicks</th>
                            <th>Coordinates (X, Y)</th>
                        </tr>
                        </thead>
                        <tbody>
                        {markers.map((marker) => (
                            <tr key={marker.id}>
                                <td>{marker.name}</td>
                                <td>
                                        <span className={`tag ${marker.icon_type}`}>
                                            {marker.icon_type}
                                        </span>
                                </td>
                                <td>{marker.click_count}</td>
                                <td>{marker.coord_x}%, {marker.coord_y}%</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </section>
            </main>
        </div>
    );
};

export default AdminDashboard;