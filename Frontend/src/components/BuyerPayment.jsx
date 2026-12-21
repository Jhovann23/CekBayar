import { useState } from 'react';
import { formatRupiah } from '../data/mockData';
import './BuyerPayment.css';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

const ORDER_STATUS_LABEL = {
  menunggu_bukti: 'Menunggu bukti',
  perlu_keputusan: 'Ditinjau',
  lunas: 'Lunas',
  ditolak: 'Ditolak',
};

function getStepperItems(status) {
  if (status === 'menunggu_bukti') {
    return [
      { label: 'Bukti diterima', state: 'pending' },
      { label: 'Diperiksa agen', state: 'pending' },
      { label: 'Lunas', state: 'pending' },
    ];
  }

  if (status === 'perlu_keputusan') {
    return [
      { label: 'Bukti diterima', state: 'done' },
      { label: 'Diperiksa agen', state: 'active' },
      { label: 'Lunas', state: 'pending' },
    ];
  }

  if (status === 'ditolak') {
    return [
      { label: 'Bukti diterima', state: 'done' },
      { label: 'Diperiksa agen', state: 'error' },
      { label: 'Lunas', state: 'pending' },
    ];
  }

  return [
    { label: 'Bukti diterima', state: 'done' },
    { label: 'Diperiksa agen', state: 'done' },
    { label: 'Lunas', state: 'done' },
  ];
}

function BuyerPayment({
  order,
  orders,
  settings,
  onSelectOrder,
  onSubmitProof,
  onBackToDashboard,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [copiedField, setCopiedField] = useState(null);
  const [isReuploading, setIsReuploading] = useState(false);

  const showUploadForm = order.status === 'menunggu_bukti' || isReuploading;
  const stepperItems = getStepperItems(order.status);

  const handleCopy = async (field, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField(null);
      }, 1800);
    } catch {
      setCopiedField(null);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setUploadError('');

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl('');
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setSelectedFile(null);
      setPreviewUrl('');
      setUploadError('Format file harus JPG atau PNG.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setPreviewUrl('');
      setUploadError('Ukuran gambar maksimal 5 MB.');
      return;
    }

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsDataURL(file);
  };

  const handleUseSyntheticSample = () => {
    setUploadError('');
    setPreviewUrl('');
    setSelectedFile({
      name: `bukti_${order.id.toLowerCase()}_sintetis.png`,
      isSynthetic: true,
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setUploadError('Pilih gambar bukti transfer terlebih dahulu.');
      return;
    }

    const now = new Date();
    const formattedTime = now
      .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      .replace('.', ':');
    const randomRef = Math.floor(10000 + Math.random() * 89999);

    onSubmitProof(order.id, {
      fileName: selectedFile.name,
      amount: order.totalAmount,
      time: formattedTime,
      sender: order.buyerName.toUpperCase(),
      ref: `TRX${randomRef}`,
      bankName: `${settings.bankName} (Sintetis)`,
      previewUrl: previewUrl || '',
    });

    setSelectedFile(null);
    setPreviewUrl('');
    setUploadError('');
    setIsReuploading(false);
  };

  return (
    <div className="buyer-page">
      <div className="buyer-demo-bar">
        <button
          type="button"
          className="btn-outline"
          onClick={onBackToDashboard}
        >
          ← Kembali ke Dashboard Pemilik
        </button>

        <label className="buyer-demo-select">
          <span>Simulasi pesanan</span>
          <select
            value={order.id}
            onChange={(event) => onSelectOrder(event.target.value)}
          >
            {orders.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id} — {item.itemName} ({ORDER_STATUS_LABEL[item.status]})
              </option>
            ))}
          </select>
        </label>
      </div>

      <main className="buyer-card">
        <div className="buyer-brand">CekBayar</div>

        <header className="buyer-header">
          <h1>Bayar pesanan {order.id}</h1>
          <div className="buyer-store">{settings.storeName}</div>
          <p>
            Transfer sesuai nominal di bawah, lalu unggah bukti transfernya.
          </p>
        </header>

        <section className="buyer-breakdown">
          <div className="buyer-row">
            <span>{order.itemName}</span>
            <span className="buyer-num">{formatRupiah(order.baseAmount)}</span>
          </div>
          <div className="buyer-row">
            <span>Kode unik (agar transfer dikenali)</span>
            <span className="buyer-num">{formatRupiah(order.uniqueCode)}</span>
          </div>
          <div className="buyer-row buyer-row-total">
            <span>Total transfer</span>
            <div className="buyer-copy-group">
              <strong className="buyer-num">
                {formatRupiah(order.totalAmount)}
              </strong>
              <button
                type="button"
                className="buyer-copy-btn"
                onClick={() => handleCopy('nominal', String(order.totalAmount))}
              >
                {copiedField === 'nominal' ? 'Disalin' : 'Salin'}
              </button>
            </div>
          </div>
        </section>

        <section className="buyer-destination">
          <span className="buyer-label">Tujuan transfer</span>
          <div className="buyer-bank-row">
            <div>
              <div className="buyer-bank-number">
                {settings.bankName} {settings.bankAccount}
              </div>
              <div className="buyer-bank-owner">a.n. {settings.storeName}</div>
            </div>
            <button
              type="button"
              className="buyer-copy-btn"
              onClick={() => handleCopy('rekening', settings.bankAccount)}
            >
              {copiedField === 'rekening' ? 'Disalin' : 'Salin'}
            </button>
          </div>
        </section>

        {showUploadForm ? (
          <form className="buyer-upload-section" onSubmit={handleSubmit}>
            <h2>Unggah tangkapan layar bukti transfer</h2>
            <p className="buyer-hint">JPG atau PNG, maksimal 5 MB</p>

            <div className="buyer-upload-controls">
              <label className="buyer-file-btn">
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleFileChange}
                />
                Pilih gambar
              </label>

              <button
                type="button"
                className="buyer-sample-btn"
                onClick={handleUseSyntheticSample}
              >
                Pakai contoh bukti sintetis
              </button>
            </div>

            {selectedFile && (
              <div className="buyer-file-preview">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Pratinjau bukti transfer"
                    className="buyer-preview-img"
                  />
                ) : (
                  <div className="buyer-synthetic-box">
                    Bukti sintetis siap dikirim
                  </div>
                )}
                <div className="buyer-file-name">{selectedFile.name}</div>
              </div>
            )}

            {uploadError && <p className="buyer-error">{uploadError}</p>}

            <div className="buyer-submit-row">
              {isReuploading && (
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setIsReuploading(false);
                    setUploadError('');
                    setSelectedFile(null);
                    setPreviewUrl('');
                  }}
                >
                  Batal
                </button>
              )}

              <button
                type="submit"
                className="btn-primary buyer-submit-btn"
                disabled={!selectedFile}
              >
                Kirim bukti
              </button>
            </div>
          </form>
        ) : order.status === 'perlu_keputusan' ? (
          <section className="buyer-status-box pending">
            <strong>Bukti transfer sedang ditinjau</strong>
            <p>
              Agen sedang memeriksa bukti Anda (
              {order.proof?.fileName || 'bukti transfer'}). Karena memerlukan
              pengecekan tambahan oleh pemilik toko, status akan diperbarui
              otomatis setelah ditinjau.
            </p>
          </section>
        ) : order.status === 'lunas' ? (
          <section className="buyer-status-box success">
            <strong>Pembayaran lunas dan terverifikasi</strong>
            <p>
              Terima kasih, {order.buyerName}. Pesanan {order.id} sebesar{' '}
              {formatRupiah(order.totalAmount)} sudah kami terima dan segera
              diproses.
            </p>
          </section>
        ) : (
          <section className="buyer-status-box danger">
            <strong>Verifikasi pembayaran ditolak</strong>
            <p>
              {order.review?.rejectReply ||
                'Bukti transfer belum cocok dengan mutasi bank. Mohon kirimkan notifikasi resmi dari bank Anda.'}
            </p>
            <button
              type="button"
              className="btn-outline buyer-reupload-btn"
              onClick={() => setIsReuploading(true)}
            >
              Unggah ulang bukti
            </button>
          </section>
        )}

        <section className="buyer-stepper-section">
          <h2>Status pembayaran</h2>
          <ol className="buyer-stepper">
            {stepperItems.map((step) => (
              <li key={step.label} className={`buyer-step ${step.state}`}>
                <span className="buyer-step-icon" aria-hidden="true">
                  {step.state === 'done'
                    ? '✓'
                    : step.state === 'error'
                      ? '!'
                      : step.state === 'active'
                        ? '•'
                        : ''}
                </span>
                <span>{step.label}</span>
              </li>
            ))}
          </ol>
        </section>

        <p className="buyer-footnote">
          Pembayaran diperiksa otomatis. Jika perlu, pemilik toko akan
          memeriksanya langsung dan Anda dikabari lewat Telegram atau halaman
          ini.
        </p>
      </main>
    </div>
  );
}

export default BuyerPayment;