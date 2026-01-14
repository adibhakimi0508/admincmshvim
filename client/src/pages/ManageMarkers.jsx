// File: client/src/pages/ManageMarkers.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './ManageMarkers.css';

const ManageMarkers = () => {
    // --- 1. STATE ---
    const [formData, setFormData] = useState({
        name: '',
        icon_type: '',
        poem_excerpt: '',
        description: '',
        coord_x: 0,
        coord_y: 0
    });

    const [markers, setMarkers] = useState([]);
    const [message, setMessage] = useState('');

    // Edit Mode State
    const [editingId, setEditingId] = useState(null); // If null, we are creating. If set, we are editing.

    // Gallery State
    const [selectedFile, setSelectedFile] = useState(null);
    const [selectedMarkerId, setSelectedMarkerId] = useState('');
    const [selectedMarkerImages, setSelectedMarkerImages] = useState([]);

    const navigate = useNavigate();

    // --- 2. DATA FETCHING ---
    const fetchMarkers = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/markers');
            setMarkers(res.data);
        } catch (err) { console.error(err); }
    };

    const fetchMarkerImages = async (markerId) => {
        if (!markerId) {
            setSelectedMarkerImages([]);
            return;
        }
        try {
            const res = await axios.get(`http://localhost:5000/api/markers/${markerId}/images`);
            setSelectedMarkerImages(res.data);
        } catch (err) { console.error(err); }
    };

    useEffect(() => { fetchMarkers(); }, []);

    // --- 3. FORM HANDLERS ---
    const handleMapClick = (e) => {
        const rect = e.target.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const xPercent = ((x / rect.width) * 100).toFixed(2);
        const yPercent = ((y / rect.height) * 100).toFixed(2);
        setFormData({ ...formData, coord_x: xPercent, coord_y: yPercent });
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // --- CREATE OR UPDATE MARKER ---
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (editingId) {
                // UPDATE MODE
                await axios.put(`http://localhost:5000/api/markers/${editingId}`, formData);
                setMessage(`✅ Updated "${formData.name}" successfully!`);
                setEditingId(null); // Exit edit mode
            } else {
                // CREATE MODE
                await axios.post('http://localhost:5000/api/markers', formData);
                setMessage('✅ Marker Created! Now you can upload images below.');
            }

            fetchMarkers(); // Refresh list

            // Reset Form
            setFormData({
                name: '', icon_type: '', poem_excerpt: '', description: '',
                coord_x: 0, coord_y: 0
            });
        } catch (err) {
            setMessage('❌ Error saving marker.');
        }
    };

    // --- EDIT MODE TRIGGER ---
    const handleEditClick = (marker) => {
        setEditingId(marker.id);
        // Populate form with existing data
        setFormData({
            name: marker.name,
            icon_type: marker.icon_type,
            poem_excerpt: marker.poem_excerpt,
            description: marker.description,
            coord_x: marker.coord_x, // Keep existing position
            coord_y: marker.coord_y
        });
        setMessage(`✏️ Editing "${marker.name}". Change details or click map to move.`);

        // Also select it for gallery management automatically
        setSelectedMarkerId(marker.id);
        fetchMarkerImages(marker.id);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setFormData({
            name: '', icon_type: '', poem_excerpt: '', description: '',
            coord_x: 0, coord_y: 0
        });
        setMessage('');
    };

    // --- DELETE HANDLER ---
    const handleDelete = async (id) => {
        if(!window.confirm("Delete this marker?")) return;
        await axios.delete(`http://localhost:5000/api/markers/${id}`);
        fetchMarkers();
        if (editingId === id) handleCancelEdit(); // If deleting the one being edited, cancel edit
    };

    // --- GALLERY HANDLERS (Same as before) ---
    const handleFileChange = (e) => setSelectedFile(e.target.files[0]);
    const handleMarkerSelect = (e) => {
        setSelectedMarkerId(e.target.value);
        fetchMarkerImages(e.target.value);
    };
    const handleUploadImage = async (e) => {
        e.preventDefault();
        if (!selectedFile || !selectedMarkerId) return alert("Select marker and file.");
        const data = new FormData();
        data.append('image', selectedFile);
        data.append('marker_id', selectedMarkerId);
        try {
            await axios.post('http://localhost:5000/api/upload', data, {headers: {'Content-Type': 'multipart/form-data'}});
            alert('✅ Image Uploaded!');
            setSelectedFile(null);
            fetchMarkerImages(selectedMarkerId);
        } catch (err) { alert('❌ Upload Failed'); }
    };
    const handleDeleteImage = async (imgId) => {
        if(!window.confirm("Delete photo?")) return;
        try {
            await axios.delete(`http://localhost:5000/api/images/${imgId}`);
            fetchMarkerImages(selectedMarkerId);
        } catch (err) { alert("Error deleting image"); }
    };

    return (
        <div className="cms-container">
            {/* SIDEBAR */}
            <div className="cms-sidebar">
                <button className="back-btn" onClick={() => navigate('/admin')}>← Back to Dashboard</button>

                {/* DYNAMIC HEADER */}
                <h2 style={{color: editingId ? '#e94560' : '#1a1a2e'}}>
                    {editingId ? '✏️ Edit Marker' : '1. Create Marker'}
                </h2>

                <form onSubmit={handleSubmit}>
                    <label>Location Name</label>
                    <input name="name" value={formData.name} onChange={handleInputChange} required />

                    <label>Icon Filename (No extension)</label>
                    <input
                        type="text"
                        name="icon_type"
                        value={formData.icon_type}
                        onChange={handleInputChange}
                        placeholder="e.g. blackgazebo, kt-ballroom"
                        required
                    />
                    <small style={{display:'block', marginBottom:'10px', color:'#666', fontSize:'12px'}}>
                        Preview shows on map as you type.
                    </small>

                    <label>Poem Excerpt</label>
                    <textarea name="poem_excerpt" value={formData.poem_excerpt} onChange={handleInputChange} />

                    <label>Description</label>
                    <textarea name="description" value={formData.description} onChange={handleInputChange} />

                    <div className="coord-box" style={{borderColor: editingId ? '#e94560' : '#90caf9'}}>
                        <small>{editingId ? 'Click map to MOVE marker' : 'Click map to SET location'}</small> <br/>
                        <b>X: {formData.coord_x}% | Y: {formData.coord_y}%</b>
                    </div>

                    <div style={{display:'flex', gap:'10px'}}>
                        <button type="submit" className="save-btn" style={{background: editingId ? '#e94560' : '#2e7d32'}}>
                            {editingId ? 'Update Marker' : 'Save Marker'}
                        </button>

                        {editingId && (
                            <button type="button" onClick={handleCancelEdit} style={{padding:'10px', cursor:'pointer'}}>
                                Cancel
                            </button>
                        )}
                    </div>

                    {message && <p className="msg">{message}</p>}
                </form>

                <hr className="divider"/>

                <h2>2. Manage Gallery</h2>
                <div className="upload-form">
                    <label>Select Marker to Edit:</label>
                    <select value={selectedMarkerId} onChange={handleMarkerSelect} required>
                        <option value="">-- Choose Marker --</option>
                        {markers.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                    </select>

                    {selectedMarkerId && (
                        <form onSubmit={handleUploadImage} style={{marginTop: '15px'}}>
                            <div style={{display: 'flex', gap: '5px'}}>
                                <input type="file" onChange={handleFileChange} accept="image/*" required />
                                <button type="submit" className="upload-btn" style={{width: 'auto'}}>Upload</button>
                            </div>
                        </form>
                    )}

                    {selectedMarkerImages.length > 0 && (
                        <div className="gallery-preview">
                            <div className="img-grid">
                                {selectedMarkerImages.map(img => (
                                    <div key={img.id} className="img-card">
                                        <img src={`http://localhost:5000${img.image_path}`} alt="thumb" />
                                        <button onClick={() => handleDeleteImage(img.id)} className="img-del-btn">&times;</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="marker-list">
                    <h3>Existing Markers</h3>
                    <ul>
                        {markers.map(m => (
                            <li key={m.id} style={{background: editingId === m.id ? '#ffebee' : 'transparent'}}>
                                <span>{m.name}</span>
                                <div>
                                    {/* EDIT BUTTON */}
                                    <button onClick={() => handleEditClick(m)} className="edit-btn" title="Edit">✏️</button>
                                    {/* DELETE BUTTON */}
                                    <button onClick={() => handleDelete(m.id)} className="del-btn" title="Delete">🗑️</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* MAP AREA */}
            <div className="cms-map-area">
                <div className="map-wrapper">
                    <img src="/base_map.jpeg" alt="Map" className="interactive-map" onClick={handleMapClick} />

                    {/* Ghost Preview (Editable Position) */}
                    <div
                        className="pin-preview"
                        style={{
                            left: `${formData.coord_x}%`,
                            top: `${formData.coord_y}%`,
                            transform: formData.icon_type ? 'translate(-50%, -50%)' : 'translate(-50%, -100%)'
                        }}
                    >
                        {formData.icon_type ? (
                            <img
                                src={`/assets/icons/${formData.icon_type}.png`}
                                alt="preview"
                                style={{ width: '150px', opacity: 0.6, pointerEvents: 'none' }}
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.parentElement.innerHTML = '📍';
                                }}
                            />
                        ) : '📍'}
                    </div>

                    {/* Existing Pins */}
                    {markers.map(m => (
                        // If we are editing this marker, hide the "Real" pin so only the Ghost pin shows
                        editingId !== m.id && (
                            <div
                                key={m.id}
                                className="existing-pin"
                                style={{ left: `${m.coord_x}%`, top: `${m.coord_y}%` }}
                                title={m.name}
                            ></div>
                        )
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ManageMarkers;