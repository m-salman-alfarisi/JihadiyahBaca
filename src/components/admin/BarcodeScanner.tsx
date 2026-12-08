"use client";

import { Camera, QrCode, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

interface BarcodeScannerProps {
  label: string;
  placeholder: string;
  onDetected: (code: string) => void;
  autoFocus?: boolean;
}

export function BarcodeScanner({
  label,
  placeholder,
  onDetected,
  autoFocus = false,
}: BarcodeScannerProps) {
  const [value, setValue] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const rawId = useId().replace(/:/g, "_");
  const readerId = `qr_reader_${rawId}`;
  const inputId = `barcode_input_${rawId}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (!cameraOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setCameraOpen(false);
    }
    window.addEventListener("keydown", handleEsc);

    let scannerInstance: { stop: () => Promise<void>; clear: () => void } | null = null;
    let cancelled = false;
    let hasDetected = false;

    async function startCamera() {
      setCameraError("");
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const html5QrCode = new Html5Qrcode(readerId);
        scannerInstance = html5QrCode;
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 160 } },
          (decodedText) => {
            if (hasDetected) return;
            const clean = decodedText.trim();
            if (clean) {
              hasDetected = true;
              setValue(clean);
              onDetectedRef.current(clean);
              setCameraOpen(false);
            }
          },
          () => {}
        );
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Kamera tidak tersedia: ${err.message}`
              : "Gagal mengakses kamera perangkat."
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEsc);
      if (scannerInstance) {
        scannerInstance
          .stop()
          .then(() => scannerInstance?.clear())
          .catch(() => {});
      }
    };
  }, [cameraOpen, readerId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = value.trim();
    if (!clean) return;
    onDetected(clean);
    setValue("");
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-xs font-bold">
        {label}
      </label>
      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <QrCode
            className="absolute left-3 top-2.5 h-4 w-4"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            id={inputId}
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className="jb-input w-full rounded-xl py-2 pl-9 pr-3 text-xs sm:text-sm font-mono"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
          style={{ backgroundColor: "var(--emerald-700)" }}
        >
          Proses
        </button>
        <button
          type="button"
          onClick={() => setCameraOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          title="Scan pakai Kamera HP / Laptop"
        >
          <Camera className="h-4 w-4" />
          <span className="hidden sm:inline">Kamera</span>
        </button>
      </form>

      {cameraOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scan Barcode atau QR dengan Kamera"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.65)" }}
          onClick={() => setCameraOpen(false)}
        >
          <div
            className="jb-card w-full max-w-sm rounded-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Scan Barcode / QR dengan Kamera</h3>
              <button
                type="button"
                aria-label="Tutup kamera"
                onClick={() => setCameraOpen(false)}
                className="rounded-lg border p-1 cursor-pointer"
                style={{ borderColor: "var(--border)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div
              id={readerId}
              className="w-full overflow-hidden rounded-xl border min-h-[220px]"
              style={{ borderColor: "var(--border)" }}
            />
            {cameraError && (
              <p className="text-xs font-semibold" style={{ color: "var(--rose-600)" }}>
                {cameraError}
              </p>
            )}
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Arahkan kamera ke QR/Barcode pada kartu anggota atau stiker buku.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
