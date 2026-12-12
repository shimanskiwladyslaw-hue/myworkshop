import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
  value: string;
  size?: number;
  className?: string;
}

export function QrCodeBox({ value, size = 96, className = '' }: QrCodeBoxProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: { dark: '#141b2b', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-lg bg-[#f1f3ff] border border-[#c7c4d8] animate-pulse ${className}`}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR ${value}`}
      width={size}
      height={size}
      className={`rounded-lg bg-white p-1 border border-[#e5e7eb] ${className}`}
    />
  );
}

export async function downloadQrLabelPng(
  qrValue: string,
  title: string,
  subtitle?: string
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 580;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#c7c4d8';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  const qrUrl = await QRCode.toDataURL(qrValue, {
    width: 280,
    margin: 1,
    color: { dark: '#141b2b', light: '#ffffff' },
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = qrUrl;
  });
  ctx.drawImage(img, 36, 60, 260, 260);

  ctx.fillStyle = '#4f46e5';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.fillText('MyWorkshop', 320, 95);

  ctx.fillStyle = '#141b2b';
  ctx.font = 'bold 28px Inter, sans-serif';
  ctx.fillText(title.slice(0, 18), 320, 145);

  if (subtitle) {
    ctx.fillStyle = '#464555';
    ctx.font = '18px Inter, sans-serif';
    ctx.fillText(subtitle.slice(0, 26), 320, 185);
  }

  ctx.fillStyle = '#6b7280';
  ctx.font = '16px monospace';
  ctx.fillText(qrValue, 320, 295);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `qr-${qrValue}.png`;
  a.click();
}
