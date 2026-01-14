// client/src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AdminDashboard from './pages/AdminDashboard';
import ManageMarkers from './pages/ManageMarkers';
import PublicMap from './pages/PublicMap';
import Login from './pages/Login';

// A simple wrapper to check if user is logged in
const PrivateRoute = ({ children }) => {
    const isAuthenticated = localStorage.getItem('adminAuth') === 'true';
    return isAuthenticated ? children : <Navigate to="/login" />;
};

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<PublicMap />} />
                <Route path="/login" element={<Login />} />

                {/* PROTECTED ROUTES */}
                <Route path="/admin" element={
                    <PrivateRoute><AdminDashboard /></PrivateRoute>
                } />
                <Route path="/manage" element={
                    <PrivateRoute><ManageMarkers /></PrivateRoute>
                } />
            </Routes>
        </Router>
    );
}

export default App;