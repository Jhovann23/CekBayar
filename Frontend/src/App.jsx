import { useState } from 'react';
import {
  INITIAL_ORDERS,
  AGENT_TRACES,
  INITIAL_MUTATIONS,
  INITIAL_SETTINGS,
  formatRupiah,
} from './data/mockData';
import ApprovalQueue from './components/ApprovalQueue';
import AgentTrace from './components/AgentTrace';
import BuyerPayment from './components/BuyerPayment';
import BankMutations from './components/BankMutations';
import SettingsPage from './components/SettingsPage';
import CreateOrderModal from './components/CreateOrderModal';
import './App.css';

const MENU_ITEMS = [
  { id: 'pesanan', label: 'Pesanan' },
  { id: 'antrean', label: 'Antrean persetujuan' },
  { id: 'mutasi', label: 'Mutasi bank' },
  { id: 'jejak', label: 'Jejak agen' },
  { id: 'pengaturan', label: 'Pengaturan' },
];

const STATUS_META = {
  menunggu_bukti: { label: 'Menunggu bukti', badgeClass: 'badge-neutral' },
  lunas: { label: 'Lunas', badgeClass: 'badge-success' },
  perlu_keputusan: { label: 'Perlu keputusan', badgeClass: 'badge-warning' },
  ditolak: { label: 'Ditolak', badgeClass: 'badge-danger' },
};

function App() {
  const [viewMode, setViewMode] = useState('owner');
  const [activeMenu, setActiveMenu] = useState('pesanan');
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [traces, setTraces] = useState(AGENT_TRACES);
  const [mutations, setMutations] = useState(INITIAL_MUTATIONS);
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [selectedOrderId, setSelectedOrderId] = useState('A103');
  const [buyerOrderId, setBuyerOrderId] = useState('A102');
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  const menungguCount = orders.filter(
    (order) => order.status === 'menunggu_bukti'
  ).length;
  const lunasCount = orders.filter((order) => order.status === 'lunas').length;
  const perluKeputusanCount = orders.filter(
    (order) => order.status === 'perlu_keputusan'
  ).length;

  const activeBuyerOrder =
    orders.find((order) => order.id === buyerOrderId) || orders[0];

  const handleOpenOrderAction = (orderId, targetMenu) => {
    setSelectedOrderId(orderId);
    setActiveMenu(targetMenu);
  };

  const handleCreateOrder = (newOrder) => {
    setOrders((prevOrders) => [newOrder, ...prevOrders]);
    setBuyerOrderId(newOrder.id);
    setSelectedOrderId(newOrder.id);
    setShowCreateOrder(false);
    setFeedbackBanner({
      type: 'success',
      text: `Pesanan ${newOrder.id} (${newOrder.itemName}, ${formatRupiah(newOrder.totalAmount)}) dibuat. Siap dibayar lewat Halaman bayar pembeli.`,
    });
  };

  const handleAddMutations = (newItems) => {
    setMutations((prev) => [...newItems, ...prev]);
  };

  const handleOrderDecision = (orderId, decision) => {
    const targetOrder = orders.find((order) => order.id === orderId);
    const nextStatus = decision === 'setujui' ? 'lunas' : 'ditolak';

    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order
      )
    );

    if (targetOrder) {
      setFeedbackBanner({
        type: decision === 'setujui' ? 'success' : 'neutral',
        text:
          decision === 'setujui'
            ? `Pesanan ${orderId} disetujui dan ditandai Lunas. Konfirmasi ke ${targetOrder.buyerName} sudah dikirim (simulasi).`
            : `Pesanan ${orderId} ditolak. Balasan sopan dari agen ke ${targetOrder.buyerName} sudah dikirim (simulasi).`,
      });
    }
  };

  // Simulasi alur agen di frontend (sebelum tersambung ke backend Go)
  const handleSubmitProof = (orderId, proofData) => {
    const targetOrder = orders.find((order) => order.id === orderId);
    if (!targetOrder) return;

    const duplicateOrder = orders.find(
      (order) =>
        order.id !== orderId &&
        order.proof &&
        order.proof.ref === proofData.ref
    );

    const matchedMutation = mutations.find(
      (item) =>
        item.amount === targetOrder.totalAmount && !item.matchedOrderId
    );

    const isBelowAutoLimit =
      targetOrder.totalAmount < settings.autoApproveLimit;
    const isAutoApproved =
      Boolean(matchedMutation) && !duplicateOrder && isBelowAutoLimit;

    const enrichedProof = duplicateOrder
      ? { ...proofData, duplicateOfOrderId: duplicateOrder.id }
      : proofData;

    // Bentuk jejak langkah agen sesuai hasil pencocokan saat ini
    const steps = [
      {
        number: 1,
        tool: 'baca_bukti_gambar',
        argsPreview: `file="${proofData.fileName}"`,
        resultText: `Nominal ${formatRupiah(proofData.amount)}, jam ${proofData.time}, pengirim ${proofData.sender}, ref ${proofData.ref}`,
        status: 'ok',
        durationMs: 760,
        input: { file: proofData.fileName, channel: 'web_upload' },
        output: {
          nominal: proofData.amount,
          jam: proofData.time,
          pengirim: proofData.sender,
          referensi: proofData.ref,
        },
      },
      {
        number: 2,
        tool: 'ambil_pesanan',
        argsPreview: `order_id="${orderId}"`,
        resultText: `${targetOrder.itemName}, tagihan ${formatRupiah(targetOrder.totalAmount)}`,
        status: 'ok',
        durationMs: 38,
        input: { order_id: orderId },
        output: {
          order_id: orderId,
          barang: targetOrder.itemName,
          tagihan: targetOrder.totalAmount,
          batas_auto_setuju: settings.autoApproveLimit,
        },
      },
      {
        number: 3,
        tool: 'cari_mutasi',
        argsPreview: `nominal=${targetOrder.totalAmount}, jendela="${settings.matchWindowHours} jam"`,
        resultText: matchedMutation
          ? `Ditemukan: ${matchedMutation.id} pukul ${matchedMutation.time}`
          : 'Tidak ditemukan',
        status: matchedMutation ? 'ok' : 'fail',
        durationMs: 62,
        input: {
          nominal: targetOrder.totalAmount,
          jendela_jam: settings.matchWindowHours,
        },
        output: matchedMutation
          ? {
              ditemukan: true,
              mutasi_id: matchedMutation.id,
              waktu: matchedMutation.time,
            }
          : { ditemukan: false, jumlah_cocok: 0 },
      },
      {
        number: 4,
        tool: 'cek_referensi_ganda',
        argsPreview: `ref="${proofData.ref}"`,
        resultText: duplicateOrder
          ? `Duplikat: sudah dipakai pesanan ${duplicateOrder.id}`
          : 'Belum pernah dipakai',
        status: duplicateOrder ? 'fail' : 'ok',
        durationMs: 29,
        input: { referensi: proofData.ref, exclude_order_id: orderId },
        output: duplicateOrder
          ? { duplikat: true, digunakan_oleh: duplicateOrder.id }
          : { duplikat: false, digunakan_oleh: null },
      },
    ];

    let traceSummary = '';
    let traceFollowUp = '';
    let recommendation = 'Tinjau';
    let queueNote = '';
    let nextReview = null;

    if (isAutoApproved) {
      recommendation = 'Auto-setujui';
      traceSummary = `Semua pemeriksaan lolos dan nominal ${formatRupiah(targetOrder.totalAmount)} berada di bawah batas auto-setuju (${formatRupiah(settings.autoApproveLimit)}).`;
      traceFollowUp =
        'Agen langsung menandai pesanan Lunas dan mengirim konfirmasi otomatis ke pembeli (simulasi).';

      steps.push(
        {
          number: 5,
          tool: 'ubah_status_pesanan',
          argsPreview: `order_id="${orderId}", status="lunas"`,
          resultText: 'Status diperbarui menjadi Lunas',
          status: 'ok',
          durationMs: 31,
          input: { order_id: orderId, status_baru: 'lunas', mode: 'auto' },
          output: { berhasil: true, status: 'lunas' },
        },
        {
          number: 6,
          tool: 'kirim_balasan_pembeli',
          argsPreview: `order_id="${orderId}", channel="web_upload"`,
          resultText: `Konfirmasi lunas terkirim ke ${targetOrder.buyerName}`,
          status: 'info',
          durationMs: 45,
          input: {
            order_id: orderId,
            pesan: `Pembayaran ${formatRupiah(targetOrder.totalAmount)} terverifikasi. Pesanan segera diproses.`,
          },
          output: { terkirim: true },
        }
      );
    } else if (matchedMutation && !duplicateOrder) {
      recommendation = 'Setujui';
      queueNote = `Nominal >= batas auto-setuju (${formatRupiah(settings.autoApproveLimit)})`;
      traceSummary = `Mutasi ${matchedMutation.id} cocok, tetapi nominal ${formatRupiah(targetOrder.totalAmount)} mencapai atau melebihi batas auto-setuju (${formatRupiah(settings.autoApproveLimit)}).`;
      traceFollowUp =
        'Karena nominal bernilai tinggi, agen menyerahkan keputusan akhir kepada pemilik toko.';

      steps.push({
        number: 5,
        tool: 'minta_persetujuan',
        argsPreview: `order_id="${orderId}"`,
        resultText: 'Masuk antrean, rekomendasi: Setujui',
        status: 'warn',
        durationMs: 34,
        input: {
          order_id: orderId,
          rekomendasi: 'Setujui',
          alasan: 'melebihi_batas_auto_setuju',
        },
        output: { status_antrean: 'menunggu_pemilik' },
      });
    } else {
      recommendation = 'Tolak';
      queueNote = duplicateOrder
        ? `Referensi sudah dipakai pesanan ${duplicateOrder.id}`
        : 'Mutasi masuk tidak ditemukan';
      traceSummary = duplicateOrder
        ? `Nomor referensi ${proofData.ref} sudah tercatat pada pesanan ${duplicateOrder.id}.`
        : `Tidak ada mutasi masuk sebesar ${formatRupiah(targetOrder.totalAmount)}, bahkan setelah cek ulang ${settings.retryDelayMinutes} menit (simulasi).`;
      traceFollowUp =
        'Kalau Anda menolak, agen membalas pembeli dengan sopan dan meminta notifikasi resmi dari bank.';

      if (!duplicateOrder) {
        steps.push(
          {
            number: 5,
            tool: 'jadwalkan_cek_ulang',
            argsPreview: `jeda="${settings.retryDelayMinutes} menit"`,
            resultText: 'Dijadwalkan (simulasi)',
            status: 'info',
            durationMs: 24,
            input: {
              order_id: orderId,
              delay_menit: settings.retryDelayMinutes,
            },
            output: {
              job_id: `retry-${orderId.toLowerCase()}-1`,
              status: 'terjadwal',
            },
          },
          {
            number: 6,
            tool: 'cek_ulang',
            argsPreview: `simulasi="+${settings.retryDelayMinutes} menit"`,
            resultText: 'Mutasi tetap kosong',
            status: 'fail',
            durationMs: 65,
            input: { order_id: orderId, nominal: targetOrder.totalAmount },
            output: { ditemukan: false, percobaan: 2 },
          }
        );
      }

      steps.push({
        number: steps.length + 1,
        tool: 'minta_persetujuan',
        argsPreview: `order_id="${orderId}"`,
        resultText: 'Masuk antrean, rekomendasi: Tolak',
        status: 'warn',
        durationMs: 36,
        input: {
          order_id: orderId,
          rekomendasi: 'Tolak',
          alasan: duplicateOrder
            ? `referensi_ganda_${duplicateOrder.id}`
            : 'mutasi_tidak_ditemukan_setelah_cek_ulang',
        },
        output: { status_antrean: 'menunggu_pemilik' },
      });
    }

    if (!isAutoApproved) {
      nextReview = {
        recommendation,
        summary: traceSummary,
        checks: [
          { label: `Pesanan ${orderId} ditemukan`, passed: true },
          { label: 'Nominal bukti sama dengan tagihan', passed: true },
          {
            label: duplicateOrder
              ? `Referensi belum pernah dipakai (sudah dipakai ${duplicateOrder.id})`
              : 'Referensi belum pernah dipakai',
            passed: !duplicateOrder,
          },
          {
            label: matchedMutation
              ? `Mutasi masuk ${formatRupiah(targetOrder.totalAmount)} (${matchedMutation.id})`
              : `Mutasi masuk ${formatRupiah(targetOrder.totalAmount)} (belum ditemukan)`,
            passed: Boolean(matchedMutation),
          },
        ],
        rejectReply: duplicateOrder
          ? `Halo ${targetOrder.buyerName}, kami belum dapat memverifikasi pembayaran untuk pesanan ${orderId} (${formatRupiah(targetOrder.totalAmount)}) karena nomor referensi ${proofData.ref} terdeteksi sudah digunakan pada pesanan lain. Mohon kirimkan bukti transfer yang sesuai. Terima kasih.`
          : `Halo ${targetOrder.buyerName}, kami belum dapat memverifikasi pembayaran untuk pesanan ${orderId} (${formatRupiah(targetOrder.totalAmount)}) karena mutasi masuk belum ditemukan. Mohon kirimkan notifikasi resmi dari bank Anda agar dapat kami periksa kembali. Terima kasih.`,
      };
    }

    // Tandai mutasi terpakai bila cocok dan tidak duplikat
    if (matchedMutation && !duplicateOrder) {
      setMutations((prev) =>
        prev.map((item) =>
          item.id === matchedMutation.id
            ? { ...item, matchedOrderId: orderId }
            : item
        )
      );
    }

    setTraces((prev) => ({
      ...prev,
      [orderId]: {
        receivedAt: proofData.time,
        decisionType: isAutoApproved ? 'auto' : 'manual',
        recommendation,
        summary: traceSummary,
        followUpNote: traceFollowUp,
        steps,
      },
    }));

    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: isAutoApproved ? 'lunas' : 'perlu_keputusan',
              queueNote,
              proof: enrichedProof,
              review: nextReview,
            }
          : order
      )
    );

    setSelectedOrderId(orderId);
    setFeedbackBanner({
      type: isAutoApproved ? 'success' : 'neutral',
      text: isAutoApproved
        ? `Pesanan ${orderId} terverifikasi Lunas otomatis karena mutasi cocok dan nominal di bawah ${formatRupiah(settings.autoApproveLimit)} (simulasi).`
        : `Bukti baru untuk pesanan ${orderId} telah diperiksa agen dan masuk ke Antrean persetujuan (simulasi).`,
    });
  };

  if (viewMode === 'buyer') {
    return (
      <BuyerPayment
        key={activeBuyerOrder.id}
        order={activeBuyerOrder}
        orders={orders}
        settings={settings}
        onSelectOrder={setBuyerOrderId}
        onSubmitProof={handleSubmitProof}
        onBackToDashboard={() => setViewMode('owner')}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">CekBayar</div>

        <nav className="sidebar-nav">
          {MENU_ITEMS.map((item) => {
            const isActive = activeMenu === item.id;
            const showQueueBadge =
              item.id === 'antrean' && perluKeputusanCount > 0;

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveMenu(item.id)}
              >
                <span>{item.label}</span>
                {showQueueBadge && (
                  <span className="nav-badge">{perluKeputusanCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-divider">
          <button
            type="button"
            className="btn-outline sidebar-switch-btn"
            onClick={() => setViewMode('buyer')}
          >
            Halaman bayar pembeli
          </button>
        </div>
      </aside>

      <main className="main-content">
        {feedbackBanner && (
          <div className={`toast-banner ${feedbackBanner.type}`}>
            <span>{feedbackBanner.text}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => setFeedbackBanner(null)}
              aria-label="Tutup notifikasi"
            >
              ×
            </button>
          </div>
        )}

        {activeMenu === 'pesanan' ? (
          <>
            <header className="page-header page-header-row">
              <div>
                <h1>Pesanan</h1>
                <p>Semua pesanan dan status pembayarannya hari ini.</p>
              </div>
              <button
                type="button"
                className="btn-primary page-header-btn"
                onClick={() => setShowCreateOrder(true)}
              >
                + Buat pesanan
              </button>
            </header>

            <section className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">Menunggu bukti</span>
                <strong className="kpi-value">{menungguCount}</strong>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">Lunas hari ini</span>
                <strong className="kpi-value kpi-success">{lunasCount}</strong>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">Perlu keputusan Anda</span>
                <strong className="kpi-value kpi-warning">
                  {perluKeputusanCount}
                </strong>
              </div>
            </section>

            <section className="panel">
              <div className="table-wrap">
                <table className="orders-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Pembeli</th>
                      <th>Barang</th>
                      <th>Tagihan</th>
                      <th>Status</th>
                      <th className="col-action">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const statusInfo = STATUS_META[order.status];
                      const needsReview = order.status === 'perlu_keputusan';

                      return (
                        <tr key={order.id}>
                          <td className="cell-id">{order.id}</td>
                          <td>{order.buyerName}</td>
                          <td>{order.itemName}</td>
                          <td className="cell-amount">
                            {formatRupiah(order.totalAmount)}
                          </td>
                          <td>
                            <span
                              className={`status-badge ${statusInfo.badgeClass}`}
                            >
                              {statusInfo.label}
                            </span>
                          </td>
                          <td className="col-action">
                            <button
                              type="button"
                              className={
                                needsReview ? 'btn-primary' : 'btn-outline'
                              }
                              onClick={() =>
                                handleOpenOrderAction(
                                  order.id,
                                  needsReview ? 'antrean' : 'jejak'
                                )
                              }
                            >
                              {needsReview ? 'Tinjau' : 'Lihat'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <p className="footnote">
              Tagihan sudah termasuk kode unik tiga digit supaya setiap transfer
              bisa dikenali. Semua data di layar ini sintetis.
            </p>
          </>
        ) : activeMenu === 'antrean' ? (
          <ApprovalQueue
            orders={orders}
            selectedOrderId={selectedOrderId}
            onSelectOrder={setSelectedOrderId}
            onDecideOrder={handleOrderDecision}
            onOpenTrace={(orderId) => handleOpenOrderAction(orderId, 'jejak')}
          />
        ) : activeMenu === 'mutasi' ? (
          <BankMutations
            mutations={mutations}
            onAddMutations={handleAddMutations}
          />
        ) : activeMenu === 'jejak' ? (
          <AgentTrace
            orders={orders}
            traces={traces}
            selectedOrderId={selectedOrderId}
            onSelectOrder={setSelectedOrderId}
            onOpenQueue={(orderId) => handleOpenOrderAction(orderId, 'antrean')}
          />
        ) : (
          <SettingsPage
            settings={settings}
            onSaveSettings={(nextSettings) => {
              setSettings(nextSettings);
              setFeedbackBanner({
                type: 'success',
                text: `Pengaturan disimpan (batas auto-setuju: ${formatRupiah(nextSettings.autoApproveLimit)}).`,
              });
            }}
          />
        )}
      </main>

      {showCreateOrder && (
        <CreateOrderModal
          orders={orders}
          onClose={() => setShowCreateOrder(false)}
          onCreateOrder={handleCreateOrder}
        />
      )}
    </div>
  );
}

export default App;