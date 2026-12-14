"use client";

import { useEffect, useState } from "react";

export function Photo({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    setVisible(true);
  }, [src]);
  if (!visible) {
    return <div className={`bg-[#D7E4E0] ${className ?? ""}`} role="img" aria-label={alt} />;
  }
  return (
    // External documentary frames are served from Pexels and only used as context.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} onError={() => setVisible(false)} />
  );
}
