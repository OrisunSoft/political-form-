import { useEffect, useRef, useState } from 'react';
import { RotateCw, ZoomIn, ZoomOut, Check, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

const OUTPUT_W = 360;
const OUTPUT_H = 400; // Passport 9:10 portrait ratio matching Digital ID Card

export default function PhotoCropModal({ imageSrc, onConfirm, onCancel }) {
  const { isMr } = useLanguage();
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  const [loaded, setLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setLoaded(true);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    if (!loaded || !imgRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = imgRef.current;

    ctx.clearRect(0, 0, OUTPUT_W, OUTPUT_H);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, OUTPUT_W, OUTPUT_H);

    const isRotated90 = rotation % 180 !== 0;
    const srcW = isRotated90 ? img.height : img.width;
    const srcH = isRotated90 ? img.width : img.height;

    // Cover scale so the image fills the passport frame at zoom = 1
    const baseScale = Math.max(OUTPUT_W / srcW, OUTPUT_H / srcH);
    const scale = baseScale * zoom;

    ctx.save();
    ctx.translate(OUTPUT_W / 2 + offset.x, OUTPUT_H / 2 + offset.y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  }, [loaded, zoom, rotation, offset]);

  const startDrag = (clientX, clientY) => {
    setDragging(true);
    dragStartRef.current = { x: clientX, y: clientY, ox: offset.x, oy: offset.y };
  };

  const moveDrag = (clientX, clientY) => {
    if (!dragging) return;
    setOffset({
      x: dragStartRef.current.ox + (clientX - dragStartRef.current.x),
      y: dragStartRef.current.oy + (clientY - dragStartRef.current.y),
    });
  };

  const endDrag = () => setDragging(false);

  const handleSave = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.78);
    onConfirm(dataUrl);
  };

  if (!imageSrc) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-panel" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: '#f1f5f9',
            border: 'none',
            borderRadius: '50%',
            width: 30,
            height: 30,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>

        <h3 style={{ margin: '0 0 4px', color: 'var(--brand-dark)', fontSize: '1.05rem' }}>
          {isMr ? 'फोटो क्रॉप करा (पासपोर्ट आकार)' : 'Crop Passport Photo'}
        </h3>
        <p style={{ margin: '0 0 10px', color: 'var(--muted)', fontSize: '0.8rem' }}>
          {isMr
            ? 'फोटो ड्रॅग करा, झूम करा किंवा फिरवा आणि जतन करा.'
            : 'Drag to position your face inside the frame, zoom or rotate, then apply.'}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            background: '#0f172a',
            borderRadius: 8,
            padding: 10,
            marginBottom: 10,
          }}
        >
          <canvas
            ref={canvasRef}
            width={OUTPUT_W}
            height={OUTPUT_H}
            onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
            onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
            onTouchStart={(e) => {
              if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchMove={(e) => {
              if (e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchEnd={endDrag}
            style={{
              width: 216,
              height: 240,
              borderRadius: 6,
              border: '2px solid #f97316',
              cursor: dragging ? 'grabbing' : 'grab',
              touchAction: 'none',
              background: '#fff',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <ZoomOut size={16} color="var(--muted)" />
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--brand)' }}
            aria-label="Zoom"
          />
          <ZoomIn size={16} color="var(--muted)" />
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '5px 9px' }}
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="Rotate 90°"
          >
            <RotateCw size={14} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            {isMr ? 'रद्द करा' : 'Cancel'}
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            <Check size={15} />
            <span>{isMr ? 'क्रॉप जतन करा' : 'Apply Crop'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
