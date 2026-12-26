import { useEffect, useState } from 'react';
import { formatRupiah } from '../data/mockData';

const STATUS_BADGE = {
  menunggu_bukti: {
    label: 'Menunggu bukti',
    className: 'border-status-idle text-status-idle',
  },
  perlu_keputusan: {
    label: 'Perlu keputusan',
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

function OrderDetailModal({
  order,
  onClose,
  onOpenBuyerPage,
  onOpenTrace,
  onOpenApproval,
}) {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!order) return null;

  const totalAmount = Number(order.totalAmount) || 0;
  const uniqueCode =
    order.uniqueCode !== undefined
      ? Number(order.uniqueCode)
      : totalAmount % 1000;
  const baseAmount =
    order.baseAmount !== undefined
      ? Number(order.baseAmount)
      : Math.max(0, totalAmount - uniqueCode);
  const totalParts = splitRupiahParts(totalAmount);
  const statusInfo = STATUS_BADGE[order.status] || STATUS_BADGE.menunggu_bukti;

  const proof = order.proof || null;
  const proofReadAmount = proof
    ? (proof.readAmount ?? proof.ocrAmount ?? proof.amount ?? totalAmount)
    : null;
  const proofSender = proof
    ? proof.sender || proof.senderName || order.buyerName.toUpperCase()
    : '-';
  const proofRef = proof
    ? proof.reference || proof.ref || proof.refCode || '-'
    : '-';
  const proofTime = proof?.time || order.proofTime || '-';
  const proofImageUrl = proof?.imageUrl || proof?.previewUrl || null;
  const proofFileName = proof?.fileName || '-';

  const handleCopyPaymentLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?bayar=${order.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1915]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="border-ink bg-paper border-b-ledge max-h-[90vh] w-full max-w-xl overflow-y-auto border-2 border-b-4 p-6">
        {/* Header modal */}
        <div className="border-rule-dashed flex items-start justify-between gap-4 border-b border-dashed pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="order-detail-title"
                className="font-display text-ink text-3xl leading-none font-extrabold"
              >
                Detail pesanan · {order.id}
              </h2>
              <span
                className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${statusInfo.className}`}
              >
                {statusInfo.label}
              </span>
            </div>
            <p className="text-ink-muted mt-1.5 text-xs">
              {order.buyerName} · {order.itemName}
              {order.createdAt ? ` · Dibuat ${order.createdAt}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted hover:text-ink focus-visible:outline-forest text-xl leading-none font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label="Tutup detail pesanan"
          >
            ×
          </button>
        </div>

        {/* Rincian struk tagihan */}
        <section className="border-rule-dashed bg-paper-muted mt-5 border border-dashed p-4 text-[13px]">
          <div className="flex items-center justify-between gap-3 py-1">
            <span className="text-ink-muted">Harga barang</span>
            <span className="text-ink tabular-nums">
              {formatRupiah(baseAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 py-1">
            <span className="text-ink-muted">Kode unik</span>
            <span className="text-ink tabular-nums">
              {formatRupiah(uniqueCode)}
            </span>
          </div>
          <div className="border-rule-dashed mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-3">
            <div>
              <p className="text-ink font-bold">Total transfer</p>
              <button
                type="button"
                onClick={handleCopyPaymentLink}
                className="border-ink bg-paper text-ink hover:bg-sage focus-visible:outline-forest mt-1.5 border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {copiedLink ? 'Link bayar tersalin' : 'Salin link bayar'}
              </button>
            </div>
            <span className="font-display text-ink text-[32px] leading-none font-extrabold tabular-nums">
              <span>{totalParts.prefix}</span>
              <span className="bg-highlight px-1">{totalParts.unique}</span>
            </span>
          </div>
        </section>

        {/* Info bukti transfer terbaru */}
        <section className="mt-5">
          <h3 className="text-ink-muted mb-2.5 text-xs font-semibold">
            Bukti transfer terbaru
          </h3>

          {proof ? (
            <div className="border-rule border p-4 text-[13px]">
              <dl className="divide-rule divide-y">
                <div className="flex items-center justify-between gap-3 py-2 first:pt-0">
                  <dt className="text-ink-muted">Waktu bukti</dt>
                  <dd className="text-ink tabular-nums">{proofTime}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-ink-muted">Nominal terbaca</dt>
                  <dd className="text-ink font-bold tabular-nums">
                    {typeof proofReadAmount === 'number'
                      ? formatRupiah(proofReadAmount)
                      : String(proofReadAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-ink-muted">Pengirim</dt>
                  <dd className="text-ink font-bold">{proofSender}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-ink-muted">Referensi</dt>
                  <dd className="text-ink tabular-nums">{proofRef}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2 last:pb-0">
                  <dt className="text-ink-muted">Berkas</dt>
                  <dd className="text-ink text-right text-xs break-all">
                    {proofFileName}
                  </dd>
                </div>
              </dl>

              {proofImageUrl && (
                <div className="border-rule-dashed mt-4 border-t border-dashed pt-4">
                  <img
                    src={proofImageUrl}
                    alt={`Pratinjau bukti ${order.id}`}
                    className="border-ink max-h-44 border object-contain"
                  />
                  <a
                    href={proofImageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-forest mt-2 inline-block text-xs font-semibold underline underline-offset-4"
                  >
                    Buka gambar bukti asli
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="border-rule-dashed bg-paper-muted text-ink-muted border border-dashed px-4 py-4 text-xs leading-relaxed">
              Belum ada bukti transfer yang diunggah pembeli untuk pesanan ini.
            </div>
          )}
        </section>

        {/* Catatan antrean / klarifikasi jika ada */}
        {(order.queueSummary || order.clarificationSentAt) && (
          <section className="border-status-warn mt-4 border-[1.5px] border-dashed bg-[#fef9ec] px-4 py-3 text-xs leading-relaxed text-[#92400e]">
            {order.queueSummary && <p>{order.queueSummary}</p>}
            {order.clarificationSentAt && (
              <p className="mt-1 font-semibold">
                Klarifikasi dicatat pada pukul {order.clarificationSentAt}.
              </p>
            )}
          </section>
        )}

        {/* Footer aksi */}
        <div className="border-rule-dashed mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-5">
          <button
            type="button"
            onClick={() => onOpenBuyerPage(order.id)}
            className="text-ink-muted hover:text-ink focus-visible:outline-forest text-xs font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Buka halaman bayar →
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenTrace(order.id)}
              className="border-ink bg-paper font-display text-ink hover:bg-paper-muted focus-visible:outline-forest border-2 px-4 py-2 text-base leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Jejak agen
            </button>

            {order.status === 'perlu_keputusan' ? (
              <button
                type="button"
                onClick={() => onOpenApproval(order.id)}
                className="border-forest bg-forest font-display text-paper hover:bg-forest-hover focus-visible:outline-forest border-2 px-4 py-2 text-base leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Tinjau di antrean
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="border-forest bg-forest font-display text-paper hover:bg-forest-hover focus-visible:outline-forest border-2 px-4 py-2 text-base leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Tutup
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetailModal;