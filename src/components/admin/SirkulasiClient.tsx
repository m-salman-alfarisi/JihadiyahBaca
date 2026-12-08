"use client";

import { AlertCircle, ArrowLeftRight, CalendarPlus, CheckCircle2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  borrowBooksAction,
  getActiveLoansSnapshot,
  lookupActiveLoanByCopy,
  lookupCopyForBorrow,
  lookupMemberForBorrow,
  renewLoanItemAction,
  returnBookAction,
} from "@/app/admin/sirkulasi/actions";
import { BarcodeScanner } from "@/components/admin/BarcodeScanner";
import { formatRupiah } from "@/lib/code-generator";

interface ActiveLoanRow {
  loanItemId: string;
  loanCode: string;
  dueDate: string;
  finePerDaySnapshot: number;
  copyCode: string;
  bookTitle: string;
  memberName: string;
  memberCode: string;
  unit: string;
  classOrRole: string;
  lateDays: number;
  suggestedAmount: number;
}

interface MemberFound {
  id: string;
  memberCode: string;
  identifier: string;
  fullName: string;
  memberType: string;
  unit: string;
  classOrRole: string;
  status: string;
  maxBooks: number;
  loanDurationDays: number;
  finePerDay: number;
  activeCount: number;
  unpaidFineTotal: number;
}

interface CopyCartItem {
  copyId: string;
  copyCode: string;
  bookTitle: string;
  unit: string;
  shelfLocation: string;
}

interface ActiveReturnDetail {
  loanItemId: string;
  loanCode: string;
  dueDate: string;
  renewalCount: number;
  maxRenewals: number;
  renewalDays: number;
  finePerDaySnapshot: number;
  copyCode: string;
  bookTitle: string;
  unit: string;
  memberCode: string;
  memberName: string;
  classOrRole: string;
  lateDays: number;
  suggestedAmount: number;
}

export function SirkulasiClient({
  initialActiveLoans,
}: {
  initialActiveLoans: ActiveLoanRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"BORROW" | "RETURN">("BORROW");
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Borrow state
  const [member, setMember] = useState<MemberFound | null>(null);
  const [cart, setCart] = useState<CopyCartItem[]>([]);
  const [borrowNotes, setBorrowNotes] = useState("");
  const [submittingBorrow, setSubmittingBorrow] = useState(false);

  // Return state
  const [activeLoans, setActiveLoans] = useState<ActiveLoanRow[]>(initialActiveLoans);
  const [returnTarget, setReturnTarget] = useState<ActiveReturnDetail | null>(null);
  const [fineInput, setFineInput] = useState("0");
  const [returnCondition, setReturnCondition] = useState<"GOOD" | "DAMAGED" | "LOST">("GOOD");
  const [fineStatus, setFineStatus] = useState<"PAID" | "UNPAID" | "WAIVED">("PAID");
  const [returnNotes, setReturnNotes] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    setActiveLoans(initialActiveLoans);
  }, [initialActiveLoans]);

  async function refreshActiveLoans() {
    try {
      const latest = await getActiveLoansSnapshot();
      setActiveLoans(latest);
    } catch {
      // Fallback to router refresh
    }
    router.refresh();
  }

  async function handleMemberLookup(code: string) {
    setMessage(null);
    const res = await lookupMemberForBorrow(code);
    if ("error" in res && res.error) {
      setMessage({ type: "err", text: res.error });
      return;
    }
    if ("member" in res && res.member) {
      setMember(res.member);
    }
  }

  async function handleCopyLookup(code: string) {
    setMessage(null);
    const res = await lookupCopyForBorrow(code);
    if ("error" in res && res.error) {
      setMessage({ type: "err", text: res.error });
      return;
    }
    if ("copy" in res && res.copy) {
      const item = res.copy;
      if (cart.some((c) => c.copyId === item.copyId)) {
        setMessage({ type: "err", text: `Eksemplar ${item.copyCode} sudah ada di daftar.` });
        return;
      }
      setCart((prev) => [...prev, item]);
    }
  }

  async function handleSubmitBorrow() {
    if (!member || cart.length === 0) return;
    setSubmittingBorrow(true);
    setMessage(null);
    const res = await borrowBooksAction({
      memberId: member.id,
      copyIds: cart.map((c) => c.copyId),
      notes: borrowNotes,
    });
    setSubmittingBorrow(false);

    if ("error" in res && res.error) {
      setMessage({ type: "err", text: res.error });
      return;
    }
    if ("ok" in res && res.ok) {
      const dueStr = new Date(res.dueDate).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      setMessage({
        type: "ok",
        text: `Transaksi ${res.loanCode} berhasil! ${res.count} buku dipinjam (jatuh tempo ${dueStr}).`,
      });
      setMember(null);
      setCart([]);
      setBorrowNotes("");
      await refreshActiveLoans();
    }
  }

  async function handleReturnLookup(copyCode: string) {
    setMessage(null);
    const res = await lookupActiveLoanByCopy(copyCode);
    if ("error" in res && res.error) {
      setMessage({ type: "err", text: res.error });
      return;
    }
    if ("activeLoan" in res && res.activeLoan) {
      setReturnTarget(res.activeLoan);
      setFineInput(String(res.activeLoan.suggestedAmount));
      setReturnCondition("GOOD");
      setFineStatus(res.activeLoan.suggestedAmount > 0 ? "PAID" : "WAIVED");
      setReturnNotes("");
    }
  }

  async function handleConfirmReturn() {
    if (!returnTarget) return;
    setSubmittingReturn(true);
    setMessage(null);

    const parsedFine = Math.max(0, parseInt(fineInput || "0", 10) || 0);
    const res = await returnBookAction({
      loanItemId: returnTarget.loanItemId,
      returnCondition,
      finalFineAmount: parsedFine,
      fineStatus,
      notes: returnNotes,
    });
    setSubmittingReturn(false);

    if ("error" in res && res.error) {
      setMessage({ type: "err", text: res.error });
      return;
    }
    if ("ok" in res && res.ok) {
      setMessage({
        type: "ok",
        text: `Pengembalian ${res.copyCode} selesai! Denda dicatat: ${formatRupiah(res.finalFineAmount)}.`,
      });
      setActiveLoans((prev) => prev.filter((a) => a.loanItemId !== returnTarget.loanItemId));
      setReturnTarget(null);
      router.refresh();
    }
  }

  async function handleRenew() {
    if (!returnTarget) return;
    setMessage(null);
    const res = await renewLoanItemAction(returnTarget.loanItemId);
    if ("error" in res && res.error) {
      setMessage({ type: "err", text: res.error });
      return;
    }
    if ("ok" in res && res.ok) {
      const nextDue = new Date(res.newDueDate).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      setMessage({
        type: "ok",
        text: `Jatuh tempo ${returnTarget.copyCode} diperpanjang hingga ${nextDue}.`,
      });
      setReturnTarget(null);
      await refreshActiveLoans();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Meja Sirkulasi Pinjam &amp; Kembali</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Gunakan Barcode Scanner USB, kamera HP, atau ketik kode eksemplar/anggota secara manual.
          </p>
        </div>

        <div
          className="inline-flex rounded-xl border p-1"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
        >
          <button
            type="button"
            onClick={() => {
              setTab("BORROW");
              setMessage(null);
            }}
            className="rounded-lg px-4 py-2 text-xs font-bold cursor-pointer transition"
            style={
              tab === "BORROW"
                ? { backgroundColor: "var(--emerald-700)", color: "#ffffff" }
                : { color: "var(--text-secondary)" }
            }
          >
            1. Peminjaman Buku
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("RETURN");
              setMessage(null);
            }}
            className="rounded-lg px-4 py-2 text-xs font-bold cursor-pointer transition"
            style={
              tab === "RETURN"
                ? { backgroundColor: "var(--emerald-700)", color: "#ffffff" }
                : { color: "var(--text-secondary)" }
            }
          >
            2. Pengembalian &amp; Denda ({activeLoans.length})
          </button>
        </div>
      </div>

      {message && (
        <div
          className="rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2"
          style={
            message.type === "ok"
              ? {
                  backgroundColor: "var(--emerald-50)",
                  borderColor: "var(--emerald-600)",
                  color: "var(--emerald-800)",
                }
              : {
                  backgroundColor: "var(--rose-100)",
                  borderColor: "var(--rose-600)",
                  color: "var(--rose-600)",
                }
          }
        >
          {message.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* TAB BORROW */}
      {tab === "BORROW" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="jb-card rounded-2xl p-5 space-y-5 lg:col-span-7">
            <BarcodeScanner
              label="Langkah 1: Scan Kartu Anggota / Ketik Nama atau Kode (mis. MIS-2026-0001)"
              placeholder="Scan kartu atau ketik MIS-2026-0001 / nama siswa..."
              onDetected={handleMemberLookup}
              autoFocus
            />

            {member && (
              <div
                className="rounded-xl border p-4 space-y-2 text-xs"
                style={{
                  backgroundColor: "var(--bg-surface-alt)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold">{member.fullName}</div>
                    <div style={{ color: "var(--text-muted)" }}>
                      {member.memberCode} &bull; {member.unit} &bull; {member.classOrRole}
                    </div>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-1 font-bold"
                    style={{
                      backgroundColor: "var(--emerald-100)",
                      color: "var(--emerald-800)",
                    }}
                  >
                    Kuota: {member.activeCount} / {member.maxBooks} buku
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 pt-1" style={{ color: "var(--text-secondary)" }}>
                  <span>Lama pinjam: {member.loanDurationDays} hari</span>
                  <span>Tarif saran denda: {formatRupiah(member.finePerDay)}/hari</span>
                  {member.unpaidFineTotal > 0 && (
                    <span className="font-bold" style={{ color: "var(--rose-600)" }}>
                      Tunggakan denda: {formatRupiah(member.unpaidFineTotal)}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <BarcodeScanner
                label="Langkah 2: Scan Kode Eksemplar Buku (mis. JHB-MIS-0001-01)"
                placeholder="Scan barcode buku..."
                onDetected={handleCopyLookup}
              />
            </div>
          </div>

          <div className="jb-card rounded-2xl p-5 flex flex-col justify-between space-y-4 lg:col-span-5">
            <div className="space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4" />
                <span>Daftar Buku Akan Dipinjam ({cart.length})</span>
              </h2>

              {cart.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed p-6 text-center text-xs"
                  style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
                >
                  Belum ada buku di daftar. Scan barcode buku pada kolom di sebelah kiri.
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.copyId}
                      className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--bg-surface-alt)",
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{item.bookTitle}</div>
                        <div className="font-mono" style={{ color: "var(--text-muted)" }}>
                          {item.copyCode} &bull; {item.shelfLocation}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) => prev.filter((c) => c.copyId !== item.copyId))
                        }
                        className="rounded-lg p-1.5 cursor-pointer"
                        style={{ color: "var(--rose-600)" }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold">Catatan Transaksi (Opsional)</label>
                <input
                  type="text"
                  value={borrowNotes}
                  onChange={(e) => setBorrowNotes(e.target.value)}
                  placeholder="Contoh: Pinjam untuk tugas kelompok..."
                  className="jb-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={!member || cart.length === 0 || submittingBorrow}
              onClick={handleSubmitBorrow}
              className="w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: "var(--emerald-700)" }}
            >
              {submittingBorrow ? "Menyimpan..." : "Simpan Transaksi Peminjaman"}
            </button>
          </div>
        </div>
      )}

      {/* TAB RETURN & HYBRID FINE */}
      {tab === "RETURN" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="jb-card rounded-2xl p-5 space-y-4 lg:col-span-6">
            <BarcodeScanner
              label="Scan Kode Eksemplar Buku yang Dikembalikan"
              placeholder="Scan barcode buku (mis. JHB-SMP-0002-01)..."
              onDetected={handleReturnLookup}
              autoFocus
            />

            <div className="space-y-2 pt-2">
              <div className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                Atau pilih langsung dari daftar pinjaman aktif:
              </div>
              <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                {activeLoans.length === 0 ? (
                  <div
                    className="rounded-xl border border-dashed p-6 text-center text-xs"
                    style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
                  >
                    Semua buku sudah dikembalikan.
                  </div>
                ) : (
                  activeLoans.map((row) => (
                    <button
                      key={row.loanItemId}
                      type="button"
                      onClick={() => handleReturnLookup(row.copyCode)}
                      className="w-full text-left rounded-xl border p-3 text-xs transition cursor-pointer hover:opacity-90"
                      style={{
                        borderColor:
                          returnTarget?.loanItemId === row.loanItemId
                            ? "var(--emerald-600)"
                            : "var(--border)",
                        backgroundColor: "var(--bg-surface-alt)",
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-bold">{row.copyCode}</span>
                        {row.lateDays > 0 ? (
                          <span
                            className="rounded-full px-2 py-0.5 font-bold"
                            style={{
                              backgroundColor: "var(--rose-100)",
                              color: "var(--rose-600)",
                            }}
                          >
                            Telat {row.lateDays} hari ({formatRupiah(row.suggestedAmount)})
                          </span>
                        ) : (
                          <span
                            className="rounded-full px-2 py-0.5 font-bold"
                            style={{
                              backgroundColor: "var(--emerald-100)",
                              color: "var(--emerald-800)",
                            }}
                          >
                            Tepat waktu
                          </span>
                        )}
                      </div>
                      <div className="mt-1 font-bold">{row.bookTitle}</div>
                      <div style={{ color: "var(--text-muted)" }}>
                        {row.memberName} ({row.unit} &bull; {row.classOrRole})
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="jb-card rounded-2xl p-5 lg:col-span-6">
            {!returnTarget ? (
              <div
                className="flex h-full min-h-[260px] items-center justify-center rounded-xl border border-dashed p-6 text-center text-xs"
                style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
              >
                Scan barcode buku atau pilih salah satu pinjaman aktif di sebelah kiri untuk memproses pengembalian &amp; input biaya denda.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--border)" }}>
                  <div>
                    <div className="font-mono text-xs font-bold" style={{ color: "var(--emerald-700)" }}>
                      {returnTarget.copyCode} &bull; {returnTarget.loanCode}
                    </div>
                    <h2 className="text-base font-bold">{returnTarget.bookTitle}</h2>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      Peminjam: {returnTarget.memberName} ({returnTarget.unit} &bull; {returnTarget.classOrRole})
                    </p>
                  </div>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold"
                    style={
                      returnTarget.lateDays > 0
                        ? { backgroundColor: "var(--rose-100)", color: "var(--rose-600)" }
                        : { backgroundColor: "var(--emerald-100)", color: "var(--emerald-800)" }
                    }
                  >
                    {returnTarget.lateDays > 0
                      ? `Terlambat ${returnTarget.lateDays} hari`
                      : "Tidak Terlambat"}
                  </span>
                </div>

                {/* Hybrid Fine Suggestion Box */}
                <div
                  className="rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  style={{
                    backgroundColor: "var(--emerald-50)",
                    borderColor: "var(--emerald-100)",
                  }}
                >
                  <div>
                    <div style={{ color: "var(--text-secondary)" }}>
                      Saran Sistem ({returnTarget.lateDays} hari &times;{" "}
                      {formatRupiah(returnTarget.finePerDaySnapshot)}/hari)
                    </div>
                    <div className="text-sm font-extrabold" style={{ color: "var(--emerald-800)" }}>
                      {formatRupiah(returnTarget.suggestedAmount)}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    Bebas disesuaikan pustakawan
                  </span>
                </div>

                {/* Librarian Fine Input */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    Nominal Denda Final (Input Pustakawan — Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={fineInput}
                    onChange={(e) => setFineInput(e.target.value)}
                    className="jb-input w-full rounded-xl px-3.5 py-2 text-sm font-extrabold"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFineInput(String(returnTarget.suggestedAmount));
                        setFineStatus(returnTarget.suggestedAmount > 0 ? "PAID" : "WAIVED");
                      }}
                      className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
                    >
                      Sesuai Saran ({formatRupiah(returnTarget.suggestedAmount)})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFineInput("0");
                        setFineStatus("WAIVED");
                      }}
                      className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
                    >
                      Rp 0 / Bebaskan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = parseInt(fineInput || "0", 10) || 0;
                        setFineInput(String(cur + 5000));
                        setReturnCondition("DAMAGED");
                        setFineStatus("PAID");
                      }}
                      className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
                    >
                      +Rp 5.000 Rusak Ringan
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold">Kondisi Buku</label>
                    <select
                      value={returnCondition}
                      onChange={(e) =>
                        setReturnCondition(e.target.value as "GOOD" | "DAMAGED" | "LOST")
                      }
                      className="jb-input w-full rounded-xl px-3 py-2 text-xs font-medium"
                    >
                      <option value="GOOD">Baik (Kembali Tersedia)</option>
                      <option value="DAMAGED">Rusak (Perlu Perbaikan)</option>
                      <option value="LOST">Hilang</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold">Status Pembayaran Denda</label>
                    <select
                      value={fineStatus}
                      onChange={(e) =>
                        setFineStatus(e.target.value as "PAID" | "UNPAID" | "WAIVED")
                      }
                      className="jb-input w-full rounded-xl px-3 py-2 text-xs font-medium"
                    >
                      <option value="PAID">Lunas Sekarang</option>
                      <option value="UNPAID">Catat Belum Lunas</option>
                      <option value="WAIVED">Dibebaskan (Gratis)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold">Catatan Pustakawan (Opsional)</label>
                  <input
                    type="text"
                    value={returnNotes}
                    onChange={(e) => setReturnNotes(e.target.value)}
                    placeholder="Contoh: Keringanan karena sakit / sampul sobek..."
                    className="jb-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={submittingReturn}
                    onClick={handleConfirmReturn}
                    className="flex-1 rounded-xl py-2.5 px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: "var(--emerald-700)" }}
                  >
                    {submittingReturn ? "Menyimpan..." : "Simpan Pengembalian"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRenew}
                    disabled={returnTarget.renewalCount >= returnTarget.maxRenewals}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-40"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
                  >
                    <CalendarPlus className="h-4 w-4" />
                    <span>Perpanjang (+{returnTarget.renewalDays}h)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
