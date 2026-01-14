// client/src/components/Popup.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Popup.css';

const Popup = ({ marker, onClose }) => {
    const [images, setImages] = useState([]);
    const [currentImgIndex, setCurrentImgIndex] = useState(0);

    // Fetch images when Popup opens
    useEffect(() => {
        const fetchImages = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/markers/${marker.id}/images`);
                // Use backend images if they exist, otherwise use a placeholder
                if (res.data.length > 0) {
                    // Prepend the server URL to the path
                    const formattedImages = res.data.map(img => `http://localhost:5000${img.image_path}`);
                    setImages(formattedImages);
                } else {
                    setImages(["https://via.placeholder.com/600x300?text=No+Images+Yet"]);
                }
            } catch (err) {
                console.error("Error fetching images", err);
            }
        };
        fetchImages();
    }, [marker.id]);

    const nextImage = () => setCurrentImgIndex((prev) => (prev + 1) % images.length);
    const prevImage = () => setCurrentImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));

    return (
        <div className="popup-overlay" onClick={onClose}>
            <div className="popup-content" onClick={(e) => e.stopPropagation()}>
                <button className="close-btn" onClick={onClose}>&times;</button>

                <div className="popup-slider">
                    {/* Render Image */}
                    {images.length > 0 && <img src={images[currentImgIndex]} alt="Gallery" />}

                    {/* Only show arrows if more than 1 image */}
                    {images.length > 1 && (
                        <>
                            <button className="slider-btn left" onClick={prevImage}>&#10094;</button>
                            <button className="slider-btn right" onClick={nextImage}>&#10095;</button>
                        </>
                    )}
                </div>

                <div className="popup-text">
                    <h2>{marker.name}</h2>
                    <p className="poem-text"><em>"{marker.poem_excerpt}"</em></p>
                    <hr />
                    <p className="desc-text">{marker.description}</p>
                </div>
            </div>
        </div>
    );
};

export default Popup;