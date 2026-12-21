import { useState } from 'react';
import { formatRupiah } from '../data/mockData';

function getReplyPreview(order, action) {
  if (action === 'setujui') {
    return `Halo ${order.buyerName}, pembayaran untuk pesanan ${order.id} sebesar ${formatRupiah(order.totalAmount)} telah diverifikasi oleh pemilik toko. Pesanan Anda segera kami proses. Terima kasih.`;
  }

  return (
    order.review?.rejectReply ||
    `Halo ${order.buyerName}, kami belum dapat memverifikasi pembayaran untuk pesanan ${order.id}. Mohon kirimkan notifikasi resmi dari bank Anda. Terima kasih.`
  );
}

function ApprovalQueue({
  orders,
  selectedOrderId,
  onSelectOrder,
  onDecideOrder,
  onOpenTrace,
}) {
  // null = modal tertutup, 'tolak' / 'setujui' = modal konfirmasi terbuka
  const [pendingAction, setPendingAction] = useState(null);

  // Ambil hanya pesanan yang statusnya masih perlu keputusan pemilik
  const queueOrders = orders.filter(
    (order) => order.status === 'perlu_keputusan'
  );

  // Tampilan saat semua antrean sudah selesai ditinjau
  if (queueOrders.length === 0) {
    return (
      <>
        <header className="page-header">
          <h1>Antrean persetujuan</h1>
          <p>Tidak ada pesanan yang menunggu keputusan Anda saat ini.</p>
        </header>

        <section className="placeholder-panel empty-state">
          <h2>Semua antrean sudah beres</h2>
          <p>
            Agen akan menaruh kasus baru di sini jika ditemukan ketidakcocokan
            mutasi, referensi ganda, atau nominal di atas batas persetujuan
            otomatis.
          </p>
        </section>
      </>
    );
  }

  // Pastikan selalu ada 1 pesanan aktif meski pesanan sebelumnya baru diputus
  const activeOrder =
    queueOrders.find((order) => order.id === selectedOrderId) || queueOrders[0];

  const handleConfirm = () => {
    if (!pendingAction) return;
    onDecideOrder(activeOrder.id, pendingAction);
    setPendingAction(null);
  };

  return (
    <>
      <header className="page-header">
        <h1>Antrean persetujuan</h1>
        <p>
          {queueOrders.length} pesanan menunggu keputusan Anda. Agen tidak
          menandai lunas sendiri untuk kasus ini.
        </p>
      </header>

      <div className="queue-layout">
        {/* Panel kiri: daftar antrean */}
        <aside className="queue-list">
          {queueOrders.map((order) => {
            const isSelected = order.id === activeOrder.id;

            return (
              <button
                key={order.id}
                type="button"
                className={`queue-item ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  onSelectOrder(order.id);
                  setPendingAction(null);
                }}
              >
                <div className="queue-item-top">
                  <span className="queue-item-id">{order.id}</span>
                  <span className="queue-item-amount">
                    {formatRupiah(order.totalAmount)}
                  </span>
                </div>
                <div className="queue-item-sub">
                  {order.itemName} · {order.buyerName}
                </div>
                <div className="queue-item-reason">{order.queueNote}</div>
              </button>
            );
          })}
        </aside>

        {/* Panel kanan: detail bukti & hasil pemeriksaan agen */}
        <section className="queue-detail">
          <div className="detail-header">
            <div>
              <h2>
                {activeOrder.id} · {activeOrder.itemName}
              </h2>
              <p className="detail-sub">
                Pembeli: <strong>{activeOrder.buyerName}</strong> · Tagihan:{' '}
                <strong>{formatRupiah(activeOrder.totalAmount)}</strong>
              </p>
            </div>

            <button
              type="button"
              className="btn-outline"
              onClick={() => onOpenTrace(activeOrder.id)}
            >
              Lihat jejak agen
            </button>
          </div>

          {/* Kartu bukti transfer sintetis */}
          <div className="detail-section">
            <h3>Bukti transfer dari pembeli (sintetis)</h3>
            {activeOrder.proof ? (
              <div className="receipt-card">
                <div className="receipt-top">
                  <span className="receipt-bank">
                    {activeOrder.proof.bankName}
                  </span>
                  <span className="receipt-file">
                    {activeOrder.proof.fileName}
                  </span>
                </div>
                <div className="receipt-amount">
                  {formatRupiah(activeOrder.proof.amount)}
                </div>
                <div className="receipt-meta">
                  <span>Jam: {activeOrder.proof.time}</span>
                  <span>Pengirim: {activeOrder.proof.sender}</span>
                  <span>Ref: {activeOrder.proof.ref}</span>
                </div>
                {activeOrder.proof.duplicateOfOrderId && (
                  <div className="duplicate-alert">
                    <span>
                      Referensi <strong>{activeOrder.proof.ref}</strong> sudah
                      dipakai pada pesanan{' '}
                      <strong>{activeOrder.proof.duplicateOfOrderId}</strong>.
                    </span>
                    <button
                      type="button"
                      className="link-inline"
                      onClick={() =>
                        onOpenTrace(activeOrder.proof.duplicateOfOrderId)
                      }
                    >
                      Lihat {activeOrder.proof.duplicateOfOrderId}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="muted-text">Belum ada lampiran bukti transfer.</p>
            )}
          </div>

          {/* Hasil checklist agen */}
          <div className="detail-section">
            <h3>Hasil pemeriksaan agen</h3>
            <ul className="check-list">
              {(activeOrder.review?.checks || []).map((check) => (
                <li key={check.label} className="check-row">
                  <span>{check.label}</span>
                  <span
                    className={`check-pill ${check.passed ? 'pass' : 'fail'}`}
                  >
                    {check.passed ? 'Lolos' : 'Gagal'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Rekomendasi + disclaimer */}
          <div className="recommendation-box">
            <div className="recommendation-title">
              Rekomendasi agen:{' '}
              <span>{activeOrder.review?.recommendation || 'Tinjau'}</span>
            </div>
            <p className="recommendation-summary">
              {activeOrder.review?.summary}
            </p>
            <p className="recommendation-note">
              Analisis gambar hanya bukti pendukung. Penentu utama adalah
              pencocokan mutasi bank.
            </p>
          </div>

          {/* Tombol keputusan manusia */}
          <div className="decision-actions">
            <button
              type="button"
              className="btn-danger"
              onClick={() => setPendingAction('tolak')}
            >
              Tolak
            </button>
            <button
              type="button"
              className="btn-success"
              onClick={() => setPendingAction('setujui')}
            >
              Setujui
            </button>
          </div>
        </section>
      </div>

      {/* Modal konfirmasi Human-in-the-loop */}
      {pendingAction && (
        <div
          className="modal-backdrop"
          onClick={() => setPendingAction(null)}
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <h3>
              {pendingAction === 'tolak'
                ? `Tolak pesanan ${activeOrder.id}?`
                : `Setujui pesanan ${activeOrder.id}?`}
            </h3>
            <p className="modal-desc">
              {pendingAction === 'tolak'
                ? 'Status pesanan akan berubah menjadi Ditolak dan agen akan mengirimkan balasan sopan berikut ke pembeli (simulasi):'
                : 'Status pesanan akan ditandai Lunas atas persetujuan Anda dan agen akan mengirimkan konfirmasi berikut ke pembeli (simulasi):'}
            </p>

            <div className="reply-preview">
              {getReplyPreview(activeOrder, pendingAction)}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-outline"
                onClick={() => setPendingAction(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className={
                  pendingAction === 'tolak' ? 'btn-danger' : 'btn-success'
                }
                onClick={handleConfirm}
              >
                {pendingAction === 'tolak'
                  ? 'Konfirmasi Tolak'
                  : 'Konfirmasi Setujui'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ApprovalQueue;