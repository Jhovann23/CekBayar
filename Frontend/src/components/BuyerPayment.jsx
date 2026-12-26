import { useRef, useState } from 'react';
import { formatRupiah } from '../data/mockData';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

const STATUS_BADGE = {
  menunggu_bukti: {
    label: 'Menunggu bukti',
    className: 'border-status-idle text-status-idle',
  },
  perlu_keputusan: {
    label: 'Diperiksa',
    className: 'border-status-warn text-status-warn',
  },
  lunas: {
    label: 'Lunas',
    className: 'border-status-ok text-status-ok',
  },
  ditolak: {
    label: 'Ditolak',
    className: 'border-status-danger text-status-danger',
  },
};

const SYNTHETIC_SCENARIOS = [
  { id: 'asli', label: 'Asli', tone: 'border-status-ok text-status-ok' },
  { id: 'editan', label: 'Editan', tone: 'border-status-warn text-status-warn' },
  {
    id: 'duplikat',
    label: 'Duplikat',
    tone: 'border-status-danger text-status-danger',
  },
  {
    id: 'kurang_bayar',
    label: 'Kurang bayar',
    tone: 'border-status-info text-status-info',
  },
];

function splitRupiahParts(amount) {
  const formatted = formatRupiah(amount);
  if (formatted.length <= 3) {
    return { prefix: '', unique: formatted };
  }
  return {
    prefix: formatted.slice(0, -3),
    unique: formatted.slice(-3),
  };
}

function getCurrentTimeShort() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCurrentDateShort() {
  return new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function renderSyntheticReceiptUrl(details) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 350;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return Promise.resolve('');
  }

  // Latar kertas nota
  ctx.fillStyle = '#fafbf9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header hijau hutan
  ctx.fillStyle = '#0e3a2f';
  ctx.fillRect(0, 0, canvas.width, 54);
  ctx.fillStyle = '#fafbf9';
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillText('BUKTI TRANSFER BANK (CONTOH)', 24, 33);

  // Garis bingkai luar putus-putus
  ctx.strokeStyle = '#0e3a2f';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.setLineDash([]);

  // Status & nominal besar
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillText('TRANSFER BERHASIL', 24, 88);

  ctx.fillStyle = '#12211c';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.fillText(formatRupiah(details.readAmount), 24, 132);

  // Garis pemisah putus-putus
  ctx.strokeStyle = '#7c9389';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(24, 152);
  ctx.lineTo(canvas.width - 24, 152);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rincian baris transaksi
  const rows = [
    ['Waktu', `${details.dateLabel} · ${details.time}`],
    ['Pengirim', details.sender],
    ['Penerima', details.recipient],
    ['Referensi', details.reference],
    ['Catatan', `${details.orderId} · ${details.itemName}`],
  ];

  ctx.font = '13px "Courier New", monospace';
  rows.forEach(([label, value], idx) => {
    const y = 182 + idx * 28;
    ctx.fillStyle = '#4b6158';
    ctx.fillText(label, 24, y);
    ctx.fillStyle = '#12211c';
    ctx.fillText(String(value).slice(0, 30), 135, y);
  });

  // Watermark bawah agar tidak disalahgunakan
  ctx.fillStyle = '#b45309';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText(
    'DATA SINTETIS — HANYA UNTUK DEMO CEKBAYAR',
    24,
    canvas.height - 22
  );

  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(canvas.toDataURL('image/png'));
        }
      }, 'image/png');
    } else {
      resolve(canvas.toDataURL('image/png'));
    }
  });
}

function BuyerPayment({
  orders,
  selectedOrderId,
  onSelectOrder,
  settings,
  onSubmitProof,
  onBackToDashboard,
}) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [submitResult, setSubmitResult] = useState(null);

  const activeOrder =
    orders.find((order) => order.id === selectedOrderId) ||
    orders.find((order) => order.status === 'menunggu_bukti') ||
    orders[0] ||
    null;

  if (!activeOrder) {
    return (
      <div className="bg-sage text-ink flex min-h-screen items-center justify-center p-6">
        <div className="bg-paper border-ledge border-b-[3px] p-6 text-center">
          <p className="text-sm">Belum ada pesanan yang dapat ditampilkan.</p>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="border-ink bg-paper font-display text-ink hover:bg-paper-muted mt-4 border-2 px-5 py-2 text-lg font-bold"
          >
            Kembali ke dasbor
          </button>
        </div>
      </div>
    );
  }

  const storeName = settings?.storeName || 'Toko Rina Kreasi';
  const bankName = settings?.bankName || 'Bank Contoh';
  const accountNumber = settings?.accountNumber || '0123 4567 89';
  const accountHolder = settings?.accountHolder || storeName;

  const totalAmount = Number(activeOrder.totalAmount) || 0;
  const uniqueCode =
    activeOrder.uniqueCode !== undefined
      ? Number(activeOrder.uniqueCode)
      : totalAmount % 1000;
  const baseAmount =
    activeOrder.baseAmount !== undefined
      ? Number(activeOrder.baseAmount)
      : Math.max(0, totalAmount - uniqueCode);

  const totalParts = splitRupiahParts(totalAmount);
  const statusInfo =
    STATUS_BADGE[activeOrder.status] || STATUS_BADGE.menunggu_bukti;

  const canUpload =
    activeOrder.status === 'menunggu_bukti' ||
    activeOrder.status === 'ditolak' ||
    (activeOrder.status === 'perlu_keputusan' &&
      Boolean(activeOrder.clarificationSentAt));

  const handleCopy = async (fieldKey, rawValue) => {
    try {
      await navigator.clipboard.writeText(String(rawValue));
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      setError('Gagal menyalin otomatis. Silakan salin manual.');
    }
  };

  const resetSelection = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    setError('');
  };

  const applyFile = (file) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Format file harus JPG atau PNG.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('Ukuran gambar maksimal 5 MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setError('');
    setSubmitResult(null);
    setSelectedFile({
      name: file.name,
      sizeLabel: `${(file.size / 1024).toFixed(0)} KB`,
      isSimulated: false,
      simulatorScenario: null,
      simulatorLabel: '',
      readAmount: totalAmount,
      sender: activeOrder.buyerName.toUpperCase(),
      reference: `TRX${activeOrder.id.replace(/\D/g, '') || '000'}${Math.floor(
        10 + Math.random() * 89
      )}`,
      objectUrl,
    });
    setPreviewUrl(objectUrl);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    applyFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    applyFile(file);
  };

  const handleGenerateSynthetic = async (scenario) => {
    const numericId = activeOrder.id.replace(/\D/g, '') || '000';
    const randSuffix = Math.floor(10 + Math.random() * 89);
    const time = getCurrentTimeShort();
    const dateLabel = getCurrentDateShort();
    const sender = activeOrder.buyerName.toUpperCase();

    let readAmount = totalAmount;
    let reference = `TRX${numericId}${randSuffix}`;
    let fileSuffix = '01';
    let scenarioTitle = 'Asli';

    if (scenario === 'editan') {
      fileSuffix = '02';
      scenarioTitle = 'Editan';
    } else if (scenario === 'duplikat') {
      reference = activeOrder.id === 'A101' ? 'TRX48244' : 'TRX48190';
      fileSuffix = '03';
      scenarioTitle = 'Duplikat';
    } else if (scenario === 'kurang_bayar') {
      const shortfall =
        totalAmount > 20000
          ? 10000
          : Math.max(1000, Math.floor(totalAmount * 0.2));
      readAmount = Math.max(1000, totalAmount - shortfall);
      fileSuffix = '04';
      scenarioTitle = 'Kurang bayar';
    }

    // Nama berkas realistis (tidak mencantumkan label skenario ke input tool)
    const fileName = `bukti_${activeOrder.id.toLowerCase()}_${fileSuffix}.png`;
    const objectUrl = await renderSyntheticReceiptUrl({
      readAmount,
      dateLabel,
      time,
      sender,
      recipient: `${storeName} (${bankName})`,
      reference,
      orderId: activeOrder.id,
      itemName: activeOrder.itemName,
    });

    setError('');
    setSubmitResult(null);
    setSelectedFile({
      name: fileName,
      sizeLabel: `Bukti sintetis · ${scenarioTitle}`,
      isSimulated: true,
      simulatorScenario: scenario,
      simulatorLabel: scenarioTitle,
      readAmount,
      sender,
      reference,
      time,
      objectUrl,
    });
    setPreviewUrl(objectUrl);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!selectedFile) {
      setError('Pilih gambar atau buat bukti sintetis terlebih dahulu.');
      return;
    }

    const numericId = activeOrder.id.replace(/\D/g, '') || '000';
    const randSuffix = Math.floor(10 + Math.random() * 89);

    const outcome = onSubmitProof(activeOrder.id, {
      time: selectedFile.time || getCurrentTimeShort(),
      readAmount: selectedFile.readAmount ?? totalAmount,
      sender: selectedFile.sender || activeOrder.buyerName.toUpperCase(),
      reference: selectedFile.reference || `TRX${numericId}${randSuffix}`,
      fileName: selectedFile.name,
      imageUrl: selectedFile.objectUrl,
      simulatorScenario: selectedFile.simulatorScenario || null,
    });

    setSubmitResult(
      outcome || {
        autoApproved: false,
        message: `Bukti untuk pesanan ${activeOrder.id} diterima dan masuk Antrean persetujuan (simulasi).`,
      }
    );
    resetSelection();
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?bayar=${activeOrder.id}`;
    handleCopy('link', shareUrl);
  };

  const steps = [
    {
      label: 'Bukti diterima',
      state:
        activeOrder.status === 'menunggu_bukti'
          ? 'idle'
          : activeOrder.status === 'ditolak'
            ? 'danger'
            : 'done',
    },
    {
      label: 'Diperiksa agen',
      state:
        activeOrder.status === 'lunas'
          ? 'done'
          : activeOrder.status === 'perlu_keputusan'
            ? 'active'
            : activeOrder.status === 'ditolak'
              ? 'danger'
              : 'idle',
    },
    {
      label: 'Lunas',
      state: activeOrder.status === 'lunas' ? 'done' : 'idle',
    },
  ];

  return (
    <div className="bg-sage text-ink min-h-screen">
      {/* Bar navigasi demo */}
      <div className="border-rule-dashed bg-paper-muted border-b border-dashed px-4 py-2.5">
        <div className="mx-auto flex max-w-[760px] flex-wrap items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="text-ink font-semibold underline-offset-4 hover:underline"
          >
            ← Kembali ke dasbor
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              <span className="text-ink-muted hidden sm:inline">
                Pratinjau:
              </span>
              <select
                value={activeOrder.id}
                onChange={(e) => {
                  onSelectOrder(e.target.value);
                  resetSelection();
                  setSubmitResult(null);
                }}
                className="border-ink bg-paper text-ink focus:border-forest max-w-[190px] border px-2.5 py-1 text-xs font-semibold focus:outline-none"
              >
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.id} · {order.itemName}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleShareLink}
              className="border-ink bg-paper text-ink hover:bg-sage border px-2.5 py-1 text-xs font-semibold transition-colors"
            >
              {copiedField === 'link' ? 'Link tersalin' : 'Salin link'}
            </button>
          </div>
        </div>
      </div>

      {/* Kontainer halaman bayar (mobile-first) */}
      <main className="mx-auto w-full max-w-[440px] px-5 py-7">
        {/* Header merek & toko */}
        <header className="flex items-baseline justify-between gap-4">
          <span className="font-display text-ink text-[30px] leading-none font-extrabold tracking-tight">
            CekBayar
          </span>
          <span className="text-ink-muted text-right text-xs">{storeName}</span>
        </header>

        {/* Judul tagihan */}
        <section className="mt-7">
          <h1 className="font-display text-ink text-[38px] leading-none font-extrabold tracking-tight">
            Bayar pesanan {activeOrder.id}
          </h1>
          <p className="text-ink-muted mt-2.5 text-[13px] leading-relaxed">
            Transfer sesuai total di bawah, lalu unggah bukti transfernya.
          </p>
        </section>

        {/* Kartu rincian struk */}
        <section className="bg-paper border-ledge mt-6 border-b-[3px] p-5">
          <dl className="space-y-2 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink">{activeOrder.itemName}</dt>
              <dd className="text-ink tabular-nums">
                {formatRupiah(baseAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Kode unik</dt>
              <dd className="text-ink tabular-nums">
                {formatRupiah(uniqueCode)}
              </dd>
            </div>
          </dl>

          <div className="border-rule-dashed mt-4 border-t border-dashed pt-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-ink text-[13px] font-bold">Total transfer</p>
                <button
                  type="button"
                  onClick={() => handleCopy('amount', totalAmount)}
                  className="border-ink bg-paper text-ink hover:bg-paper-muted mt-2 border px-2.5 py-1 text-[11px] font-semibold transition-colors"
                >
                  {copiedField === 'amount'
                    ? 'Nominal tersalin'
                    : 'Salin nominal'}
                </button>
              </div>

              <div className="font-display text-ink text-right text-[36px] leading-none font-extrabold tracking-tight tabular-nums">
                <span>{totalParts.prefix}</span>
                <span className="bg-highlight px-1">{totalParts.unique}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Kartu rekening tujuan */}
        <section className="bg-paper border-ledge mt-4 border-b-[3px] p-5">
          <p className="text-ink-muted text-xs">Tujuan transfer</p>

          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="text-ink text-[21px] leading-none font-bold tracking-wider tabular-nums">
              {accountNumber}
            </span>
            <button
              type="button"
              onClick={() =>
                handleCopy('account', accountNumber.replace(/\s+/g, ''))
              }
              className="border-ink bg-paper font-display text-ink hover:bg-paper-muted shrink-0 border-2 px-4 py-1.5 text-base leading-none font-bold transition-colors"
            >
              {copiedField === 'account' ? 'Tersalin' : 'Salin'}
            </button>
          </div>

          <p className="text-ink-muted mt-3 text-xs">
            {bankName} · a.n. {accountHolder}
          </p>
        </section>

        {/* Pemberitahuan hasil kirim */}
        {submitResult && (
          <div
            className={`mt-4 border-[1.5px] border-dashed px-4 py-3 text-xs leading-relaxed ${
              submitResult.autoApproved
                ? 'border-status-ok bg-[#f0fdf4] text-[#166534]'
                : 'border-status-warn bg-[#fef9ec] text-[#92400e]'
            }`}
          >
            {submitResult.message}
          </div>
        )}

        {/* Form unggah bukti transfer + Pembuat bukti sintetis */}
        {canUpload && (
          <form onSubmit={handleSubmit} className="mt-4">
            {activeOrder.status === 'ditolak' && (
              <div className="border-status-danger mb-3 border-[1.5px] border-dashed bg-[#fdf4f3] px-4 py-3 text-xs leading-relaxed text-[#9f2323]">
                Bukti sebelumnya ditolak pemilik toko. Silakan unggah ulang
                bukti transfer yang valid.
              </div>
            )}

            {activeOrder.status === 'perlu_keputusan' &&
              activeOrder.clarificationSentAt && (
                <div className="border-status-warn mb-3 border-[1.5px] border-dashed bg-[#fef9ec] px-4 py-3 text-xs leading-relaxed text-[#92400e]">
                  Pemilik toko meminta konfirmasi atau bukti tambahan pada pukul{' '}
                  {activeOrder.clarificationSentAt}.
                </div>
              )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleFileChange}
              className="hidden"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed px-5 py-6 text-center transition-colors ${
                isDragging
                  ? 'border-forest bg-paper'
                  : 'border-rule-dashed bg-paper-muted/50'
              }`}
            >
              {selectedFile ? (
                <div>
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Pratinjau bukti transfer"
                      className="border-ink mx-auto mb-3 max-h-56 border object-contain"
                    />
                  )}
                  <p className="text-ink text-[13px] font-bold break-all">
                    {selectedFile.name}
                  </p>
                  <p className="text-ink-muted mt-1 text-xs">
                    {selectedFile.sizeLabel}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-4 py-1.5 text-base leading-none font-bold"
                    >
                      Ganti gambar
                    </button>
                    <button
                      type="button"
                      onClick={resetSelection}
                      className="text-ink-muted hover:text-ink px-2 py-1 text-xs underline underline-offset-4"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-ink text-[13px] font-bold">
                    Unggah tangkapan layar bukti transfer
                  </p>
                  <p className="text-ink-muted mt-1 text-xs">
                    JPG atau PNG, maksimal 5 MB
                  </p>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="border-ink bg-paper font-display text-ink hover:bg-paper-muted mt-4 border-2 px-6 py-2 text-lg leading-none font-bold transition-colors"
                  >
                    Pilih gambar
                  </button>
                </div>
              )}

              {/* Pembuat bukti sintetis untuk demo & juri */}
              <div className="border-rule-dashed mt-5 border-t border-dashed pt-4">
                <p className="text-ink-muted text-[11px] font-semibold">
                  Pembuat bukti sintetis (demo & juri)
                </p>
                <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                  {SYNTHETIC_SCENARIOS.map((item) => {
                    const isActive =
                      selectedFile?.simulatorScenario === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleGenerateSynthetic(item.id)}
                        className={`border-[1.5px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          isActive
                            ? 'border-forest bg-forest text-paper'
                            : `bg-paper hover:bg-sage ${item.tone}`
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {error && (
              <p className="text-status-danger mt-2 text-xs font-semibold">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover mt-4 w-full border-2 py-3.5 text-xl leading-none font-bold transition-colors"
            >
              Kirim bukti
            </button>
          </form>
        )}

        {/* Kartu status pembayaran */}
        <section className="bg-paper border-ledge mt-4 border-b-[3px] p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-ink text-[13px] font-bold">
              Status pembayaran
            </h2>
            <span
              className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${statusInfo.className}`}
            >
              {statusInfo.label}
            </span>
          </div>

          <ul className="mt-4 space-y-2.5 text-[13px]">
            {steps.map((step) => {
              const indicatorClass =
                step.state === 'done'
                  ? 'border-status-ok bg-status-ok'
                  : step.state === 'active'
                    ? 'border-status-warn bg-status-warn'
                    : step.state === 'danger'
                      ? 'border-status-danger bg-status-danger'
                      : 'border-status-idle bg-transparent';

              return (
                <li key={step.label} className="flex items-center gap-3">
                  <span
                    className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 ${indicatorClass}`}
                    aria-hidden="true"
                  />
                  <span
                    className={
                      step.state === 'idle'
                        ? 'text-ink-muted'
                        : 'text-ink font-semibold'
                    }
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ul>

          {activeOrder.status === 'perlu_keputusan' &&
            !activeOrder.clarificationSentAt && (
              <p className="text-ink-muted border-rule-dashed mt-4 border-t border-dashed pt-3 text-xs leading-relaxed">
                Bukti Anda sedang ditinjau pemilik toko untuk memastikan dana
                masuk di mutasi bank.
              </p>
            )}

          {activeOrder.status === 'lunas' && (
            <p className="text-status-ok border-rule-dashed mt-4 border-t border-dashed pt-3 text-xs leading-relaxed font-semibold">
              Pembayaran terverifikasi lunas. Terima kasih sudah berbelanja di{' '}
              {storeName}.
            </p>
          )}
        </section>

        <p className="text-ink-muted mt-4 text-xs leading-relaxed">
          Pembayaran diperiksa otomatis. Bila perlu, pemilik toko memeriksanya
          langsung dan Anda dikabari di halaman ini.
        </p>
      </main>
    </div>
  );
}

export default BuyerPayment;