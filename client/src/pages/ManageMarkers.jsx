// File: client/src/pages/ManageMarkers.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './ManageMarkers.css';

const ManageMarkers = () => {
    // --- STATE ---
    const [formData, setFormData] = useState({
        name: '', icon_type: '', poem_excerpt: '', description: '',
        coord_x: 0, coord_y: 0, icon_size: 150, z_index: 10
    });
    const [markers, setMarkers] = useState([]);
    const [message, setMessage] = useState('');
    const [editingId, setEditingId] = useState(null);

    // Gallery State
    const [selectedFile, setSelectedFile] = useState(null);
    const [selectedMarkerId, setSelectedMarkerId] = useState('');
    const [selectedMarkerImages, setSelectedMarkerImages] = useState([]);

    // Map Background State
    const [mapBg, setMapBg] = useState('/base_map.jpeg');
    const [mapFile, setMapFile] = useState(null);

    const navigate = useNavigate();

    // --- DATA FETCHING ---
    const fetchMarkers = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/markers');
            setMarkers(res.data);
        } catch (err) { console.error(err); }
    };

    const fetchMarkerImages = async (markerId) => {
        if (!markerId) { setSelectedMarkerImages([]); return; }
        try {
            const res = await axios.get(`http://localhost:5000/api/markers/${markerId}/images`);
            setSelectedMarkerImages(res.data);
        } catch (err) { console.error(err); }
    };

    const fetchMapSettings = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/settings/map');
            const path = res.data.mapPath;
            if (path && path.startsWith('/uploads')) {
                setMapBg(`http://localhost:5000${path}`);
            } else if (path) {
                setMapBg(path);
            }
        } catch (err) { console.error("Error fetching map bg", err); }
    };

    useEffect(() => {
        fetchMarkers();
        fetchMapSettings();
    }, []);

    // --- MARKER FORM HANDLERS ---
    const handleMapClick = (e) => {
        const rect = e.target.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width * 100).toFixed(2);
        const y = ((e.clientY - rect.top) / rect.height * 100).toFixed(2);
        setFormData({ ...formData, coord_x: x, coord_y: y });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await axios.put(`http://localhost:5000/api/markers/${editingId}`, formData);
                setMessage(`✅ Updated "${formData.name}"!`);
                setEditingId(null);
            } else {
                await axios.post('http://localhost:5000/api/markers', formData);
                setMessage('✅ Marker Created!');
            }
            fetchMarkers();
            setFormData({ name: '', icon_type: '', poem_excerpt: '', description: '', coord_x: 0, coord_y: 0, icon_size: 150, z_index: 10 });
        } catch (err) { setMessage('❌ Error saving marker.'); }
    };

    const handleEditClick = (m) => {
        setEditingId(m.id);
        setFormData({ ...m });
        // Auto-select for gallery too
        setSelectedMarkerId(m.id);
        fetchMarkerImages(m.id);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setFormData({ name: '', icon_type: '', poem_excerpt: '', description: '', coord_x: 0, coord_y: 0, icon_size: 150, z_index: 10 });
    };

    const handleDelete = async (id) => {
        if(window.confirm("Delete marker?")) { await axios.delete(`http://localhost:5000/api/markers/${id}`); fetchMarkers(); }
    };

    // --- GALLERY HANDLERS (RESTORED) ---
    const handleMarkerSelect = (e) => {
        setSelectedMarkerId(e.target.value);
        fetchMarkerImages(e.target.value);
    };

    const handleFileChange = (e) => setSelectedFile(e.target.files[0]);

    const handleUploadImage = async (e) => {
        e.preventDefault();
        if (!selectedFile || !selectedMarkerId) return alert("Select marker & file.");
        const data = new FormData();
        data.append('image', selectedFile);
        data.append('marker_id', selectedMarkerId);
        try {
            await axios.post('http://localhost:5000/api/upload', data, {headers: {'Content-Type': 'multipart/form-data'}});
            alert('✅ Image Uploaded!');
            setSelectedFile(null);
            // Clear file input manually if needed
            e.target.reset();
            fetchMarkerImages(selectedMarkerId);
        } catch (err) { alert('❌ Upload Failed'); }
    };

    const handleDeleteImage = async (imgId) => {
        if(!window.confirm("Delete photo?")) return;
        try { await axios.delete(`http://localhost:5000/api/images/${imgId}`); fetchMarkerImages(selectedMarkerId); } catch (err) { alert("Error deleting image"); }
    };

    // --- MAP BACKGROUND HANDLER ---
    const handleMapUpload = async (e) => {
        e.preventDefault();
        if (!mapFile) return alert("Please select a map image first.");
        const data = new FormData();
        data.append('map_image', mapFile);
        try {
            const res = await axios.post('http://localhost:5000/api/settings/map', data, { headers: { 'Content-Type': 'multipart/form-data' } });
            alert("✅ Map Updated!");
            setMapBg(`http://localhost:5000${res.data.mapPath}?v=${Date.now()}`);
        } catch (err) { alert("❌ Error updating map"); }
    };

    return (
        <div className="cms-container">
            <div className="cms-sidebar">
                <button className="back-btn" onClick={() => navigate('/admin')}>← Back to Dashboard</button>

                {/* 1. MARKER FORM */}
                <h2 style={{color: editingId ? '#e94560' : '#1a1a2e'}}>{editingId ? '✏️ Edit Marker' : '1. Create Marker'}</h2>
                <form onSubmit={handleSubmit}>
                    <label>Location Name</label>
                    <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />

                    <label>Icon Filename</label>
                    <input value={formData.icon_type} onChange={e => setFormData({...formData, icon_type: e.target.value})} required />

                    <div style={{display:'flex', gap:'10px'}}>
                        <div style={{flex:1}}>
                            <label>Size: {formData.icon_size}</label>
                            <input type="range" min="50" max="500" value={formData.icon_size} onChange={e => setFormData({...formData, icon_size: parseInt(e.target.value)})} />
                        </div>
                        <div style={{width:'60px'}}>
                            <label>Layer</label>
                            <input type="number" value={formData.z_index} onChange={e => setFormData({...formData, z_index: parseInt(e.target.value)})} />
                        </div>
                    </div>

                    <label>Poem</label><textarea value={formData.poem_excerpt} onChange={e => setFormData({...formData, poem_excerpt: e.target.value})} />
                    <label>Desc</label><textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />

                    <div style={{display:'flex', gap:'10px', marginTop:'10px'}}>
                        <button type="submit" className="save-btn">{editingId ? 'Update' : 'Save'}</button>
                        {editingId && <button type="button" onClick={handleCancelEdit}>Cancel</button>}
                    </div>
                    {message && <p className="msg">{message}</p>}
                </form>

                <hr className="divider"/>

                {/* 2. GALLERY SETTINGS (RESTORED) */}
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
                            <label>Add New Photo:</label>
                            <div style={{display: 'flex', gap: '5px'}}>
                                <input type="file" onChange={handleFileChange} accept="image/*" required />
                                <button type="submit" className="upload-btn" style={{width: 'auto'}}>Upload</button>
                            </div>
                        </form>
                    )}

                    {selectedMarkerImages.length > 0 && (
                        <div className="gallery-preview">
                            <h4>Current Photos ({selectedMarkerImages.length})</h4>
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

                <hr className="divider"/>

                {/* 3. MAP SETTINGS */}
                <h2>3. Map Settings</h2>
                <form onSubmit={handleMapUpload} style={{background:'#e3f2fd', padding:'10px', borderRadius:'5px'}}>
                    <label>Change Background Map:</label>
                    <input type="file" onChange={e => setMapFile(e.target.files[0])} accept="image/*" required />
                    <button type="submit" className="upload-btn" style={{marginTop:'5px', background:'#1976d2'}}>Update Map 🌍</button>
                </form>

                {/* MARKER LIST */}
                <div className="marker-list">
                    <h3>Markers List</h3>
                    <ul>
                        {markers.map(m => (
                            <li key={m.id}>
                                <span>{m.name}</span>
                                <div>
                                    <button onClick={() => handleEditClick(m)} className="edit-btn">✏️</button>
                                    <button onClick={() => handleDelete(m.id)} className="del-btn">🗑️</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            <div className="cms-map-area">
                <div className="map-wrapper">
                    {/* DYNAMIC MAP IMAGE */}
                    <img src={mapBg} alt="Map" className="interactive-map" onClick={handleMapClick} />

                    {/* PREVIEW PIN */}
                    <div className="pin-preview" style={{
                        left: `${formData.coord_x}%`, top: `${formData.coord_y}%`,
                        transform: formData.icon_type ? 'translate(-50%, -50%)' : 'translate(-50%, -100%)',
                        zIndex: formData.z_index + 100
                    }}>
                        {formData.icon_type ? <img src={`/assets/icons/${formData.icon_type}.png`} style={{width:`${formData.icon_size}px`, opacity:0.6}} onError={(e)=>e.target.style.display='none'} /> : '📍'}
                    </div>

                    {/* EXISTING MARKERS */}
                    {markers.map(m => (
                        editingId !== m.id && (
                            <div key={m.id}>
                                {m.icon_type && <img src={`/assets/icons/${m.icon_type}.png`} style={{
                                    position:'absolute', left:`${m.coord_x}%`, top:`${m.coord_y}%`,
                                    width:`${m.icon_size}px`, zIndex: m.z_index, transform:'translate(-50%, -50%)', pointerEvents:'none'
                                }} />}
                                <div className="existing-pin" style={{left:`${m.coord_x}%`, top:`${m.coord_y}%`, zIndex: m.z_index+1}}></div>
                            </div>
                        )
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ManageMarkers;