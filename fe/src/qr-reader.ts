export async function readQr(src: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(src, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('IMAGE_UNAVAILABLE');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image(); image.src = url;
    await image.decode();
    if (signal.aborted || !image.naturalWidth || image.naturalWidth * image.naturalHeight > 4_000_000) throw new Error('IMAGE_UNAVAILABLE');
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('IMAGE_UNAVAILABLE');
    context.drawImage(image, 0, 0);
    const { default: jsQR } = await import('jsqr');
    const code = jsQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
    if (!code) throw new Error('QR_UNREADABLE');
    return code.data;
  } finally { URL.revokeObjectURL(url); }
}
