/*
 * Shows one horizontal band (rows y0..y1) of a supplied background image,
 * scaled to the element's width. Used by the mobile layouts so the
 * illustration sits between blocks of text instead of underneath them.
 * The image file itself is never altered; this is CSS positioning only.
 */
export default function BgBand({ image, y0, y1, fade = 'both', className = '' }) {
  if (!image) return null;
  const bandH = y1 - y0;
  const posY = image.h === bandH ? 0 : (y0 / (image.h - bandH)) * 100;
  return (
    <div
      aria-hidden="true"
      className={`bg-band bg-band--fade-${fade} ${className}`}
      style={{
        backgroundImage: `url("${image.src}")`,
        aspectRatio: `${image.w} / ${bandH}`,
        backgroundPosition: `center ${posY}%`,
      }}
    />
  );
}
