import { useState } from 'react';
import { formatRupiah } from '../data/mockData';

function normalizeSettings(raw) {
  return {
    storeName: raw?.storeName || 'Toko Rina Kreasi',
    bankName: raw?.bankName || 'Bank Contoh',
    accountNumber: raw?.accountNumber || '0123 4567 89',
    accountHolder: raw?.accountHolder || raw?.storeName || 'Toko Rina Kreasi',
    autoApproveLimit:
      raw?.autoApproveLimit !== undefined
        ? String(raw.autoApproveLimit)
        : '200000',
    mutationWindowHours:
      raw?.mutationWindowHours !== undefined
        ? String(raw.mutationWindowHours)
        : '2',
    recheckDelayMinutes:
      raw?.recheckDelayMinutes !== undefined
        ? String(raw.recheckDelayMinutes)
        : '15',
    amountTolerance:
      raw?.amountTolerance !== undefined ? String(raw.amountTolerance) : '0',
    autoApproveExactMatch:
      raw?.autoApproveExactMatch !== undefined
        ? Boolean(raw.autoApproveExactMatch)
        : true,
    requireHumanOnDuplicateRef:
      raw?.requireHumanOnDuplicateRef !== undefined
        ? Boolean(raw.requireHumanOnDuplicateRef)
        : true,
    requireHumanOnMissingMutation:
      raw?.requireHumanOnMissingMutation !== undefined
        ? Boolean(raw.requireHumanOnMissingMutation)
        : true,
  };
}

function SettingsPage({ settings, defaultSettings, onSaveSettings }) {
  const [form, setForm] = useState(() => normalizeSettings(settings));
  const [error, setError] = useState('');
  const [savedAt, setSavedAt] = useState('');

  const limitPreview =
    form.autoApproveLimit !== '' &&
    Number.isFinite(Number(form.autoApproveLimit)) &&
    Number(form.autoApproveLimit) >= 0
      ? formatRupiah(Number(form.autoApproveLimit))
      : '-';

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError('');
    setSavedAt('');
  };

  const handleReset = () => {
    setForm(normalizeSettings(defaultSettings));
    setError('');
    setSavedAt('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleanStore = form.storeName.trim();
    const cleanBank = form.bankName.trim();
    const cleanAccount = form.accountNumber.trim();
    const cleanHolder = form.accountHolder.trim();

    if (!cleanStore || !cleanBank || !cleanAccount || !cleanHolder) {
      setError('Nama toko, bank, nomor rekening, dan atas nama wajib diisi.');
      return;
    }

    const autoApproveLimit = Number(form.autoApproveLimit);
    const windowHours = Number(form.mutationWindowHours);
    const delayMinutes = Number(form.recheckDelayMinutes);
    const tolerance = Number(form.amountTolerance);

    if (
      form.autoApproveLimit === '' ||
      !Number.isFinite(autoApproveLimit) ||
      autoApproveLimit < 0
    ) {
      setError('Batas auto-setuju harus berupa angka Rp0 atau lebih.');
      return;
    }

    if (!Number.isFinite(windowHours) || windowHours < 1 || windowHours > 48) {
      setError('Jendela cek mutasi harus antara 1 sampai 48 jam.');
      return;
    }

    if (
      !Number.isFinite(delayMinutes) ||
      delayMinutes < 1 ||
      delayMinutes > 120
    ) {
      setError('Tunda cek ulang harus antara 1 sampai 120 menit.');
      return;
    }

    if (!Number.isFinite(tolerance) || tolerance < 0) {
      setError('Toleransi selisih tidak boleh negatif.');
      return;
    }

    onSaveSettings({
      ...settings,
      storeName: cleanStore,
      bankName: cleanBank,
      accountNumber: cleanAccount,
      accountHolder: cleanHolder,
      autoApproveLimit,
      mutationWindowHours: windowHours,
      recheckDelayMinutes: delayMinutes,
      amountTolerance: tolerance,
      autoApproveExactMatch: form.autoApproveExactMatch,
      requireHumanOnDuplicateRef: form.requireHumanOnDuplicateRef,
      requireHumanOnMissingMutation: form.requireHumanOnMissingMutation,
    });

    setSavedAt(
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })
    );
  };

  return (
    <div>
      {/* Header halaman */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-ink text-[40px] leading-none font-extrabold tracking-tight">
          Pengaturan
        </h1>

        <button
          type="button"
          onClick={handleReset}
          className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors"
        >
          Kembalikan default
        </button>
      </header>

      <form onSubmit={handleSubmit} className="mt-7 space-y-6">
        {/* Bagian 1: Profil toko & rekening */}
        <section className="bg-paper border-ledge border-b-[3px] p-6">
          <div className="border-rule-dashed border-b border-dashed pb-3">
            <h2 className="font-display text-ink text-2xl leading-none font-extrabold">
              Profil toko & rekening tujuan
            </h2>
            <p className="text-ink-muted mt-1 text-xs">
              Data ini langsung ditampilkan di sidebar dan halaman bayar
              pembeli.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Nama toko
              </span>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => handleChange('storeName', e.target.value)}
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Nama bank
              </span>
              <input
                type="text"
                value={form.bankName}
                onChange={(e) => handleChange('bankName', e.target.value)}
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Nomor rekening
              </span>
              <input
                type="text"
                value={form.accountNumber}
                onChange={(e) => handleChange('accountNumber', e.target.value)}
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] tabular-nums focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Atas nama rekening
              </span>
              <input
                type="text"
                value={form.accountHolder}
                onChange={(e) => handleChange('accountHolder', e.target.value)}
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>
          </div>
        </section>

        {/* Bagian 2: Parameter pemeriksaan agen */}
        <section className="bg-paper border-ledge border-b-[3px] p-6">
          <div className="border-rule-dashed border-b border-dashed pb-3">
            <h2 className="font-display text-ink text-2xl leading-none font-extrabold">
              Parameter pemeriksaan agen
            </h2>
            <p className="text-ink-muted mt-1 text-xs">
              Ambang kerja agen saat mencocokkan bukti transfer dengan mutasi
              bank.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Batas auto-setuju (Rp)
              </span>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.autoApproveLimit}
                onChange={(e) =>
                  handleChange('autoApproveLimit', e.target.value)
                }
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] tabular-nums focus:outline-none"
              />
              <span className="text-ink-muted mt-1.5 block text-[11px]">
                Aktif: <strong className="text-ink">{limitPreview}</strong> (≥
                batas wajib tinjau manual)
              </span>
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Jendela cek mutasi (jam)
              </span>
              <input
                type="number"
                min={1}
                max={48}
                value={form.mutationWindowHours}
                onChange={(e) =>
                  handleChange('mutationWindowHours', e.target.value)
                }
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] tabular-nums focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Tunda cek ulang (menit)
              </span>
              <input
                type="number"
                min={1}
                max={120}
                value={form.recheckDelayMinutes}
                onChange={(e) =>
                  handleChange('recheckDelayMinutes', e.target.value)
                }
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] tabular-nums focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Toleransi selisih (Rp)
              </span>
              <input
                type="number"
                min={0}
                value={form.amountTolerance}
                onChange={(e) =>
                  handleChange('amountTolerance', e.target.value)
                }
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] tabular-nums focus:outline-none"
              />
            </label>
          </div>

          <div className="border-rule divide-rule mt-6 divide-y border-t">
            {[
              {
                field: 'autoApproveExactMatch',
                title: 'Tandai lunas otomatis jika mutasi cocok di bawah batas',
                desc: 'Hanya berlaku bila nominal sama persis, referensi belum dipakai, mutasi ditemukan, dan tagihan di bawah batas auto-setuju.',
              },
              {
                field: 'requireHumanOnDuplicateRef',
                title: 'Wajib berhenti di pemilik jika referensi ganda',
                desc: 'Pesanan langsung masuk Antrean persetujuan untuk ditinjau manual.',
              },
              {
                field: 'requireHumanOnMissingMutation',
                title: 'Wajib berhenti di pemilik jika mutasi tidak ditemukan',
                desc: 'Setelah cek ulang +15 menit tetap kosong, agen hanya memberi rekomendasi.',
              },
            ].map((item) => {
              const checked = Boolean(form[item.field]);
              return (
                <label
                  key={item.field}
                  className="flex cursor-pointer items-start gap-3 py-3.5"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => handleChange(item.field, e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 text-[11px] leading-none font-bold transition-colors ${
                      checked
                        ? 'border-forest bg-forest text-paper'
                        : 'border-ink bg-paper text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  <span>
                    <span className="text-ink block text-[13px] font-bold">
                      {item.title}
                    </span>
                    <span className="text-ink-muted mt-0.5 block text-xs leading-relaxed">
                      {item.desc}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {error && (
          <div className="border-status-danger border-[1.5px] border-dashed bg-[#fdf4f3] px-4 py-3 text-xs font-semibold text-[#9f2323]">
            {error}
          </div>
        )}

        {savedAt && (
          <div className="border-status-ok border-[1.5px] border-dashed bg-[#f0fdf4] px-4 py-3 text-xs text-[#166534]">
            Pengaturan tersimpan pada pukul {savedAt} (aktif di sesi browser
            ini).
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="submit"
            className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover border-2 px-6 py-2.5 text-lg leading-none font-bold transition-colors"
          >
            Simpan pengaturan
          </button>
        </div>
      </form>
    </div>
  );
}

export default SettingsPage;