import { useState } from 'react';
import { formatRupiah } from '../data/mockData';

const CHECK_TONE = {
  ok: 'border-status-ok text-status-ok',
  warn: 'border-status-warn text-status-warn',
  danger: 'border-status-danger text-status-danger',
  neutral: 'border-status-idle text-status-idle',
};

const HISTORY_BADGE = {
  Disetujui: 'border-status-ok text-status-ok',
  Ditolak: 'border-status-danger text-status-danger',
  'Tanya pembeli': 'border-status-warn text-status-warn',
};

const RECOMMENDATION_STYLES = {
  tolak: {
    box: 'border-status-danger bg-[#fdf4f3]',
    badge: 'border-status-danger bg-paper text-status-danger',
    text: 'text-[#9f2323]',
  },
  tanya: {
    box: 'border-status-warn bg-[#fef9ec]',
    badge: 'border-status-warn bg-paper text-status-warn',
    text: 'text-[#92400e]',
  },
  setujui: {
    box: 'border-status-ok bg-[#f0fdf4]',
    badge: 'border-status-ok bg-paper text-status-ok',
    text: 'text-[#166534]',
  },
};

const FALLBACK_REVIEWS = {
  A103: {
    queueSummary: 'Mutasi masuk tidak ditemukan',
    receiptTime: '10:32',
    readAmount: 320154,
    sender: 'ANDI P.',
    reference: 'TRX48213',
    checks: [
      { label: 'Pesanan ditemukan', status: 'Lolos', tone: 'ok' },
      { label: 'Nominal sama dengan tagihan', status: 'Lolos', tone: 'ok' },
      { label: 'Referensi belum dipakai', status: 'Lolos', tone: 'ok' },
      {
        label: 'Mutasi masuk (cek ulang +15 mnt)',
        status: 'Tidak ada',
        tone: 'danger',
      },
    ],
    buyerHistory: {
      previousTx: 3,
      rejectedCount: 0,
      duplicateRef: 'Tidak ada',
      duplicateTone: 'neutral',
    },
    recommendation: 'tolak',
    recommendationLabel: 'Disarankan: Tolak',
    recommendationText:
      'Tidak ada dana masuk senilai Rp320.154 bahkan setelah cek ulang. Analisis gambar hanya bukti pendukung; penentunya mutasi bank.',
  },
  A102: {
    queueSummary: 'Referensi sudah dipakai pesanan A101',
    receiptTime: '10:14',
    readAmount: 150217,
    sender: 'RINA S.',
    reference: 'Sama dgn A101',
    duplicateOrderId: 'A101',
    checks: [
      { label: 'Pesanan ditemukan', status: 'Lolos', tone: 'ok' },
      { label: 'Nominal sama dengan tagihan', status: 'Lolos', tone: 'ok' },
      { label: 'Referensi belum dipakai', status: 'Ganda', tone: 'danger' },
      { label: 'Mutasi masuk', status: 'Perlu cek', tone: 'warn' },
    ],
    buyerHistory: {
      previousTx: 2,
      rejectedCount: 0,
      duplicateRef: '1 (A101)',
      duplicateTone: 'danger',
    },
    recommendation: 'tanya',
    recommendationLabel: 'Disarankan: Tanya pembeli',
    recommendationText:
      'Nomor referensi pada bukti ini sudah tercatat untuk pesanan A101. Minta konfirmasi atau bukti transfer baru sebelum menyetujui.',
  },
};

function formatMoneyValue(value) {
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return formatRupiah(value);
  }
  return value ? String(value) : '-';
}

function getReviewData(order) {
  const proof = order.proof || {};
  const meta = order.reviewMeta || null;
  const fallback = FALLBACK_REVIEWS[order.id];

  const readAmount =
    proof.readAmount ??
    proof.ocrAmount ??
    proof.amount ??
    fallback?.readAmount ??
    order.totalAmount;

  const receiptTime = proof.time || fallback?.receiptTime || '-';
  const sender =
    proof.sender ||
    proof.senderName ||
    fallback?.sender ||
    order.buyerName.toUpperCase();
  const reference =
    proof.reference ||
    proof.ref ||
    proof.refCode ||
    fallback?.reference ||
    '-';

  const amountMatched = Number(readAmount) === Number(order.totalAmount);

  const checks = meta?.checks ||
    fallback?.checks || [
      { label: 'Pesanan ditemukan', status: 'Lolos', tone: 'ok' },
      {
        label: 'Nominal sama dengan tagihan',
        status: amountMatched ? 'Lolos' : 'Selisih',
        tone: amountMatched ? 'ok' : 'warn',
      },
      { label: 'Referensi belum dipakai', status: 'Lolos', tone: 'ok' },
      { label: 'Mutasi masuk', status: 'Perlu cek', tone: 'warn' },
    ];

  const buyerHistory = meta?.buyerHistory ||
    fallback?.buyerHistory || {
      previousTx: 0,
      rejectedCount: 0,
      duplicateRef: 'Tidak ada',
      duplicateTone: 'neutral',
    };

  return {
    queueSummary:
      order.queueSummary ||
      order.reason ||
      meta?.queueSummary ||
      fallback?.queueSummary ||
      'Perlu verifikasi manual pemilik toko',
    receiptTime,
    readAmount,
    sender,
    reference,
    imageUrl: proof.imageUrl || proof.previewUrl || null,
    duplicateOrderId: meta
      ? meta.duplicateOrderId || null
      : fallback?.duplicateOrderId || null,
    checks,
    buyerHistory,
    recommendation:
      meta?.recommendation || fallback?.recommendation || 'tanya',
    recommendationLabel:
      meta?.recommendationLabel ||
      fallback?.recommendationLabel ||
      'Disarankan: Tinjau ulang',
    recommendationText:
      meta?.recommendationText ||
      fallback?.recommendationText ||
      'Bukti telah masuk dan membutuhkan pengecekan akhir terhadap mutasi bank.',
  };
}

function ApprovalQueue({
  orders,
  selectedOrderId,
  onSelectOrder,
  onDecision,
  onAskBuyer,
  decisionHistory,
  onOpenTrace,
}) {
  const [showHistory, setShowHistory] = useState(false);
  const [pendingDecision, setPendingDecision] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [askModal, setAskModal] = useState(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const queueOrders = orders.filter(
    (order) => order.status === 'perlu_keputusan'
  );
  const activeOrder =
    queueOrders.find((order) => order.id === selectedOrderId) ||
    queueOrders[0] ||
    null;

  const isConfirmingCurrent =
    activeOrder && pendingDecision?.orderId === activeOrder.id;

  const handleOpenAskModal = (order) => {
    setCopiedMessage(false);
    setAskModal({
      orderId: order.id,
      buyerName: order.buyerName,
      message: `Halo Kak ${order.buyerName}, untuk verifikasi pesanan ${order.id} (${order.itemName}) sebesar ${formatRupiah(order.totalAmount)}, mohon kirimkan tangkapan layar bukti transfer lengkap atau cek mutasi rekening pengirim. Terima kasih.`,
    });
  };

  const handleCopyAskMessage = async () => {
    if (!askModal?.message) return;
    try {
      await navigator.clipboard.writeText(askModal.message);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 1800);
    } catch {
      setCopiedMessage(false);
    }
  };

  const handleSubmitDecision = () => {
    if (!activeOrder || !pendingDecision) return;
    const defaultNote =
      pendingDecision.action === 'setujui'
        ? 'Disetujui manual oleh pemilik toko'
        : 'Ditolak manual karena bukti tidak terverifikasi';
    onDecision(
      activeOrder.id,
      pendingDecision.action,
      rejectReason.trim() || defaultNote
    );
    setPendingDecision(null);
    setRejectReason('');
  };

  const handleSubmitAsk = () => {
    if (!askModal) return;
    onAskBuyer(askModal.orderId, askModal.message.trim());
    setAskModal(null);
    setCopiedMessage(false);
  };

  const review = activeOrder ? getReviewData(activeOrder) : null;
  const recStyle = review
    ? RECOMMENDATION_STYLES[review.recommendation] ||
      RECOMMENDATION_STYLES.tanya
    : null;

  return (
    <div>
      {/* Header halaman */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-ink text-[40px] leading-none font-extrabold tracking-tight">
          Antrean persetujuan
        </h1>

        <button
          type="button"
          onClick={() => {
            setShowHistory((prev) => !prev);
            setPendingDecision(null);
            setRejectReason('');
          }}
          className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors"
        >
          {showHistory ? 'Kembali ke antrean' : 'Riwayat keputusan'}
        </button>
      </header>

      {showHistory ? (
        /* Tampilan riwayat keputusan */
        <section className="bg-paper border-ledge mt-7 overflow-x-auto border-b-[3px]">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
                <th className="px-5 py-3 font-normal whitespace-nowrap">
                  Waktu
                </th>
                <th className="px-4 py-3 font-normal whitespace-nowrap">ID</th>
                <th className="px-4 py-3 font-normal whitespace-nowrap">
                  Pembeli
                </th>
                <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                  Tagihan
                </th>
                <th className="px-4 py-3 font-normal whitespace-nowrap">
                  Keputusan
                </th>
                <th className="px-5 py-3 font-normal whitespace-nowrap">
                  Catatan
                </th>
              </tr>
            </thead>
            <tbody>
              {decisionHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-ink-muted px-5 py-8 text-center text-xs"
                  >
                    Belum ada riwayat keputusan.
                  </td>
                </tr>
              ) : (
                decisionHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="border-rule border-b last:border-b-0"
                  >
                    <td className="text-ink-muted px-5 py-3.5 whitespace-nowrap tabular-nums">
                      {item.time}
                    </td>
                    <td className="text-ink px-4 py-3.5 font-semibold whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenTrace(item.orderId)}
                        className="underline-offset-4 hover:underline"
                      >
                        {item.orderId}
                      </button>
                    </td>
                    <td className="text-ink px-4 py-3.5 whitespace-nowrap">
                      {item.buyerName}
                    </td>
                    <td className="text-ink px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                      {formatRupiah(item.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${
                          HISTORY_BADGE[item.action] ||
                          'border-status-idle text-status-idle'
                        }`}
                      >
                        {item.action}
                      </span>
                    </td>
                    <td className="text-ink-muted px-5 py-3.5 text-xs">
                      {item.note}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      ) : queueOrders.length === 0 ? (
        /* Antrean kosong */
        <section className="bg-paper border-ledge mt-7 border-b-[3px] p-8">
          <h2 className="font-display text-ink text-2xl font-bold">
            Semua bukti sudah ditinjau
          </h2>
          <p className="text-ink-muted mt-2 text-[13px] leading-relaxed">
            Tidak ada pesanan yang menunggu keputusan pemilik toko saat ini.
          </p>
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="border-ink bg-paper font-display text-ink hover:bg-paper-muted mt-5 border-2 px-4 py-2 text-base leading-none font-bold transition-colors"
          >
            Lihat riwayat keputusan
          </button>
        </section>
      ) : (
        /* Layout dua kolom utama */
        <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
          {/* Kolom kiri: daftar antrean */}
          <aside className="bg-paper border-ledge border-b-[3px]">
            <div className="border-rule flex items-center justify-between border-b px-5 py-3.5 text-[13px]">
              <span className="text-ink font-semibold">Menunggu keputusan</span>
              <span className="text-ink-muted tabular-nums">
                {queueOrders.length}
              </span>
            </div>

            <div className="flex flex-col">
              {queueOrders.map((order) => {
                const isSelected = activeOrder?.id === order.id;
                const itemReview = getReviewData(order);

                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => {
                      onSelectOrder(order.id);
                      setPendingDecision(null);
                      setRejectReason('');
                    }}
                    className={`border-rule w-full border-b px-5 py-4 text-left transition-colors last:border-b-0 ${
                      isSelected
                        ? 'ring-forest bg-paper relative z-10 ring-2 ring-inset'
                        : 'hover:bg-paper-muted/70'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="text-ink font-bold">
                        {order.id} · {order.itemName}
                      </span>
                      <span className="text-ink shrink-0 tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </span>
                    </div>
                    <p className="text-ink-muted mt-1 text-xs leading-snug">
                      {itemReview.queueSummary}
                    </p>
                    {order.clarificationSentAt && (
                      <p className="text-status-warn mt-1.5 text-[11px] font-semibold">
                        Klarifikasi dicatat · {order.clarificationSentAt}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Kolom kanan: panel detail tinjauan */}
          {activeOrder && review && recStyle && (
            <section className="bg-paper border-ledge border-b-[3px] p-6 md:p-7">
              {/* Judul pesanan */}
              <div className="border-rule flex flex-wrap items-start justify-between gap-3 border-b pb-5">
                <div>
                  <h2 className="font-display text-ink text-[32px] leading-none font-extrabold tracking-tight">
                    {activeOrder.id} · {activeOrder.itemName}
                  </h2>
                  <p className="text-ink-muted mt-1.5 text-xs tabular-nums">
                    {activeOrder.buyerName} · bukti masuk {review.receiptTime}
                  </p>
                </div>

                <span className="border-status-warn text-status-warn inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold">
                  Perlu keputusan
                </span>
              </div>

              {/* Perbandingan bukti vs pemeriksaan agen */}
              <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
                {/* Kiri: bukti pembeli */}
                <div>
                  <p className="text-ink-muted mb-3 text-xs">
                    Bukti dari pembeli (sintetis)
                  </p>

                  <div className="border-ink bg-paper border-[1.5px] border-dashed p-4">
                    <div className="font-display text-ink text-[38px] leading-none font-extrabold tracking-tight tabular-nums">
                      {formatMoneyValue(review.readAmount)}
                    </div>
                    <p className="text-ink-muted mt-2 text-[11px] tabular-nums">
                      {review.receiptTime} · {review.sender} · ref{' '}
                      {review.reference}
                    </p>
                  </div>

                  {review.imageUrl && (
                    <div className="mt-3">
                      <img
                        src={review.imageUrl}
                        alt={`Bukti transfer ${activeOrder.id}`}
                        className="border-ink max-h-40 border object-contain"
                      />
                      <a
                        href={review.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-forest mt-1.5 inline-block text-xs font-semibold underline underline-offset-4"
                      >
                        Buka gambar bukti asli
                      </a>
                    </div>
                  )}

                  <dl className="divide-rule mt-4 divide-y text-[13px]">
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-ink-muted">Nominal terbaca</dt>
                      <dd className="text-ink tabular-nums">
                        {formatMoneyValue(review.readAmount)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-ink-muted">
                        Tagihan {activeOrder.id}
                      </dt>
                      <dd className="text-ink tabular-nums">
                        {formatRupiah(activeOrder.totalAmount)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-ink-muted">Pengirim</dt>
                      <dd className="text-ink font-bold">{review.sender}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-ink-muted">Referensi</dt>
                      <dd className="text-ink tabular-nums">
                        {review.reference}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Kanan: pemeriksaan agen & riwayat pembeli */}
                <div>
                  <p className="text-ink-muted mb-3 text-xs">Pemeriksaan agen</p>

                  <ul className="divide-rule divide-y text-[13px]">
                    {review.checks.map((check) => (
                      <li
                        key={check.label}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
                      >
                        <span className="text-ink leading-snug">
                          {check.label}
                        </span>
                        <span
                          className={`inline-block shrink-0 border-[1.5px] px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                            CHECK_TONE[check.tone] || CHECK_TONE.neutral
                          }`}
                        >
                          {check.status}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <p className="text-ink-muted mt-6 mb-3 text-xs">
                    Riwayat pembeli
                  </p>

                  <dl className="divide-rule divide-y text-[13px]">
                    <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                      <dt className="text-ink-muted">Transaksi sebelumnya</dt>
                      <dd className="text-ink tabular-nums">
                        {review.buyerHistory.previousTx}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-ink-muted">Pernah ditolak</dt>
                      <dd className="text-ink tabular-nums">
                        {review.buyerHistory.rejectedCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-ink-muted">Referensi ganda</dt>
                      <dd
                        className={`font-semibold ${
                          review.buyerHistory.duplicateTone === 'danger'
                            ? 'text-status-danger'
                            : 'text-ink'
                        }`}
                      >
                        {review.duplicateOrderId ? (
                          <button
                            type="button"
                            onClick={() => onOpenTrace(review.duplicateOrderId)}
                            className="underline underline-offset-4 hover:opacity-80"
                          >
                            {review.buyerHistory.duplicateRef}
                          </button>
                        ) : (
                          review.buyerHistory.duplicateRef
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Kotak rekomendasi agen */}
              <div
                className={`mt-6 flex flex-col gap-3 border-[1.5px] border-dashed px-5 py-4 sm:flex-row sm:items-start sm:gap-4 ${recStyle.box}`}
              >
                <span
                  className={`inline-block shrink-0 self-start border-[1.5px] px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${recStyle.badge}`}
                >
                  {review.recommendationLabel}
                </span>
                <p className={`text-[13px] leading-relaxed ${recStyle.text}`}>
                  {review.recommendationText}
                </p>
              </div>

              {/* Konfirmasi inline sebelum eksekusi keputusan */}
              {isConfirmingCurrent && (
                <div className="border-ink bg-paper-muted mt-5 border-2 p-4">
                  <p className="text-ink text-xs font-semibold">
                    {pendingDecision.action === 'setujui'
                      ? `Konfirmasi setujui ${activeOrder.id} sebagai Lunas?`
                      : `Konfirmasi tolak bukti ${activeOrder.id}?`}
                  </p>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder={
                      pendingDecision.action === 'setujui'
                        ? 'Catatan opsional (mis. dana cocok di m-banking)'
                        : 'Alasan opsional (mis. mutasi tidak ditemukan)'
                    }
                    className="border-ink bg-paper text-ink focus:border-forest mt-3 w-full border px-3 py-2 text-xs focus:outline-none"
                  />
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingDecision(null);
                        setRejectReason('');
                      }}
                      className="border-ink bg-paper font-display text-ink hover:bg-sage border-2 px-4 py-1.5 text-base leading-none font-bold transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitDecision}
                      className={`font-display border-2 px-4 py-1.5 text-base leading-none font-bold transition-colors ${
                        pendingDecision.action === 'setujui'
                          ? 'border-status-info bg-status-info text-paper hover:bg-[#1e40af]'
                          : 'border-status-danger bg-status-danger text-paper hover:bg-[#b02424]'
                      }`}
                    >
                      {pendingDecision.action === 'setujui'
                        ? 'Ya, setujui'
                        : 'Ya, tolak'}
                    </button>
                  </div>
                </div>
              )}

              {/* Footer aksi */}
              <div className="border-rule-dashed mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-dashed pt-5">
                <button
                  type="button"
                  onClick={() => onOpenTrace(activeOrder.id)}
                  className="text-ink-muted hover:text-ink text-xs underline-offset-4 hover:underline"
                >
                  Lihat jejak agen →
                </button>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenAskModal(activeOrder)}
                    className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors"
                  >
                    Tanya pembeli
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRejectReason('');
                      setPendingDecision({
                        orderId: activeOrder.id,
                        action: 'setujui',
                      });
                    }}
                    className={`font-display border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors ${
                      review.recommendation === 'setujui'
                        ? 'border-status-info bg-status-info text-paper hover:bg-[#1e40af]'
                        : 'border-status-info bg-paper text-status-info hover:bg-status-info/5'
                    }`}
                  >
                    Setujui
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRejectReason('');
                      setPendingDecision({
                        orderId: activeOrder.id,
                        action: 'tolak',
                      });
                    }}
                    className={`font-display border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors ${
                      review.recommendation === 'tolak'
                        ? 'border-status-danger bg-status-danger text-paper hover:bg-[#b02424]'
                        : 'border-status-danger bg-paper text-status-danger hover:bg-status-danger/5'
                    }`}
                  >
                    Tolak
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal Tanya pembeli */}
      {askModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1915]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-buyer-title"
        >
          <div className="border-ink bg-paper border-b-ledge w-full max-w-lg border-2 border-b-4 p-6">
            <div className="border-rule-dashed flex items-start justify-between gap-4 border-b border-dashed pb-3">
              <div>
                <h2
                  id="ask-buyer-title"
                  className="font-display text-ink text-2xl leading-none font-extrabold"
                >
                  Tanya pembeli · {askModal.orderId}
                </h2>
                <p className="text-ink-muted mt-1 text-xs">
                  Draf pesan untuk {askModal.buyerName} (simulasi pengiriman)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAskModal(null)}
                className="text-ink-muted hover:text-ink text-xl leading-none font-bold"
                aria-label="Tutup modal"
              >
                ×
              </button>
            </div>

            <textarea
              rows={5}
              value={askModal.message}
              onChange={(e) =>
                setAskModal((prev) =>
                  prev ? { ...prev, message: e.target.value } : null
                )
              }
              className="border-ink bg-paper-muted text-ink focus:border-forest mt-4 w-full border p-3 text-[13px] leading-relaxed focus:outline-none"
            />

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCopyAskMessage}
                className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-4 py-2 text-base leading-none font-bold transition-colors"
              >
                {copiedMessage ? 'Tersalin' : 'Salin pesan'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAskModal(null)}
                  className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-4 py-2 text-base leading-none font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSubmitAsk}
                  className="border-forest bg-forest font-display text-paper hover:bg-forest-hover border-2 px-4 py-2 text-base leading-none font-bold transition-colors"
                >
                  Catat & kirim
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ApprovalQueue;