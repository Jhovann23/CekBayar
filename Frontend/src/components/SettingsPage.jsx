import { useState } from 'react';
import { formatRupiah } from '../data/mockData';
import './SettingsPage.css';

const LIMIT_PRESETS = [100000, 200000, 500000];

function SettingsPage({ settings, onSaveSettings }) {
  const [storeName, setStoreName] = useState(settings.storeName);
  const [bankName, setBankName] = useState(settings.bankName);
  const [bankAccount, setBankAccount] = useState(settings.bankAccount);
  const [limitInput, setLimitInput] = useState(String(settings.autoApproveLimit));
  const [windowInput, setWindowInput] = useState(String(settings.matchWindowHours));
  const [retryInput, setRetryInput] = useState(String(settings.retryDelayMinutes));
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const parsedLimit = Number(limitInput.replace(/[^\d]/g, '')) || 0;

  const handleSubmit = (event) => {
    event.preventDefault();
    const numericLimit = Number(limitInput.replace(/[^\d]/g, ''));
    const numericWindow = Number(windowInput);
    const numericRetry = Number(retryInput);

    if (!storeName.trim() || !bankName.trim() || !bankAccount.trim()) {
      setErrorMsg('Nama toko, nama bank, dan nomor rekening wajib diisi.');
      setSavedNotice(false);
      return;
    }

    if (!numericLimit || numericLimit < 1000) {
      setErrorMsg('Batas auto-setuju minimal Rp1.000.');
      setSavedNotice(false);
      return;
    }

    if (!numericWindow || numericWindow < 1 || numericWindow > 24) {
      setErrorMsg('Jendela pencarian mutasi harus di antara 1 hingga 24 jam.');
      setSavedNotice(false);
      return;
    }

    if (!numericRetry || numericRetry < 1 || numericRetry > 120) {
      setErrorMsg('Jeda cek ulang harus di antara 1 hingga 120 menit.');
      setSavedNotice(false);
      return;
    }

    onSaveSettings({
      storeName: storeName.trim(),
      bankName: bankName.trim(),
      bankAccount: bankAccount.trim(),
      autoApproveLimit: numericLimit,
      matchWindowHours: numericWindow,
      retryDelayMinutes: numericRetry,
    });

    setErrorMsg('');
    setSavedNotice(true);
  };

  return (
    <>
      <header className="page-header">
        <h1>Pengaturan</h1>
        <p>
          Atur batas persetujuan otomatis agen, parameter pencarian mutasi, dan
          identitas rekening toko.
        </p>
      </header>

      <form className="settings-layout" onSubmit={handleSubmit}>
        <section className="settings-card">
          <h2>Aturan agen & persetujuan otomatis</h2>
          <p className="settings-desc">
            Pesanan dengan nominal di bawah{' '}
            <strong>{formatRupiah(parsedLimit)}</strong> yang seluruh
            pemeriksaannya lolos (nominal sama, referensi unik, dan mutasi
            cocok) akan ditandai Lunas otomatis. Nominal sama dengan atau di
            atas batas ini selalu masuk ke <strong>Antrean persetujuan</strong>.
          </p>

          <label className="settings-field">
            <span>Batas auto-setuju (Rp)</span>
            <input
              type="text"
              inputMode="numeric"
              value={limitInput}
              onChange={(event) => {
                setLimitInput(event.target.value);
                setSavedNotice(false);
              }}
            />
          </label>

          <div className="settings-presets">
            <span className="settings-preset-label">Pilihan cepat:</span>
            {LIMIT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`settings-chip ${parsedLimit === preset ? 'active' : ''}`}
                onClick={() => {
                  setLimitInput(String(preset));
                  setSavedNotice(false);
                }}
              >
                {formatRupiah(preset)}
              </button>
            ))}
          </div>

          <div className="settings-row-two">
            <label className="settings-field">
              <span>Jendela cari mutasi (jam)</span>
              <input
                type="number"
                min="1"
                max="24"
                value={windowInput}
                onChange={(event) => {
                  setWindowInput(event.target.value);
                  setSavedNotice(false);
                }}
              />
            </label>

            <label className="settings-field">
              <span>Jeda cek ulang (menit)</span>
              <input
                type="number"
                min="1"
                max="120"
                value={retryInput}
                onChange={(event) => {
                  setRetryInput(event.target.value);
                  setSavedNotice(false);
                }}
              />
            </label>
          </div>
        </section>

        <section className="settings-card">
          <h2>Identitas rekening toko</h2>
          <p className="settings-desc">
            Ditampilkan pada Halaman bayar pembeli. Gunakan data sintetis selama
            pengujian.
          </p>

          <div className="settings-stack">
            <label className="settings-field">
              <span>Nama toko</span>
              <input
                type="text"
                value={storeName}
                onChange={(event) => {
                  setStoreName(event.target.value);
                  setSavedNotice(false);
                }}
              />
            </label>

            <div className="settings-row-two">
              <label className="settings-field">
                <span>Nama bank</span>
                <input
                  type="text"
                  value={bankName}
                  onChange={(event) => {
                    setBankName(event.target.value);
                    setSavedNotice(false);
                  }}
                />
              </label>

              <label className="settings-field">
                <span>Nomor rekening</span>
                <input
                  type="text"
                  value={bankAccount}
                  onChange={(event) => {
                    setBankAccount(event.target.value);
                    setSavedNotice(false);
                  }}
                />
              </label>
            </div>
          </div>
        </section>

        <section className="settings-card">
          <h2>Status integrasi (MVP)</h2>
          <div className="settings-status-list">
            <div className="settings-status-row">
              <div>
                <strong>Bot Telegram (adaptor saluran)</strong>
                <span>Pengiriman dan balasan pembeli via bot</span>
              </div>
              <span className="status-badge badge-neutral">
                Menunggu backend Go
              </span>
            </div>

            <div className="settings-status-row">
              <div>
                <strong>Sumber mutasi bank</strong>
                <span>Pembacaan transaksi masuk sebagai acuan utama</span>
              </div>
              <span className="status-badge badge-warning">
                Impor CSV / Simulator
              </span>
            </div>
          </div>
        </section>

        {errorMsg && <p className="settings-error">{errorMsg}</p>}
        {savedNotice && (
          <div className="settings-saved">
            Pengaturan disimpan. Perubahan langsung berlaku pada Halaman bayar
            pembeli dan simulasi agen.
          </div>
        )}

        <div className="settings-actions">
          <button type="submit" className="btn-primary settings-save-btn">
            Simpan pengaturan
          </button>
        </div>
      </form>
    </>
  );
}

export default SettingsPage;