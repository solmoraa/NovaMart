import { useEffect, useRef, useState } from "react";
import "./ProductMedia.css";

export default function ProductMedia({ product, className, decorative = false, imageUrl = product.imageUrl, videoUrl = product.videoUrl, priority = false }) {
  const [isReady, setIsReady] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    setIsReady(false);
  }, [imageUrl, videoUrl]);

  useEffect(() => {
    if (!videoUrl || !videoRef.current) return;
    videoRef.current.play().catch(() => setIsReady(true));
  }, [videoUrl]);

  const mediaClassName = `${className} product-photo ${isReady ? "product-photo--loaded" : "product-photo--loading"}`;

  if (!imageUrl && !videoUrl) {
    return <div className={`${className} product-photo product-placeholder product-photo--loaded`} aria-label={decorative ? undefined : product.name} role={decorative ? undefined : "img"}><span aria-hidden="true">{product.icon ?? (product.category === "Hogar" ? "⌂" : "✦")}</span></div>;
  }

  if (videoUrl) {
    return (
      <video
        ref={videoRef}
        className={mediaClassName}
        src={videoUrl}
        poster={imageUrl}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onCanPlay={() => setIsReady(true)}
        onError={() => setIsReady(true)}
        aria-hidden={decorative || undefined}
        aria-label={decorative ? undefined : `Video de ${product.name}`}
      />
    );
  }

  return (
    <img
      className={mediaClassName}
      src={imageUrl}
      alt={decorative ? "" : product.name}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "low"}
      onLoad={() => setIsReady(true)}
      onError={() => setIsReady(true)}
    />
  );
}
