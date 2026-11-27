import React, { useRef, useState, useEffect } from 'react';

export default function ScanCamera() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [error, setError] = useState('');
  const [stream, setStream] = useState(null);

  useEffect(() => {
    let activeStream = null;

    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        
        activeStream = mediaStream;
        setStream(mediaStream);
        
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setError('');
      } catch (err) {
        console.error("Camera Error:", err);
        if (err.name === 'NotAllowedError') {
          setError('Permission denied. Please click the Lock icon 🔒 in the URL bar and allow Camera access.');
        } else if (err.name === 'NotReadableError') {
          setError('Camera is being used by another app (like Zoom or Teams). Close them and refresh.');
        } else {
          setError('Could not access camera. ' + err.message);
        }
      }
    };

    startCamera();

    // Cleanup function when leaving the page
    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      
      const imageUrl = canvas.toDataURL('image/jpeg');
      setCapturedImage(imageUrl);
      
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    window.location.reload(); 
  };

  return (
    <div style={{ textAlign: 'center', padding: '30px', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', maxWidth: '600px', margin: '0 auto' }}>
      <h2>📷 Scan Item with Camera</h2>
      
      {error && <div style={{ color: '#b91c1c', backgroundColor: '#fee2e2', padding: '15px', borderRadius: '8px', marginBottom: '15px', fontWeight: 'bold' }}>{error}</div>}

      <div style={{ position: 'relative', width: '100%', height: '400px', backgroundColor: '#000', borderRadius: '12px', overflow: 'hidden', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: capturedImage ? 'none' : 'block' }}
        />
        {capturedImage && (
          <img src={capturedImage} alt="Captured" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        )}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '15px' }}>
        {!capturedImage ? (
          <button onClick={capturePhoto} style={{ padding: '15px 40px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '30px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>
            📸 Capture Photo
          </button>
        ) : (
          <button onClick={retakePhoto} style={{ padding: '15px 40px', backgroundColor: '#cbd5e1', color: '#0f172a', border: 'none', borderRadius: '30px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>
            🔄 Retake
          </button>
        )}
      </div>
    </div>
  );
}