// File: client/src/pages/PublicMap.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './PublicMap.css';

const PublicMap = () => {
    // --- 1. STATE ---
    const [markers, setMarkers] = useState([]);
    const [selectedMarker, setSelectedMarker] = useState(null);
    const [popupSide, setPopupSide] = useState('right');
    const [loading, setLoading] = useState(true);

    // Dynamic Map Background
    const [mapBg, setMapBg] = useState('/base_map.jpeg'); // Default fallback

    // Gallery State
    const [galleryImages, setGalleryImages] = useState([]);
    const [currentImgIndex, setCurrentImgIndex] = useState(0);

    // --- 2. INITIAL DATA FETCHING ---
    useEffect(() => {
        const fetchData = async () => {
            try {
                // A. Fetch Map Image Setting
                const mapRes = await axios.get('http://localhost:5000/api/settings/map');
                const path = mapRes.data.mapPath;
                // If path starts with /uploads, it needs the server URL. If it's a local file, keep as is.
                if (path && path.startsWith('/uploads')) {
                    setMapBg(`http://localhost:5000${path}`);
                } else if (path) {
                    setMapBg(path);
                }

                // B. Fetch Markers
                const markerRes = await axios.get('http://localhost:5000/api/markers');
                setMarkers(markerRes.data);

                setLoading(false);
            } catch (err) {
                console.error("Error initializing map:", err);
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // --- 3. GALLERY FETCHING ---
    useEffect(() => {
        if (selectedMarker) {
            axios.get(`http://localhost:5000/api/markers/${selectedMarker.id}/images`)
                .then(res => {
                    if(res.data.length > 0) {
                        setGalleryImages(res.data.map(img => `http://localhost:5000${img.image_path}`));
                    } else {
                        // If no images, use a placeholder or empty array
                        setGalleryImages(['https://via.placeholder.com/600x400?text=No+Images+Uploaded']);
                    }
                    setCurrentImgIndex(0);
                })
                .catch(err => console.error("Gallery fetch error:", err));
        }
    }, [selectedMarker]);

    // --- 4. HANDLERS ---
    const handleMarkerClick = async (marker) => {
        // Determine side: If marker is on the right (>55%), popup slides in from Left.
        const isRightSide = parseFloat(marker.coord_x) > 55;
        setPopupSide(isRightSide ? 'left' : 'right');

        setSelectedMarker(marker);

        // Analytics: Count the click
        try {
            await axios.post(`http://localhost:5000/api/markers/${marker.id}/click`);
        } catch (err) { console.error("Analytics error", err); }
    };

    const handleClose = () => {
        setSelectedMarker(null);
        setGalleryImages([]);
    };

    const nextImage = () => {
        setGalleryImages(prev => {
            const nextIdx = (currentImgIndex + 1) % prev.length;
            setCurrentImgIndex(nextIdx);
            return prev;
        });
    };

    const prevImage = () => {
        setGalleryImages(prev => {
            const prevIdx = currentImgIndex === 0 ? prev.length - 1 : currentImgIndex - 1;
            setCurrentImgIndex(prevIdx);
            return prev;
        });
    };

    if (loading) return <div id="loading-screen"><div className="spinner"></div></div>;

    return (
        <div className="public-body">

            {/* --- MAP CONTAINER --- */}
            {/* 'pins-hidden' class fades out other pins when a popup is open */}
            <div className={`map-container ${selectedMarker ? 'pins-hidden' : ''}`}>

                {/* Dynamic Background Image */}
                <img src={mapBg} alt="Map Background" className="map-bg" />

                {markers.map((marker) => (
                    <React.Fragment key={marker.id}>
                        {/* LAYER 1: The Visual Building Icon */}
                        {/* Uses custom size and z-index from database */}
                        <div
                            className={`icon ${selectedMarker?.id === marker.id ? 'active' : ''}`}
                            style={{
                                left: `${marker.coord_x}%`,
                                top: `${marker.coord_y}%`,
                                width: `${marker.icon_size || 150}px`, // Default 150 if missing
                                zIndex: marker.z_index || 10            // Default 10 if missing
                            }}
                        >
                            <img
                                src={`/assets/icons/${marker.icon_type}.png`}
                                alt={marker.name}
                                onError={(e) => e.target.style.display='none'}
                            />
                        </div>

                        {/* LAYER 2: The Clickable Pin */}
                        {/* Always sits slightly above the icon (+1 z-index) */}
                        <div
                            className="pin"
                            style={{
                                left: `${marker.coord_x}%`,
                                top: `${marker.coord_y}%`,
                                zIndex: (marker.z_index || 10) + 1
                            }}
                            onClick={() => handleMarkerClick(marker)}
                        >
                            <img src="/assets/icons/pin.png" alt="Pin" />
                        </div>
                    </React.Fragment>
                ))}
            </div>

            {/* --- SLIDE-IN POPUP --- */}
            <div className={`popup ${selectedMarker ? 'show' : ''} ${popupSide}`}>
                <button className="close-btn" onClick={handleClose}>✕</button>

                {selectedMarker && (
                    <div className="popup-content">

                        {/* Gallery Section (Cinema Mode) */}
                        <div className="gallery">
                            {galleryImages.length > 1 && (
                                <button className="nav-btn" id="prevImg" onClick={prevImage}>‹</button>
                            )}

                            <img
                                id="galleryImg"
                                src={galleryImages[currentImgIndex]}
                                alt="Gallery Preview"
                            />

                            {galleryImages.length > 1 && (
                                <button className="nav-btn" id="nextImg" onClick={nextImage}>›</button>
                            )}
                        </div>

                        {/* Text Content */}
                        <div id="popupText">
                            <h2>{selectedMarker.name}</h2>
                            {selectedMarker.poem_excerpt && (
                                <span className="poem">"{selectedMarker.poem_excerpt}"</span>
                            )}
                            <p className="desc-text">{selectedMarker.description}</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Admin Shortcut (Bottom Right) */}
            <a href="/login" style={{
                position:'fixed', bottom:10, right:10,
                opacity:0.4, fontSize:'12px', color:'#333',
                textDecoration:'none', background:'rgba(255,255,255,0.7)',
                padding:'2px 5px', borderRadius:'4px'
            }}>
                Admin Login
            </a>
        </div>
    );
};

export default PublicMap;