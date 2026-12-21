import { useState } from 'react';
import { formatRupiah } from '../data/mockData';
import './AgentTrace.css';

const STEP_STATUS_META = {
  ok: { label: 'Lolos', badgeClass: 'step-ok' },
  fail: { label: 'Tidak cocok', badgeClass: 'step-fail' },
  info: { label: 'Tereksekusi', badgeClass: 'step-info' },
  warn: { label: 'Eskalasi', badgeClass: 'step-warn' },
};

const ORDER_STATUS_TEXT = {
  menunggu_bukti: 'Menunggu bukti',
  lunas: 'Lunas',
  perlu_keputusan: 'Perlu keputusan',
  ditolak: 'Ditolak',
};

function getDecisionCardContent(order, trace) {
  if (order.status === 'perlu_keputusan') {
    return {
      statusLabel: 'Menunggu pemilik',
      badgeClass: 'badge-warning',
      highlight: `Rekomendasi: ${trace.recommendation}`,
      description: trace.summary,
      extraNote: trace.followUpNote,
      showQueueButton: true,
    };
  }

  if (order.status === 'ditolak') {
    return {
      statusLabel: 'Ditolak pemilik',
      badgeClass: 'badge-danger',
      highlight: 'Keputusan akhir: Ditolak',
      description:
        'Pemilik toko menolak verifikasi pembayaran ini. Agen sudah mengirimkan balasan sopan (simulasi) kepada pembeli.',
      extraNote: trace.summary,
      showQueueButton: false,
    };
  }

  if (trace.decisionType === 'auto') {
    return {
      statusLabel: 'Lunas otomatis',
      badgeClass: 'badge-success',
      highlight: `Keputusan: ${trace.recommendation}`,
      description: trace.summary,
      extraNote: trace.followUpNote,
      showQueueButton: false,
    };
  }

  return {
    statusLabel: 'Disetujui pemilik',
    badgeClass: 'badge-success',
    highlight: 'Keputusan akhir: Disetujui',
    description:
      'Kasus ini sempat masuk antrean persetujuan, lalu ditandai Lunas oleh pemilik toko.',
    extraNote: trace.followUpNote,
    showQueueButton: false,
  };
}

function AgentTrace({
  orders,
  traces,
  selectedOrderId,
  onSelectOrder,
  onOpenQueue,
}) {
  const [openStepKeys, setOpenStepKeys] = useState({});

  const activeOrder =
    orders.find((order) => order.id === selectedOrderId) || orders[0];
  const trace = traces[activeOrder.id];

  const toggleStepJson = (stepKey) => {
    setOpenStepKeys((prev) => ({
      ...prev,
      [stepKey]: !prev[stepKey],
    }));
  };

  const decisionContent = trace
    ? getDecisionCardContent(activeOrder, trace)
    : null;

  return (
    <>
      <header className="trace-page-header">
        <div>
          <h1>Jejak langkah agen</h1>
          <p>
            {trace
              ? `Pesanan ${activeOrder.id}. Bukti diterima ${trace.receivedAt}. Setiap alat yang dipanggil agen tercatat di sini.`
              : `Pesanan ${activeOrder.id}. Belum ada bukti transfer yang masuk untuk diperiksa agen.`}
          </p>
        </div>

        <label className="trace-selector">
          <span>Pilih pesanan</span>
          <select
            value={activeOrder.id}
            onChange={(event) => onSelectOrder(event.target.value)}
          >
            {orders.map((order) => (
              <option key={order.id} value={order.id}>
                {order.id} — {order.itemName} ({formatRupiah(order.totalAmount)}) ·{' '}
                {ORDER_STATUS_TEXT[order.status]}
              </option>
            ))}
          </select>
        </label>
      </header>

      {!trace ? (
        <section className="placeholder-panel trace-empty">
          <h2>Belum ada jejak pemanggilan alat</h2>
          <p>
            Pesanan <strong>{activeOrder.id}</strong> ({activeOrder.itemName},{' '}
            {formatRupiah(activeOrder.totalAmount)}) masih berstatus{' '}
            <strong>Menunggu bukti</strong>. Begitu pembeli mengunggah tangkapan
            layar transfer, urutan kerja agen akan muncul di layar ini.
          </p>
        </section>
      ) : (
        <div className="trace-layout">
          <section className="trace-timeline">
            {trace.steps.map((step) => {
              const stepKey = `${activeOrder.id}-${step.number}`;
              const isJsonOpen = Boolean(openStepKeys[stepKey]);
              const meta = STEP_STATUS_META[step.status] || STEP_STATUS_META.info;

              return (
                <article key={stepKey} className="trace-step-card">
                  <div className="trace-step-head">
                    <div className="trace-step-title">
                      <span className="trace-step-num">{step.number}</span>
                      <div>
                        <div className="trace-tool-call">
                          <code>{step.tool}</code>
                          <span className="trace-tool-args">
                            ({step.argsPreview})
                          </span>
                        </div>
                        <p className="trace-step-result">{step.resultText}</p>
                      </div>
                    </div>

                    <div className="trace-step-right">
                      <span className="trace-duration">{step.durationMs} ms</span>
                      <span className={`step-badge ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                    </div>
                  </div>

                  <div className="trace-step-footer">
                    <button
                      type="button"
                      className="trace-json-toggle"
                      onClick={() => toggleStepJson(stepKey)}
                    >
                      {isJsonOpen ? 'Tutup JSON' : 'Lihat JSON'}
                    </button>
                  </div>

                  {isJsonOpen && (
                    <div className="trace-json-grid">
                      <div className="trace-json-box">
                        <span className="trace-json-label">Input</span>
                        <pre>{JSON.stringify(step.input, null, 2)}</pre>
                      </div>
                      <div className="trace-json-box">
                        <span className="trace-json-label">Output</span>
                        <pre>{JSON.stringify(step.output, null, 2)}</pre>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          <aside className="trace-summary-card">
            <div className="trace-summary-top">
              <h2>Keputusan agen</h2>
              <span className={`status-badge ${decisionContent.badgeClass}`}>
                {decisionContent.statusLabel}
              </span>
            </div>

            <div className="trace-summary-highlight">
              {decisionContent.highlight}
            </div>

            <p className="trace-summary-desc">{decisionContent.description}</p>
            <p className="trace-summary-note">{decisionContent.extraNote}</p>

            <div className="trace-summary-meta">
              <div>
                <span>Pembeli</span>
                <strong>{activeOrder.buyerName}</strong>
              </div>
              <div>
                <span>Tagihan</span>
                <strong>{formatRupiah(activeOrder.totalAmount)}</strong>
              </div>
              <div>
                <span>Total langkah</span>
                <strong>{trace.steps.length} alat</strong>
              </div>
            </div>

            <div className="trace-summary-actions">
              {decisionContent.showQueueButton && (
                <button
                  type="button"
                  className="btn-primary trace-full-btn"
                  onClick={() => onOpenQueue(activeOrder.id)}
                >
                  Buka antrean persetujuan
                </button>
              )}

              {activeOrder.proof?.duplicateOfOrderId && (
                <button
                  type="button"
                  className="btn-outline trace-full-btn"
                  onClick={() =>
                    onSelectOrder(activeOrder.proof.duplicateOfOrderId)
                  }
                >
                  Bandingkan jejak {activeOrder.proof.duplicateOfOrderId}
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export default AgentTrace;