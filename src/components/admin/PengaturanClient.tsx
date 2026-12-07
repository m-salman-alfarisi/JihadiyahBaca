"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  createAdminAccountAction,
  updateBorrowingRuleAction,
  updateLibrarySettingsAction,
} from "@/app/admin/pengaturan/actions";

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
}: {
  rules: RuleItem[];
  settings: SettingsData;
  adminsList: { id: string; username: string; fullName: string; role: string; isActive: boolean }[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [ruleState, setRuleState] = useState<RuleItem[]>(rules);
  const [lib, setLib] = useState<SettingsData>(settings);

  const [newUsername, setNewUsername] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"LIBRARIAN" | "SUPER_ADMIN">("LIBRARIAN");

  function updateRuleField(memberType: string, field: keyof RuleItem, val: number) {
    setRuleState((prev) =>
      prev.map((r) => (r.memberType === memberType ? { ...r, [field]: val } : r))
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Pengaturan Sistem &amp; Aturan Pinjam</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Atur batas pinjaman &amp; saran denda per kategori (Siswa MIS, Siswa SMP, Guru), profil kop surat yayasan, dan akun petugas.
        </p>
      </div>

      {msg && (
        <div
          className="rounded-xl border px-4 py-2.5 text-xs font-semibold"
          style={{
            backgroundColor: "var(--emerald-50)",
            borderColor: "var(--emerald-600)",
            color: "var(--emerald-800)",
          }}
        >
          {msg}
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
              <div className="text-sm font-extrabold">{r.memberType}</div>
              <div>
                <label className="mb-1 block font-bold">Maksimal Buku</label>
                <input
                  type="number"
                  value={r.maxBooks}
                  onChange={(e) => updateRuleField(r.memberType, "maxBooks", Number(e.target.value))}
                  className="jb-input w-full rounded-lg px-3 py-1.5"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Lama Pinjam (Hari)</label>
                <input
                  type="number"
                  value={r.loanDurationDays}
                  onChange={(e) =>
                    updateRuleField(r.memberType, "loanDurationDays", Number(e.target.value))
                  }
                  className="jb-input w-full rounded-lg px-3 py-1.5"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Tarif Saran Denda (Rp / Hari)</label>
                <input
                  type="number"
                  step={100}
                  value={r.finePerDay}
                  onChange={(e) =>
                    updateRuleField(r.memberType, "finePerDay", Number(e.target.value))
                  }
                  className="jb-input w-full rounded-lg px-3 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-bold">Maks Perpanjang</label>
                  <input
                    type="number"
                    value={r.maxRenewals}
                    onChange={(e) =>
                      updateRuleField(r.memberType, "maxRenewals", Number(e.target.value))
                    }
                    className="jb-input w-full rounded-lg px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Hari Perpanjang</label>
                  <input
                    type="number"
                    value={r.renewalDays}
                    onChange={(e) =>
                      updateRuleField(r.memberType, "renewalDays", Number(e.target.value))
                    }
                    className="jb-input w-full rounded-lg px-3 py-1.5"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await updateBorrowingRuleAction(r);
                  setMsg(`Aturan untuk ${r.memberType} berhasil disimpan.`);
                  router.refresh();
                }}
                className="w-full rounded-xl py-2 font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--emerald-700)" }}
              >
                Simpan Aturan {r.memberType}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Library Profile */}
      <section className="jb-card rounded-2xl p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold">Identitas Sekolah &amp; Kop Laporan Yayasan</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-bold">Nama Aplikasi</label>
            <input value={lib.appName} onChange={(e) => setLib({ ...lib, appName: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2" />
          </div>
          <div>
            <label className="mb-1 block font-bold">Nama Yayasan</label>
            <input value={lib.foundationName} onChange={(e) => setLib({ ...lib, foundationName: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2" />
          </div>
          <div>
            <label className="mb-1 block font-bold">Nama Unit MIS &amp; NPSN</label>
            <div className="flex gap-2">
              <input value={lib.misName} onChange={(e) => setLib({ ...lib, misName: e.target.value })} className="jb-input flex-1 rounded-xl px-3 py-2" />
              <input value={lib.misNpsn} onChange={(e) => setLib({ ...lib, misNpsn: e.target.value })} className="jb-input w-28 rounded-xl px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">Nama Unit SMP &amp; NPSN</label>
            <div className="flex gap-2">
              <input value={lib.smpName} onChange={(e) => setLib({ ...lib, smpName: e.target.value })} className="jb-input flex-1 rounded-xl px-3 py-2" />
              <input value={lib.smpNpsn} onChange={(e) => setLib({ ...lib, smpNpsn: e.target.value })} className="jb-input w-28 rounded-xl px-3 py-2" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold">Alamat Lengkap</label>
            <input value={lib.address} onChange={(e) => setLib({ ...lib, address: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2" />
          </div>
          <div>
            <label className="mb-1 block font-bold">Nama Kepala Perpustakaan (Tanda Tangan Laporan)</label>
            <input value={lib.headLibrarianName} onChange={(e) => setLib({ ...lib, headLibrarianName: e.target.value })} className="jb-input w-full rounded-xl px-3 py-2" />
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await updateLibrarySettingsAction(lib);
            setMsg("Identitas perpustakaan berhasil diperbarui.");
            router.refresh();
          }}
          className="rounded-xl px-5 py-2 font-bold text-white cursor-pointer"
          style={{ backgroundColor: "var(--emerald-700)" }}
        >
          Simpan Profil Perpustakaan
        </button>
      </section>

      {/* Admin Accounts */}
      <section className="jb-card rounded-2xl p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold">Akun Pustakawan / Admin</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="Username baru" className="jb-input rounded-xl px-3 py-2" />
          <input value={newFullName} onChange={(e) => setNewFullName(e.target.value)} placeholder="Nama lengkap" className="jb-input rounded-xl px-3 py-2" />
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Kata sandi (min 6)" className="jb-input rounded-xl px-3 py-2" />
          <div className="flex gap-2">
            <select value={newRole} onChange={(e) => setNewRole(e.target.value as "LIBRARIAN" | "SUPER_ADMIN")} className="jb-input rounded-xl px-2 py-2">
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
                if ("error" in res && res.error) setMsg(res.error);
                else {
                  setNewUsername("");
                  setNewFullName("");
                  setNewPassword("");
                  setMsg("Akun petugas baru berhasil dibuat.");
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

        <div className="flex flex-wrap gap-2 pt-2">
          {adminsList.map((a) => (
            <div key={a.id} className="rounded-xl border px-3 py-2" style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}>
              <span className="font-bold">{a.fullName}</span> (@{a.username}) &bull; {a.role}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
