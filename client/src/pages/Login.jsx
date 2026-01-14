import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Login.css'; // We'll style it briefly

const Login = () => {
    const [creds, setCreds] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setCreds({ ...creds, [e.target.name]: e.target.value });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post('http://localhost:5000/api/login', creds);
            if (res.data.message === 'Login Successful') {
                // Save "logged in" state to LocalStorage (Simple Auth)
                localStorage.setItem('adminAuth', 'true');
                navigate('/admin'); // Redirect to Dashboard
            }
        } catch (err) {
            setError('Invalid Username or Password');
        }
    };

    return (
        <div className="login-container">
            <div className="login-box">
                <h2>Admin Portal 🔒</h2>
                <form onSubmit={handleLogin}>
                    <input
                        type="text"
                        name="username"
                        placeholder="Username"
                        onChange={handleChange}
                        required
                    />
                    <input
                        type="password"
                        name="password"
                        placeholder="Password"
                        onChange={handleChange}
                        required
                    />
                    <button type="submit">Login</button>
                </form>
                {error && <p className="error-msg">{error}</p>}
            </div>
        </div>
    );
};

export default Login;