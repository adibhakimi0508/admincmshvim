import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './PublicMap.css'; // This will contain your ported styles

const PublicMap = () => {
    const [markers, setMarkers] = useState([]);
    const [selectedMarker, setSelectedMarker] = useState(null);
    const [popupSide, setPopupSide] = useState('right'); // 'left' or 'right'
    const [loading, setLoading] = useState(true);

    // Gallery State
    const [galleryImages, setGalleryImages] = useState([]);
    const [currentImgIndex, setCurrentImgIndex] = useState(0);

    // 1. Fetch Markers on Load
    useEffect(() => {
        axios.get('http://localhost:5000/api/markers')
            .then(res => {
                setMarkers(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, []);

    // 2. Fetch Images when a marker is clicked
    useEffect(() => {
        if (selectedMarker) {
            axios.get(`http://localhost:5000/api/markers/${selectedMarker.id}/images`)
                .then(res => {
                    if(res.data.length > 0) {
                        setGalleryImages(res.data.map(img => `http://localhost:5000${img.image_path}`));
                    } else {
                        setGalleryImages(['https://via.placeholder.com/600x400?text=No+Images+Uploaded']);
                    }
                    setCurrentImgIndex(0);
                });
        }
    }, [selectedMarker]);

    // 3. Handle Interactions
    const handleMarkerClick = async (marker) => {
        // Determine side: If marker is on the right (>50%), popup goes Left.
        // Note: Coordinates are stored as %.
        const isRightSide = parseFloat(marker.coord_x) > 55;
        setPopupSide(isRightSide ? 'left' : 'right');

        setSelectedMarker(marker);

        // Track Analytics
        try {
            await axios.post(`http://localhost:5000/api/markers/${marker.id}/click`);
        } catch (err) { console.error(err); }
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
        <div className="public-body"> {/* Wrapper to match original body styling */}

            {/* The Map Container */}
            <div className={`map-container ${selectedMarker ? 'pins-hidden' : ''}`}>
                <img src="/base_map.jpeg" alt="Map Background" className="map-bg" />

                {markers.map((marker) => (
                    <React.Fragment key={marker.id}>
                        {/* LAYER 1: The Icon (Hidden until active/hover logic implies it) */}
                        {/* Note: Original code had specific PNGs for icons.
                            We map 'icon_type' to assets here. */}
                        <div
                            className={`icon ${selectedMarker?.id === marker.id ? 'active' : ''}`}
                            style={{ left: `${marker.coord_x}%`, top: `${marker.coord_y}%` }}
                        >
                            {/* Assuming you have these images in public/assets/icons/ */}
                            <img src={`/assets/icons/${marker.icon_type}.png`} alt={marker.name}
                                 onError={(e) => e.target.style.display='none'} // Hide if missing
                            />
                        </div>

                        {/* LAYER 2: The Red Pin (Clickable) */}
                        <div
                            className="pin"
                            style={{ left: `${marker.coord_x}%`, top: `${marker.coord_y}%` }}
                            onClick={() => handleMarkerClick(marker)}
                        >
                            <img src="/assets/icons/pin.png" alt="Pin" />
                        </div>
                    </React.Fragment>
                ))}
            </div>

            {/* The Slide-in Popup */}
            <div className={`popup ${selectedMarker ? 'show' : ''} ${popupSide}`}>
                <button className="close-btn" onClick={handleClose}>✕</button>

                {selectedMarker && (
                    <div className="popup-content">
                        {/* Gallery Section */}
                        <div className="gallery">
                            {galleryImages.length > 1 && <button className="nav-btn" id="prevImg" onClick={prevImage}>‹</button>}

                            <img
                                id="galleryImg"
                                src={galleryImages[currentImgIndex]}
                                alt="Gallery Preview"
                            />

                            {galleryImages.length > 1 && <button className="nav-btn" id="nextImg" onClick={nextImage}>›</button>}
                        </div>

                        {/* Text Section */}
                        <div id="popupText">
                            <h2>{selectedMarker.name}</h2>
                            {selectedMarker.poem_excerpt && (
                                <span className="poem">"{selectedMarker.poem_excerpt}"</span>
                            )}
                            <p>{selectedMarker.description}</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Admin Shortcut (Hidden Bottom Right) */}
            <a href="/admin" style={{position:'fixed', bottom:10, right:10, opacity:0.3, fontSize:'10px', color:'black'}}>Admin</a>
        </div>
    );
};

export default PublicMap;