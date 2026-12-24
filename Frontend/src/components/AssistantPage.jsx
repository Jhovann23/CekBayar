import { useState } from 'react';
import { formatRupiah } from '../data/mockData';

const DEFAULT_PROMPT =
  'Rekap pembayaran hari ini dan tindak lanjuti pembeli yang belum bayar lebih dari 24 jam.';

const QUICK_CHIPS = [
  'Rekap pembayaran hari ini',
  'Cek pembeli berisiko',
  'Tindak lanjuti belum bayar',
];

const STEP_BADGE_CLASS = {
  Selesai: 'border-status-ok text-status-ok',
  'Menunggu Anda': 'border-status-warn text-status-warn',
  'Belum jalan': 'border-status-idle text-status-idle',
  Temuan: 'border-status-warn text-status-warn',
};

const OVERALL_BADGE_CLASS = {
  Berjalan: 'border-status-info text-status-info',
  'Terkirim sebagian': 'border-status-warn text-status-warn',
  Selesai: 'border-status-ok text-status-ok',
};

const BASE_FOLLOW_UP_DRAFTS = [
  {
    id: 'draft-a099',
    buyerName: 'Budi K.',
    orderId: 'A099',
    amount: 195318,
    ageLabel: '2 hari lalu',
    message:
      'Halo Kak Budi, pesanan A099 sebesar Rp195.318 belum kami terima pembayarannya. Mohon kirim bukti transfer jika sudah membayar.',
    selected: true,
    sent: false,
  },
  {
    id: 'draft-a098',
    buyerName: 'Maya L.',
    orderId: 'A098',
    amount: 112440,
    ageLabel: '2 hari lalu',
    message:
      'Halo Kak Maya, pesanan A098 sebesar Rp112.440 masih menunggu pembayaran. Terima kasih.',
    selected: true,
    sent: false,
  },
  {
    id: 'draft-a096',
    buyerName: 'Joko T.',
    orderId: 'A096',
    amount: 76903,
    ageLabel: '3 hari lalu',
    message:
      'Halo Kak Joko, pesanan A096 sebesar Rp76.903 belum kami terima. Mohon konfirmasinya ya.',
    selected: true,
    sent: false,
  },
];

function getCurrentTimeShort() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function detectWorkflowMode(rawPrompt) {
  const text = rawPrompt.toLowerCase();
  if (
    text.includes('rekap') &&
    !text.includes('tindak lanjut') &&
    !text.includes('belum bayar')
  ) {
    return 'recap';
  }
  if (
    text.includes('risiko') ||
    text.includes('berisiko') ||
    text.includes('ganda') ||
    text.includes('mencurigakan')
  ) {
    return 'risk';
  }
  return 'followup';
}

function createFollowUpSteps(drafts) {
  const sentCount = drafts.filter((item) => item.sent).length;
  const remainingCount = drafts.length - sentCount;

  return [
    {
      step: 1,
      tool: 'cari_pesanan_belum_bayar',
      summary: 'Ditemukan 3 pesanan belum bayar lebih dari 24 jam',
      status: 'Selesai',
    },
    {
      step: 2,
      tool: 'cek_mutasi',
      summary: 'Tidak ada dana masuk untuk ketiga pesanan',
      status: 'Selesai',
    },
    {
      step: 3,
      tool: 'ambil_riwayat_pembeli',
      summary: 'Satu pembeli pernah terlambat membayar',
      status: 'Selesai',
    },
    {
      step: 4,
      tool: 'susun_pesan_tagihan',
      summary:
        remainingCount === 0
          ? `Semua ${drafts.length} draf pesan sudah disetujui`
          : `${remainingCount} draf pesan menunggu persetujuan Anda`,
      status: remainingCount === 0 ? 'Selesai' : 'Menunggu Anda',
    },
    {
      step: 5,
      tool: 'kirim_pesan',
      summary:
        sentCount === 0
          ? 'Dikirim setelah draf disetujui'
          : `${sentCount} dari ${drafts.length} pesan terkirim (simulasi)`,
      status:
        sentCount === drafts.length
          ? 'Selesai'
          : sentCount > 0
            ? 'Menunggu Anda'
            : 'Belum jalan',
    },
  ];
}

function buildRecapData(orders, mutations) {
  const paidOrders = orders.filter((order) => order.status === 'lunas');
  const reviewOrders = orders.filter(
    (order) => order.status === 'perlu_keputusan'
  );
  const waitingOrders = orders.filter(
    (order) => order.status === 'menunggu_bukti'
  );
  const rejectedOrders = orders.filter((order) => order.status === 'ditolak');

  const paidAmount = paidOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );
  const mutationAmount = mutations.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );
  const unmatchedMutations = mutations.filter(
    (item) => !item.matchedOrderId
  ).length;

  return {
    paidCount: paidOrders.length,
    reviewCount: reviewOrders.length,
    waitingCount: waitingOrders.length,
    rejectedCount: rejectedOrders.length,
    paidAmount,
    mutationAmount,
    unmatchedMutations,
    totalOrders: orders.length,
    totalMutations: mutations.length,
    steps: [
      {
        step: 1,
        tool: 'ambil_semua_pesanan',
        summary: `Ditemukan ${orders.length} pesanan aktif di buku kas`,
        status: 'Selesai',
      },
      {
        step: 2,
        tool: 'ambil_mutasi_bank',
        summary: `${mutations.length} mutasi masuk (${unmatchedMutations} belum cocok)`,
        status: 'Selesai',
      },
      {
        step: 3,
        tool: 'hitung_rekap_status',
        summary: `${paidOrders.length} lunas · ${reviewOrders.length} perlu keputusan · ${waitingOrders.length} menunggu bukti`,
        status: 'Selesai',
      },
      {
        step: 4,
        tool: 'tampilkan_ringkasan',
        summary: 'Rekap pembayaran siap ditinjau pemilik toko',
        status: 'Selesai',
      },
    ],
  };
}

function buildRiskData(orders) {
  const flagged = [];

  orders.forEach((order) => {
    if (order.status === 'perlu_keputusan') {
      const reason =
        order.queueSummary ||
        (order.id === 'A103'
          ? 'Mutasi masuk tidak ditemukan setelah cek ulang +15 menit'
          : order.id === 'A102'
            ? 'Referensi transfer terdeteksi sama dengan pesanan A101'
            : 'Bukti baru perlu verifikasi mutasi bank');

      flagged.push({
        orderId: order.id,
        buyerName: order.buyerName,
        itemName: order.itemName,
        amount: order.totalAmount,
        severity: order.id === 'A103' ? 'Tinggi' : 'Sedang',
        reason,
        target: 'antrean',
      });
    } else if (order.status === 'ditolak') {
      flagged.push({
        orderId: order.id,
        buyerName: order.buyerName,
        itemName: order.itemName,
        amount: order.totalAmount,
        severity: 'Tinggi',
        reason: 'Bukti sebelumnya ditolak pemilik toko',
        target: 'jejak',
      });
    }
  });

  return {
    flagged,
    steps: [
      {
        step: 1,
        tool: 'ambil_pesanan_aktif',
        summary: `Memindai ${orders.length} pesanan aktif di buku kas`,
        status: 'Selesai',
      },
      {
        step: 2,
        tool: 'cek_anomali_bukti',
        summary:
          flagged.length > 0
            ? `Ditemukan ${flagged.length} pesanan yang perlu perhatian pemilik`
            : 'Tidak ada anomali aktif pada bukti saat ini',
        status: flagged.length > 0 ? 'Temuan' : 'Selesai',
      },
      {
        step: 3,
        tool: 'cek_riwayat_terlambat',
        summary: '1 pembeli lama (Maya L.) tercatat pernah terlambat bayar',
        status: 'Selesai',
      },
      {
        step: 4,
        tool: 'susun_daftar_prioritas',
        summary: 'Urutan tinjauan berdasarkan tingkat risiko',
        status: 'Selesai',
      },
    ],
  };
}

function AssistantPage({
  orders,
  mutations,
  commandHistory,
  onLogCommand,
  onOpenOrders,
  onOpenApproval,
  onOpenTrace,
}) {
  const [promptInput, setPromptInput] = useState(DEFAULT_PROMPT);
  const [activeMode, setActiveMode] = useState('followup');
  const [drafts, setDrafts] = useState(() =>
    BASE_FOLLOW_UP_DRAFTS.map((item) => ({ ...item }))
  );
  const [isEditingDrafts, setIsEditingDrafts] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [runFeedback, setRunFeedback] = useState(null);

  const paidCountNow = orders.filter(
    (order) => order.status === 'lunas'
  ).length;
  const reviewCountNow = orders.filter(
    (order) => order.status === 'perlu_keputusan'
  ).length;

  const recapData = buildRecapData(orders, mutations);
  const riskData = buildRiskData(orders);
  const followUpSteps = createFollowUpSteps(drafts);

  const sentCount = drafts.filter((item) => item.sent).length;
  const unsentDrafts = drafts.filter((item) => !item.sent);
  const selectedUnsentCount = drafts.filter(
    (item) => item.selected && !item.sent
  ).length;
  const allSent = sentCount === drafts.length;

  const planSteps =
    activeMode === 'recap'
      ? recapData.steps
      : activeMode === 'risk'
        ? riskData.steps
        : followUpSteps;

  const overallStatus =
    activeMode !== 'followup'
      ? 'Selesai'
      : allSent
        ? 'Selesai'
        : sentCount > 0
          ? 'Terkirim sebagian'
          : 'Berjalan';

  const executePrompt = (rawText) => {
    const cleanText = rawText.trim();
    if (!cleanText) return;

    const mode = detectWorkflowMode(cleanText);
    setPromptInput(cleanText);
    setActiveMode(mode);
    setShowHistory(false);
    setIsEditingDrafts(false);

    if (mode === 'followup') {
      const freshDrafts = BASE_FOLLOW_UP_DRAFTS.map((item) => ({ ...item }));
      setDrafts(freshDrafts);
      setRunFeedback({
        tone: 'warn',
        text: 'Rencana 5 langkah selesai sampai tahap penyusunan. Periksa draf pesan sebelum menyetujui pengiriman.',
      });
      onLogCommand({
        id: `cmd-${Date.now()}`,
        time: getCurrentTimeShort(),
        prompt: cleanText,
        modeLabel: 'Tindak lanjut',
        stepCount: 5,
        status: 'Menunggu Anda',
        result: '3 draf pesan tagihan disiapkan',
      });
    } else if (mode === 'recap') {
      const nextRecap = buildRecapData(orders, mutations);
      setRunFeedback({
        tone: 'ok',
        text: `Rekap berhasil dihitung dari ${nextRecap.totalOrders} pesanan dan ${nextRecap.totalMutations} mutasi bank.`,
      });
      onLogCommand({
        id: `cmd-${Date.now()}`,
        time: getCurrentTimeShort(),
        prompt: cleanText,
        modeLabel: 'Rekap harian',
        stepCount: nextRecap.steps.length,
        status: 'Selesai',
        result: `${nextRecap.paidCount} lunas (${formatRupiah(nextRecap.paidAmount)}), ${nextRecap.reviewCount} perlu keputusan`,
      });
    } else {
      const nextRisk = buildRiskData(orders);
      setRunFeedback({
        tone: nextRisk.flagged.length > 0 ? 'warn' : 'ok',
        text:
          nextRisk.flagged.length > 0
            ? `Ditemukan ${nextRisk.flagged.length} pesanan dengan temuan risiko yang perlu ditinjau.`
            : 'Tidak ada anomali risiko aktif saat ini.',
      });
      onLogCommand({
        id: `cmd-${Date.now()}`,
        time: getCurrentTimeShort(),
        prompt: cleanText,
        modeLabel: 'Cek risiko',
        stepCount: nextRisk.steps.length,
        status: nextRisk.flagged.length > 0 ? 'Temuan' : 'Selesai',
        result:
          nextRisk.flagged.length > 0
            ? `${nextRisk.flagged.length} pesanan masuk prioritas tinjauan`
            : 'Semua pesanan aktif aman',
      });
    }
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    executePrompt(promptInput);
  };

  const handleToggleDraft = (draftId) => {
    setDrafts((prev) =>
      prev.map((item) =>
        item.id === draftId && !item.sent
          ? { ...item, selected: !item.selected }
          : item
      )
    );
  };

  const handleChangeDraftMessage = (draftId, nextText) => {
    setDrafts((prev) =>
      prev.map((item) =>
        item.id === draftId && !item.sent ? { ...item, message: nextText } : item
      )
    );
  };

  const handleApproveAndSend = () => {
    const targets = drafts.filter((item) => item.selected && !item.sent);
    if (targets.length === 0) return;

    const targetIds = new Set(targets.map((item) => item.id));
    const names = targets.map((item) => item.buyerName).join(', ');

    setDrafts((prev) =>
      prev.map((item) =>
        targetIds.has(item.id)
          ? { ...item, sent: true, selected: false }
          : item
      )
    );
    setIsEditingDrafts(false);
    setRunFeedback({
      tone: 'ok',
      text: `${targets.length} pesan tagihan (${names}) disetujui dan dikirim (simulasi).`,
    });
    onLogCommand({
      id: `cmd-send-${Date.now()}`,
      time: getCurrentTimeShort(),
      prompt: `Setujui & kirim draf (${targets.map((t) => t.orderId).join(', ')})`,
      modeLabel: 'Kirim pesan',
      stepCount: 1,
      status: 'Selesai',
      result: `${targets.length} pesan dikirim ke ${names}`,
    });
  };

  const feedbackStyle =
    runFeedback?.tone === 'ok'
      ? 'border-status-ok bg-[#f0fdf4] text-[#166534]'
      : 'border-status-warn bg-[#fef9ec] text-[#92400e]';

  return (
    <div>
      {/* Header halaman */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-ink text-[40px] leading-none font-extrabold tracking-tight">
          Asisten
        </h1>

        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors"
        >
          {showHistory ? 'Kembali ke asisten' : 'Riwayat perintah'}
        </button>
      </header>

      {showHistory ? (
        /* Tabel riwayat perintah */
        <section className="bg-paper border-ledge mt-7 overflow-x-auto border-b-[3px]">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
                <th className="px-5 py-3 font-normal whitespace-nowrap">
                  Waktu
                </th>
                <th className="px-4 py-3 font-normal whitespace-nowrap">
                  Perintah
                </th>
                <th className="px-4 py-3 font-normal whitespace-nowrap">
                  Mode
                </th>
                <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                  Langkah
                </th>
                <th className="px-4 py-3 font-normal whitespace-nowrap">
                  Status
                </th>
                <th className="px-5 py-3 font-normal whitespace-nowrap">
                  Hasil
                </th>
              </tr>
            </thead>
            <tbody>
              {commandHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-ink-muted px-5 py-8 text-center text-xs"
                  >
                    Belum ada riwayat perintah asisten.
                  </td>
                </tr>
              ) : (
                commandHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="border-rule border-b last:border-b-0"
                  >
                    <td className="text-ink-muted px-5 py-3.5 align-top whitespace-nowrap tabular-nums">
                      {item.time}
                    </td>
                    <td className="text-ink px-4 py-3.5 align-top font-semibold">
                      {item.prompt}
                    </td>
                    <td className="text-ink-muted px-4 py-3.5 align-top text-xs whitespace-nowrap">
                      {item.modeLabel}
                    </td>
                    <td className="text-ink px-4 py-3.5 text-right align-top whitespace-nowrap tabular-nums">
                      {item.stepCount}
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span
                        className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${
                          STEP_BADGE_CLASS[item.status] ||
                          'border-status-idle text-status-idle'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="text-ink-muted px-5 py-3.5 align-top text-xs">
                      {item.result}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      ) : (
        <>
          {/* Panel perintah utama */}
          <section className="bg-paper border-ledge mt-7 border-b-[3px] p-5 md:p-6">
            <form onSubmit={handleFormSubmit}>
              <label className="block">
                <span className="text-ink-muted mb-2 block text-xs">
                  Perintah untuk agen
                </span>
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Tulis perintah untuk asisten toko..."
                  className="border-ink bg-paper text-ink focus:border-forest w-full border-2 px-4 py-3 text-[13px] leading-snug focus:outline-none"
                />
              </label>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => executePrompt(chip)}
                      className="border-rule-dashed bg-paper text-ink hover:border-ink hover:bg-paper-muted border border-dashed px-3 py-1.5 text-xs transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover border-2 px-6 py-2.5 text-lg leading-none font-bold transition-colors"
                >
                  Jalankan
                </button>
              </div>
            </form>
          </section>

          {runFeedback && (
            <div
              className={`mt-4 flex items-center justify-between gap-4 border-[1.5px] border-dashed px-4 py-3 text-xs ${feedbackStyle}`}
            >
              <span>{runFeedback.text}</span>
              <button
                type="button"
                onClick={() => setRunFeedback(null)}
                className="text-base leading-none font-bold"
                aria-label="Tutup pemberitahuan"
              >
                ×
              </button>
            </div>
          )}

          {/* Grid dua kolom: Rencana agen & Hasil/Draf */}
          <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            {/* Kolom kiri: rencana agen */}
            <section className="bg-paper border-ledge border-b-[3px]">
              <div className="border-rule-dashed flex items-center justify-between gap-3 border-b border-dashed px-5 py-3.5">
                <h2 className="text-ink text-[13px] font-bold">
                  Rencana agen ({planSteps.length} langkah)
                </h2>
                <span
                  className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                    OVERALL_BADGE_CLASS[overallStatus] ||
                    OVERALL_BADGE_CLASS.Berjalan
                  }`}
                >
                  {overallStatus}
                </span>
              </div>

              <ol className="divide-rule divide-y">
                {planSteps.map((item) => (
                  <li
                    key={item.step}
                    className="flex items-start justify-between gap-4 px-5 py-4"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <span className="text-ink-muted w-4 shrink-0 pt-0.5 text-xs tabular-nums">
                        {item.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-ink text-[13px] font-bold break-all">
                          {item.tool}
                        </p>
                        <p className="text-ink-muted mt-1 text-xs leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-block shrink-0 border-[1.5px] px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                        STEP_BADGE_CLASS[item.status] ||
                        'border-status-idle text-status-idle'
                      }`}
                    >
                      {item.status}
                    </span>
                  </li>
                ))}
              </ol>

              {activeMode === 'followup' && (
                <div className="border-rule-dashed bg-paper-muted text-ink-muted border-t border-dashed px-5 py-3 text-xs leading-relaxed">
                  Rekap cepat hari ini:{' '}
                  <strong className="text-ink">{paidCountNow} lunas</strong> ·{' '}
                  <strong className="text-ink">
                    {reviewCountNow} perlu keputusan
                  </strong>{' '}
                  · pesanan tunggakan memakai ID lebih lama (A096–A099).
                </div>
              )}
            </section>

            {/* Kolom kanan: draf pesan / rekap / daftar risiko */}
            {activeMode === 'followup' ? (
              <section className="bg-paper border-ledge border-b-[3px]">
                <div className="border-rule-dashed flex items-center justify-between gap-3 border-b border-dashed px-5 py-3.5">
                  <h2 className="text-ink text-[13px] font-bold">
                    Draf pesan ke pembeli
                  </h2>
                  <span className="text-ink-muted text-[13px] tabular-nums">
                    {unsentDrafts.length}
                  </span>
                </div>

                <div className="divide-rule divide-y">
                  {drafts.map((draft) => (
                    <div
                      key={draft.id}
                      className={`px-5 py-4 transition-colors ${
                        draft.sent ? 'bg-paper-muted/70' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <label className="mt-0.5 flex shrink-0 items-center">
                          <input
                            type="checkbox"
                            checked={draft.selected}
                            disabled={draft.sent}
                            onChange={() => handleToggleDraft(draft.id)}
                            className="sr-only"
                            aria-label={`Pilih draf ${draft.buyerName}`}
                          />
                          <span
                            className={`flex h-4 w-4 items-center justify-center border-2 text-[11px] leading-none font-bold transition-colors ${
                              draft.sent
                                ? 'border-status-ok bg-status-ok text-paper'
                                : draft.selected
                                  ? 'border-forest bg-forest text-paper'
                                  : 'border-ink bg-paper text-transparent'
                            }`}
                            aria-hidden="true"
                          >
                            ✓
                          </span>
                        </label>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                            <span className="text-ink font-bold">
                              {draft.buyerName}
                            </span>
                            <span className="text-ink-muted text-xs tabular-nums">
                              {draft.orderId} · {formatRupiah(draft.amount)}
                            </span>
                          </div>

                          <p className="text-ink-muted mt-0.5 text-[11px]">
                            Belum bayar sejak {draft.ageLabel}
                            {draft.sent ? ' · Terkirim' : ''}
                          </p>

                          {isEditingDrafts && !draft.sent ? (
                            <textarea
                              rows={3}
                              value={draft.message}
                              onChange={(e) =>
                                handleChangeDraftMessage(
                                  draft.id,
                                  e.target.value
                                )
                              }
                              className="border-ink bg-paper-muted text-ink focus:border-forest mt-2.5 w-full border p-2.5 text-xs leading-relaxed focus:outline-none"
                            />
                          ) : (
                            <p
                              className={`mt-2 text-[13px] leading-relaxed ${
                                draft.sent ? 'text-ink-muted' : 'text-ink'
                              }`}
                            >
                              {draft.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-rule-dashed flex flex-wrap items-center justify-end gap-3 border-t border-dashed px-5 py-4">
                  <button
                    type="button"
                    disabled={allSent}
                    onClick={() => setIsEditingDrafts((prev) => !prev)}
                    className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2 text-lg leading-none font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {isEditingDrafts ? 'Simpan' : 'Edit'}
                  </button>

                  <button
                    type="button"
                    disabled={
                      allSent || isEditingDrafts || selectedUnsentCount === 0
                    }
                    onClick={handleApproveAndSend}
                    className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover border-2 px-5 py-2 text-lg leading-none font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {allSent
                      ? 'Semua terkirim'
                      : selectedUnsentCount === 0
                        ? 'Pilih draf dulu'
                        : `Setujui dan kirim ${selectedUnsentCount}`}
                  </button>
                </div>
              </section>
            ) : activeMode === 'recap' ? (
              <section className="bg-paper border-ledge border-b-[3px]">
                <div className="border-rule-dashed flex items-center justify-between gap-3 border-b border-dashed px-5 py-3.5">
                  <h2 className="text-ink text-[13px] font-bold">
                    Ringkasan hari ini
                  </h2>
                  <span className="border-status-ok text-status-ok inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold">
                    Live
                  </span>
                </div>

                <dl className="divide-rule divide-y px-5 text-[13px]">
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <dt className="text-ink-muted">Total pesanan aktif</dt>
                    <dd className="text-ink font-bold tabular-nums">
                      {recapData.totalOrders}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <dt className="text-ink-muted">Pesanan lunas</dt>
                    <dd className="text-status-ok font-bold tabular-nums">
                      {recapData.paidCount} ({formatRupiah(recapData.paidAmount)}
                      )
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <dt className="text-ink-muted">Perlu keputusan</dt>
                    <dd className="text-status-warn font-bold tabular-nums">
                      {recapData.reviewCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <dt className="text-ink-muted">Menunggu bukti</dt>
                    <dd className="text-ink tabular-nums">
                      {recapData.waitingCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <dt className="text-ink-muted">Total dana mutasi</dt>
                    <dd className="text-ink font-bold tabular-nums">
                      {formatRupiah(recapData.mutationAmount)}
                    </dd>
                  </div>
                </dl>

                <div className="border-rule-dashed flex flex-wrap justify-end gap-3 border-t border-dashed px-5 py-4">
                  <button
                    type="button"
                    onClick={onOpenOrders}
                    className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2 text-lg leading-none font-bold transition-colors"
                  >
                    Buka Pesanan
                  </button>
                </div>
              </section>
            ) : (
              <section className="bg-paper border-ledge border-b-[3px]">
                <div className="border-rule-dashed flex items-center justify-between gap-3 border-b border-dashed px-5 py-3.5">
                  <h2 className="text-ink text-[13px] font-bold">
                    Temuan prioritas risiko
                  </h2>
                  <span className="text-ink-muted text-[13px] tabular-nums">
                    {riskData.flagged.length}
                  </span>
                </div>

                {riskData.flagged.length === 0 ? (
                  <p className="text-ink-muted px-5 py-6 text-xs leading-relaxed">
                    Tidak ada pesanan aktif yang memiliki anomali mutasi atau
                    referensi ganda saat ini.
                  </p>
                ) : (
                  <div className="divide-rule divide-y">
                    {riskData.flagged.map((item) => (
                      <div key={item.orderId} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-ink text-[13px] font-bold">
                              {item.orderId} · {item.itemName}
                            </p>
                            <p className="text-ink-muted mt-0.5 text-xs tabular-nums">
                              {item.buyerName} · {formatRupiah(item.amount)}
                            </p>
                          </div>
                          <span
                            className={`inline-block shrink-0 border-[1.5px] px-2 py-0.5 text-[11px] font-semibold ${
                              item.severity === 'Tinggi'
                                ? 'border-status-danger text-status-danger'
                                : 'border-status-warn text-status-warn'
                            }`}
                          >
                            {item.severity}
                          </span>
                        </div>
                        <p className="text-ink mt-2 text-xs leading-relaxed">
                          {item.reason}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            item.target === 'antrean'
                              ? onOpenApproval(item.orderId)
                              : onOpenTrace(item.orderId)
                          }
                          className="text-forest mt-2 text-xs font-semibold underline underline-offset-4 hover:opacity-80"
                        >
                          {item.target === 'antrean'
                            ? `Tinjau ${item.orderId} →`
                            : `Lihat jejak ${item.orderId} →`}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </>
      )}

      <p className="text-ink-muted mt-3 text-xs leading-relaxed">
        Setiap aksi pengiriman pesan wajib disetujui pemilik toko terlebih
        dahulu. Semua pengiriman pada layar ini berupa simulasi.
      </p>
    </div>
  );
}

export default AssistantPage;