"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";

/** A photo that tries again if a weak signal drops it, and shows a plain panel (not a broken picture) meanwhile */
export function Photo({ style, alt, ...rest }: ImageProps) {
  const [tries, setTries] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!failed) return;
    const again = () => {
      setFailed(false);
      setTries((n) => n + 1);
    };
    const t = setTimeout(again, Math.min(15000, 1000 * 2 ** tries));
    window.addEventListener("online", again);
    return () => {
      clearTimeout(t);
      window.removeEventListener("online", again);
    };
  }, [failed, tries]);
  return <Image key={tries} {...rest} alt={alt} onError={() => setFailed(true)} style={{ ...style, color: "transparent", visibility: failed ? "hidden" : undefined }} />;
}
