import { useEffect, useState } from 'react';
import QR from 'qrcode';

export function QRCode({ text, size = 320 }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    QR.toDataURL(text, { width: size * 2, margin: 1, color: { dark: '#120a24', light: '#ffffff' } }).then(setSrc);
  }, [text, size]);
  return src ? <img className="qr" src={src} width={size} height={size} alt={`QR para unirse: ${text}`} /> : <div className="qr" style={{ width: size, height: size }} />;
}
