// File: server/config/db.js
const mysql = require('mysql2');
require('dotenv').config(); // Loads passwords from a .env file (safety first!)

// Create the connection pool
// (A pool is better than a single connection because it handles multiple users at once)
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',         // Default MySQL user (change if yours is different)
    password: '',         // Default is often empty, or 'root' / 'admin'
    database: 'healing_village_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Export the connection so other files can use it
module.exports = pool.promise();