"use client";

import { KeyRound, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  changeOwnPasswordAction,
  createAdminAccountAction,
  toggleAdminActiveAction,
  updateBorrowingRuleAction,
  updateLibrarySettingsAction,
} from "@/app/admin/pengaturan/actions";
import { MEMBER_TYPE_LABELS } from "@/lib/borrowing-rules";

interface RuleItem {
  memberType: string;
  maxBooks: number;
  loanDurationDays: number;
  maxRenewals: number;
  renewalDays: number;
  finePerDay: number;
}

interface SettingsData {
  appName: string;
  foundationName: string;
  misName: string;
  misNpsn: string;
  smpName: string;
  smpNpsn: string;
  address: string;
  headLibrarianName: string;
}

export function PengaturanClient({
  rules,
  settings,
  adminsList,
  currentAdmin,
}: {
  rules: RuleItem[];
  settings: SettingsData;
  adminsList: { id: string; username: string; fullName: string; role: string; isActive: boolean }[];
  currentAdmin: { id: string; username: string; role: string };
}) {
  const router = useRouter();
  const isSuperAdmin = currentAdmin.role === "SUPER_ADMIN";
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [ruleState, setRuleState] = useState<RuleItem[]>(rules);
  const [lib, setLib] = useState<SettingsData>(settings);

  // Change own password
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  // New staff account
  const [newUsername, setNewUsername] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"LIBRARIAN" | "SUPER_ADMIN">("LIBRARIAN");

  function updateRuleField(memberType: string, field: keyof RuleItem, val: number) {
    setRuleState((prev) =>
      prev.map((r) => (r.memberType === memberType ? { ...r, [field]: val } : r))
    );
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwBusy(true);
    setMsg(null);
    const res = await changeOwnPasswordAction({
      currentPassword,
      newPassword: nextPassword,
      confirmPassword,
    });
    setPwBusy(false);
    if ("error" in res && res.error) {
      setMsg({ type: "err", text: res.error });
      return;
    }
    setCurrentPassword("");
    setNextPassword("");
    setConfirmPassword("");
    setMsg({
      type: "ok",
      text: "Kata sandi berhasil diperbarui. Sesi di perangkat lain telah dikeluarkan secara otomatis.",
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Pengaturan Sistem &amp; Aturan Pinjam</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Atur batas pinjaman &amp; saran denda per kategori (Siswa MIS, Siswa SMP, Guru), profil kop surat yayasan, ganti kata sandi, dan akun petugas.
        </p>
      </div>

      {msg && (
        <div
          role="status"
          className="rounded-xl border px-4 py-2.5 text-xs font-semibold"
          style={
            msg.type === "ok"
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
          {msg.text}
        </div>
      )}

      {/* Change Own Password (All Logged-in Staff) */}
      <section className="jb-card rounded-2xl p-5 space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4" style={{ color: "var(--emerald-700)" }} />
          <h2 className="text-sm font-bold">Ganti Kata Sandi Akun (@{currentAdmin.username})</h2>
        </div>
        <form onSubmit={handleChangePassword} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="pw-current" className="mb-1 block font-bold">
              Kata Sandi Saat Ini
            </label>
            <input
              id="pw-current"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="jb-input w-full rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="mb-1 block font-bold">
              Kata Sandi Baru (min. 8 karakter)
            </label>
            <input
              id="pw-new"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={nextPassword}
              onChange={(e) => setNextPassword(e.target.value)}
              className="jb-input w-full rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="pw-confirm" className="mb-1 block font-bold">
              Ulangi Kata Sandi Baru
            </label>
            <input
              id="pw-confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="jb-input w-full rounded-xl px-3 py-2"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={pwBusy}
              className="rounded-xl px-5 py-2 font-bold text-white cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: "var(--emerald-700)" }}
            >
              {pwBusy ? "Menyimpan..." : "Perbarui Kata Sandi"}
            </button>
          </div>
        </form>
      </section>

      {!isSuperAdmin && (
        <div
          className="rounded-xl border px-4 py-3 text-xs flex items-center gap-2"
          style={{ backgroundColor: "var(--gold-100)", borderColor: "var(--gold-500)", color: "var(--gold-600)" }}
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Anda masuk sebagai <strong>Pustakawan</strong>. Perubahan aturan peminjaman global, identitas yayasan, dan manajemen akun petugas hanya dapat dilakukan oleh <strong>Super Admin</strong>.
          </span>
        </div>
      )}

      {/* Borrowing Rules */}
      <section className="jb-card rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold">Aturan Peminjaman &amp; Saran Denda per Kategori</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {ruleState.map((r) => (
            <div
              key={r.memberType}
              className="rounded-xl border p-4 space-y-3 text-xs"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
            >
              <div className="text-sm font-extrabold">
                {MEMBER_TYPE_LABELS[r.memberType] || r.memberType}
                {MEMBER_TYPE_LABELS[r.memberType] ? (
                  <span className="ml-1.5 font-mono text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                    ({r.memberType})
                  </span>
                ) : null}
              </div>
              <div>
                <label htmlFor={`max-books-${r.memberType}`} className="mb-1 block font-bold">
                  Maksimal Buku
                </label>
                <input
                  id={`max-books-${r.memberType}`}
                  type="number"
                  min={1}
                  disabled={!isSuperAdmin}
                  value={r.maxBooks}
                  onChange={(e) => updateRuleField(r.memberType, "maxBooks", Number(e.target.value))}
                  className="jb-input w-full rounded-lg px-3 py-1.5 disabled:opacity-60"
                />
              </div>
              <div>
                <label htmlFor={`duration-${r.memberType}`} className="mb-1 block font-bold">
                  Lama Pinjam (Hari)
                </label>
                <input
                  id={`duration-${r.memberType}`}
                  type="number"
                  min={1}
                  disabled={!isSuperAdmin}
                  value={r.loanDurationDays}
                  onChange={(e) =>
                    updateRuleField(r.memberType, "loanDurationDays", Number(e.target.value))
                  }
                  className="jb-input w-full rounded-lg px-3 py-1.5 disabled:opacity-60"
                />
              </div>
              <div>
                <label htmlFor={`fine-${r.memberType}`} className="mb-1 block font-bold">
                  Tarif Saran Denda (Rp / Hari)
                </label>
                <input
                  id={`fine-${r.memberType}`}
                  type="number"
                  min={0}
                  step={100}
                  disabled={!isSuperAdmin}
                  value={r.finePerDay}
                  onChange={(e) =>
                    updateRuleField(r.memberType, "finePerDay", Number(e.target.value))
                  }
                  className="jb-input w-full rounded-lg px-3 py-1.5 disabled:opacity-60"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor={`max-ren-${r.memberType}`} className="mb-1 block font-bold">
                    Maks Perpanjang
                  </label>
                  <input
                    id={`max-ren-${r.memberType}`}
                    type="number"
                    min={0}
                    disabled={!isSuperAdmin}
                    value={r.maxRenewals}
                    onChange={(e) =>
                      updateRuleField(r.memberType, "maxRenewals", Number(e.target.value))
                    }
                    className="jb-input w-full rounded-lg px-3 py-1.5 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor={`ren-days-${r.memberType}`} className="mb-1 block font-bold">
                    Hari Perpanjang
                  </label>
                  <input
                    id={`ren-days-${r.memberType}`}
                    type="number"
                    min={1}
                    disabled={!isSuperAdmin}
                    value={r.renewalDays}
                    onChange={(e) =>
                      updateRuleField(r.memberType, "renewalDays", Number(e.target.value))
                    }
                    className="jb-input w-full rounded-lg px-3 py-1.5 disabled:opacity-60"
                  />
                </div>
              </div>
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await updateBorrowingRuleAction(r);
                    if ("error" in res && res.error) {
                      setMsg({ type: "err", text: res.error });
                      return;
                    }
                    setMsg({ type: "ok", text: `Aturan untuk ${r.memberType} berhasil disimpan.` });
                    router.refresh();
                  }}
                  className="w-full rounded-xl py-2 font-bold text-white cursor-pointer"
                  style={{ backgroundColor: "var(--emerald-700)" }}
                >
                  Simpan Aturan {r.memberType}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Library Profile */}
      <section className="jb-card rounded-2xl p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold">Identitas Sekolah &amp; Kop Laporan Yayasan</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lib-appName" className="mb-1 block font-bold">Nama Aplikasi</label>
            <input id="lib-appName" disabled={!isSuperAdmin} value={lib.appName} onChange={(e) => setLib({ ...lib, appName: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2 disabled:opacity-60" />
          </div>
          <div>
            <label htmlFor="lib-foundation" className="mb-1 block font-bold">Nama Yayasan</label>
            <input id="lib-foundation" disabled={!isSuperAdmin} value={lib.foundationName} onChange={(e) => setLib({ ...lib, foundationName: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2 disabled:opacity-60" />
          </div>
          <div>
            <label htmlFor="lib-misName" className="mb-1 block font-bold">Nama Unit MIS &amp; NPSN</label>
            <div className="flex gap-2">
              <input id="lib-misName" disabled={!isSuperAdmin} value={lib.misName} onChange={(e) => setLib({ ...lib, misName: e.target.value })} className="jb-input flex-1 rounded-xl px-3 py-2 disabled:opacity-60" />
              <input aria-label="NPSN MIS" disabled={!isSuperAdmin} value={lib.misNpsn} onChange={(e) => setLib({ ...lib, misNpsn: e.target.value })} className="jb-input w-28 rounded-xl px-3 py-2 disabled:opacity-60" />
            </div>
          </div>
          <div>
            <label htmlFor="lib-smpName" className="mb-1 block font-bold">Nama Unit SMP &amp; NPSN</label>
            <div className="flex gap-2">
              <input id="lib-smpName" disabled={!isSuperAdmin} value={lib.smpName} onChange={(e) => setLib({ ...lib, smpName: e.target.value })} className="jb-input flex-1 rounded-xl px-3 py-2 disabled:opacity-60" />
              <input aria-label="NPSN SMP" disabled={!isSuperAdmin} value={lib.smpNpsn} onChange={(e) => setLib({ ...lib, smpNpsn: e.target.value })} className="jb-input w-28 rounded-xl px-3 py-2 disabled:opacity-60" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lib-address" className="mb-1 block font-bold">Alamat Lengkap</label>
            <input id="lib-address" disabled={!isSuperAdmin} value={lib.address} onChange={(e) => setLib({ ...lib, address: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2 disabled:opacity-60" />
          </div>
          <div>
            <label htmlFor="lib-head" className="mb-1 block font-bold">Nama Kepala Perpustakaan (Tanda Tangan Laporan)</label>
            <input id="lib-head" disabled={!isSuperAdmin} value={lib.headLibrarianName} onChange={(e) => setLib({ ...lib, headLibrarianName: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2 disabled:opacity-60" />
          </div>
        </div>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={async () => {
              const res = await updateLibrarySettingsAction(lib);
              if ("error" in res && res.error) {
                setMsg({ type: "err", text: res.error });
                return;
              }
              setMsg({ type: "ok", text: "Identitas perpustakaan berhasil diperbarui." });
              router.refresh();
            }}
            className="rounded-xl px-5 py-2 font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--emerald-700)" }}
          >
            Simpan Profil Perpustakaan
          </button>
        )}
      </section>

      {/* Admin Accounts */}
      <section className="jb-card rounded-2xl p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold">Akun Pustakawan / Admin</h2>
        {isSuperAdmin && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="Username baru" aria-label="Username baru" className="jb-input rounded-xl px-3 py-2" />
            <input value={newFullName} onChange={(e) => setNewFullName(e.target.value)} placeholder="Nama lengkap" aria-label="Nama lengkap" className="jb-input rounded-xl px-3 py-2" />
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Kata sandi (min 8)" aria-label="Kata sandi baru" className="jb-input rounded-xl px-3 py-2" />
            <div className="flex gap-2">
              <select value={newRole} onChange={(e) => setNewRole(e.target.value as "LIBRARIAN" | "SUPER_ADMIN")} aria-label="Peran akun" className="jb-input rounded-xl px-2 py-2">
                <option value="LIBRARIAN">Pustakawan</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  const res = await createAdminAccountAction({
                    username: newUsername,
                    fullName: newFullName,
                    password: newPassword,
                    role: newRole,
                  });
                  if ("error" in res && res.error) {
                    setMsg({ type: "err", text: res.error });
                  } else {
                    setNewUsername("");
                    setNewFullName("");
                    setNewPassword("");
                    setMsg({ type: "ok", text: "Akun petugas baru berhasil dibuat." });
                    router.refresh();
                  }
                }}
                className="rounded-xl px-3 py-2 font-bold text-white cursor-pointer shrink-0"
                style={{ backgroundColor: "var(--emerald-700)" }}
              >
                Tambah
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-2">
          {adminsList.map((a) => {
            const isSelf = a.id === currentAdmin.id;
            return (
              <div
                key={a.id}
                className="flex items-center gap-2.5 rounded-xl border px-3 py-2"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
              >
                <div>
                  <span className="font-bold">{a.fullName}</span> (@{a.username}) &bull;{" "}
                  <span>{a.role === "SUPER_ADMIN" ? "Super Admin" : "Pustakawan"}</span>
                  {!a.isActive && (
                    <span
                      className="ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: "var(--rose-100)", color: "var(--rose-600)" }}
                    >
                      Nonaktif
                    </span>
                  )}
                </div>
                {isSuperAdmin && !isSelf && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await toggleAdminActiveAction(a.id);
                      if ("error" in res && res.error) {
                        setMsg({ type: "err", text: res.error });
                      } else if ("ok" in res && res.ok) {
                        setMsg({
                          type: "ok",
                          text: `Akun @${res.username} berhasil ${res.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
                        });
                        router.refresh();
                      }
                    }}
                    className="rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer"
                    style={
                      a.isActive
                        ? { borderColor: "var(--rose-600)", color: "var(--rose-600)" }
                        : { borderColor: "var(--emerald-600)", color: "var(--emerald-700)" }
                    }
                  >
                    {a.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
