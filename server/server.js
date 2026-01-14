// File: server/server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');          // <--- CRITICAL: Handles folder creation
const multer = require('multer');  // <--- CRITICAL: Handles file uploads
const db = require('./config/db'); // Database connection

const app = express();
const PORT = 5000;

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());
// Serve the 'uploads' folder publicly so the frontend can see the images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- MULTER CONFIGURATION (Image Uploads) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = './uploads';
        // Check if folder exists, if not, create it
        if (!fs.existsSync(dir)){
            fs.mkdirSync(dir);
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        // Create unique filename: "marker-123456789-myimage.jpg"
        cb(null, `marker-${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`);
    }
});
const upload = multer({ storage: storage });

// --- API ROUTES ---

// 1. Test Route
app.get('/', (req, res) => {
    res.send('Healing Village CMS API is running...');
});

// 2. GET All Markers
app.get('/api/markers', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM map_markers');
        res.json(rows);
    } catch (error) {
        console.error("GET Markers Error:", error);
        res.status(500).json({ message: 'Server Error fetching markers' });
    }
});

// 3. CREATE New Marker
app.post('/api/markers', async (req, res) => {
    const { name, icon_type, poem_excerpt, description, coord_x, coord_y } = req.body;
    try {
        const sql = `INSERT INTO map_markers (name, icon_type, poem_excerpt, description, coord_x, coord_y) VALUES (?, ?, ?, ?, ?, ?)`;
        await db.query(sql, [name, icon_type, poem_excerpt, description, coord_x, coord_y]);
        res.status(201).json({ message: 'Marker added successfully' });
    } catch (error) {
        console.error("CREATE Marker Error:", error);
        res.status(500).json({ message: 'Error adding marker' });
    }
});

// 4. DELETE Marker
app.delete('/api/markers/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM map_markers WHERE id = ?', [req.params.id]);
        res.json({ message: 'Marker deleted' });
    } catch (error) {
        console.error("DELETE Marker Error:", error);
        res.status(500).json({ message: 'Error deleting marker' });
    }
});

// 5. ANALYTICS: Count Click
app.post('/api/markers/:id/click', async (req, res) => {
    try {
        await db.query('UPDATE map_markers SET click_count = click_count + 1 WHERE id = ?', [req.params.id]);
        res.json({ message: 'Click counted!' });
    } catch (error) {
        console.error("Analytics Error:", error);
        res.status(500).json({ message: 'Error updating analytics' });
    }
});

// 6. ADMIN LOGIN
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM admin WHERE username = ?', [username]);
        if (users.length === 0) return res.status(401).json({ message: 'Invalid Credentials' });

        const user = users[0];
        // Note: Use bcrypt in production!
        if (password === user.password_hash) {
            res.json({ message: 'Login Successful', user: { id: user.id, username: user.username } });
        } else {
            res.status(401).json({ message: 'Invalid Credentials' });
        }
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// 7. UPLOAD IMAGE (The part that was failing)
app.post('/api/upload', upload.single('image'), async (req, res) => {
    // Debugging: Print what the server received
    console.log("File Received:", req.file);
    console.log("Body Received:", req.body);

    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }

    const { marker_id } = req.body;
    // Store path with forward slashes for web compatibility
    const image_path = `/uploads/${req.file.filename}`;

    try {
        await db.query('INSERT INTO gallery_images (marker_id, image_path) VALUES (?, ?)',
            [marker_id, image_path]);

        res.json({ message: 'Image uploaded!', path: image_path });
    } catch (error) {
        console.error("Database Save Error:", error);
        res.status(500).json({ message: 'Database error saving image' });
    }
});

// 8. GET IMAGES for a Marker
// CHANGE THIS IN server.js
app.get('/api/markers/:id/images', async (req, res) => {
    try {
        // We added 'id' so we can delete specific images later
        const [rows] = await db.query('SELECT id, image_path FROM gallery_images WHERE marker_id = ?', [req.params.id]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching images' });
    }
});

// 9. DELETE IMAGE
app.delete('/api/images/:id', async (req, res) => {
    try {
        // 1. Get the file path first so we can delete the file from the folder
        const [rows] = await db.query('SELECT image_path FROM gallery_images WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Image not found' });

        const filePath = `.${rows[0].image_path}`; // Convert "/uploads/..." to "./uploads/..."

        // 2. Delete from Database
        await db.query('DELETE FROM gallery_images WHERE id = ?', [req.params.id]);

        // 3. Delete from "uploads" folder (Optional but keeps your folder clean)
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        res.json({ message: 'Image deleted' });
    } catch (error) {
        console.error("Delete Image Error:", error);
        res.status(500).json({ message: 'Error deleting image' });
    }
});

// UPDATE Existing Marker
app.put('/api/markers/:id', async (req, res) => {
    const { name, icon_type, poem_excerpt, description, coord_x, coord_y } = req.body;
    try {
        const sql = `UPDATE map_markers SET name=?, icon_type=?, poem_excerpt=?, description=?, coord_x=?, coord_y=? WHERE id=?`;
        await db.query(sql, [name, icon_type, poem_excerpt, description, coord_x, coord_y, req.params.id]);
        res.json({ message: 'Marker updated successfully' });
    } catch (error) {
        console.error("Update Error:", error);
        res.status(500).json({ message: 'Error updating marker' });
    }
});

// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});