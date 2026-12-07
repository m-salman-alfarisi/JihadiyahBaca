"use client";

import JsBarcode from "jsbarcode";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";

export function BarcodeSvg({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        width: 1.3,
        height: 36,
        displayValue: true,
        fontSize: 10,
        margin: 2,
      });
    } catch {
      // Ignore invalid code
    }
  }, [value]);

  return <svg ref={svgRef} className="max-w-full" />;
}

export function QrCodeImg({ value, size = 76 }: { value: string; size?: number }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, { width: size, margin: 1 })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) return <div style={{ width: size, height: size }} className="bg-neutral-100" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={value} width={size} height={size} className="shrink-0" />
  );
}
