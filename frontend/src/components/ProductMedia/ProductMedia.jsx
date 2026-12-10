import { useEffect, useRef, useState } from "react";
import "./ProductMedia.css";
import { getProductImage } from "../../models/productAssets";

export default function ProductMedia({ product, className, decorative = false, imageUrl = getProductImage(product.id) || product.imageUrl, videoUrl = product.videoUrl, priority = false }) {
  imageUrl = imageUrl || getProductImage(product.id);
  const [isReady, setIsReady] = useState(false);
  const videoRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    // A cached image may finish loading before this effect runs.
    setIsReady(!videoUrl && Boolean(imageRef.current?.complete));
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
      ref={imageRef}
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
