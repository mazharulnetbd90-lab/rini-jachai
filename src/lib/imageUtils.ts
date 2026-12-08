export async function processProjectPhotoFile(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('ছবি পড়া যায়নি।'));
    };
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি।'));
    reader.readAsDataURL(file);
  });

  return formatImageDataUrl(rawUrl);
}

export async function formatImageDataUrl(
  srcUrl: string,
  rotateDeg = 0
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('ছবি প্রক্রিয়াকরণ করা যায়নি।'));
    el.src = srcUrl;
  });

  const maxSide = 960;
  const isQuarterTurn = Math.abs(rotateDeg % 180) === 90;
  const srcW = isQuarterTurn ? img.naturalHeight || img.height : img.naturalWidth || img.width;
  const srcH = isQuarterTurn ? img.naturalWidth || img.width : img.naturalHeight || img.height;

  if (!srcW || !srcH) return srcUrl;

  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return srcUrl;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);

  // Subtle natural clarity balance for mobile gallery/camera photos
  if ('filter' in ctx) {
    ctx.filter = 'contrast(1.04) saturate(1.05)';
  }

  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  if (rotateDeg !== 0) {
    ctx.rotate((rotateDeg * Math.PI) / 180);
  }
  const drawW = isQuarterTurn ? targetH : targetW;
  const drawH = isQuarterTurn ? targetW : targetH;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.86);
}
