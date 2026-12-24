import { useState } from 'react';
import { formatRupiah } from '../data/mockData';

const STEP_STATUS_CLASS = {
  Selesai: 'border-status-ok text-status-ok',
  Temuan: 'border-status-warn text-status-warn',
  Menunggu: 'border-status-warn text-status-warn',
  Gagal: 'border-status-danger text-status-danger',
};

const OUTCOME_TONE_CLASS = {
  ok: 'border-status-ok text-status-ok',
  warn: 'border-status-warn text-status-warn',
  danger: 'border-status-danger text-status-danger',
  idle: 'border-status-idle text-status-idle',
};

const FALLBACK_TRACES = {
  A103: {
    receiptTime: '10:32',
    defaultOutcome: { label: 'Menunggu pemilik', tone: 'warn' },
    steps: [
      {
        step: 1,
        tool: 'baca_bukti_gambar',
        inputSummary: 'file="bukti_a103.png"',
        resultSummary: 'Rp320.154 · 10:32 · ANDI P. · TRX48213',
        duration: '1,8 dtk',
        status: 'Selesai',
        inputJson: { file: 'bukti_a103.png', order_id: 'A103' },
        outputJson: {
          nominal: 320154,
          waktu: '10:32',
          pengirim: 'ANDI P.',
          referensi: 'TRX48213',
          catatan_visual: 'Bukti pendukung terbaca jelas',
        },
      },
      {
        step: 2,
        tool: 'ambil_pesanan',
        inputSummary: 'id=A103',
        resultSummary: 'Jaket denim · tagihan Rp320.154',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { id: 'A103' },
        outputJson: {
          id: 'A103',
          barang: 'Jaket denim',
          tagihan: 320154,
          status: 'menunggu_bukti',
        },
      },
      {
        step: 3,
        tool: 'cari_mutasi',
        inputSummary: 'nominal=320154, jendela=2 jam',
        resultSummary: 'Tidak ditemukan',
        duration: '0,1 dtk',
        status: 'Temuan',
        inputJson: { nominal: 320154, jendela_menit: 120 },
        outputJson: { ditemukan: false, jumlah_cocok: 0 },
      },
      {
        step: 4,
        tool: 'cek_referensi_ganda',
        inputSummary: 'ref=TRX48213',
        resultSummary: 'Belum pernah dipakai',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { referensi: 'TRX48213' },
        outputJson: { duplikat: false, pesanan_terkait: null },
      },
      {
        step: 5,
        tool: 'jadwalkan_cek_ulang',
        inputSummary: 'tunda=15 menit',
        resultSummary: 'Dijadwalkan',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { order_id: 'A103', tunda_menit: 15 },
        outputJson: { dijadwalkan: true, eksekusi_berikutnya: '10:47' },
      },
      {
        step: 6,
        tool: 'cek_ulang',
        inputSummary: 'simulasi +15 menit',
        resultSummary: 'Mutasi tetap kosong',
        duration: '0,1 dtk',
        status: 'Gagal',
        inputJson: { order_id: 'A103', nominal: 320154, mode: 'simulasi_+15m' },
        outputJson: { ditemukan: false, selisih_menit: 15 },
      },
      {
        step: 7,
        tool: 'minta_persetujuan',
        inputSummary: 'id=A103',
        resultSummary: 'Masuk antrean, rekomendasi Tolak',
        duration: '0,1 dtk',
        status: 'Menunggu',
        inputJson: {
          order_id: 'A103',
          rekomendasi: 'tolak',
          alasan: 'Mutasi masuk tidak ditemukan setelah cek ulang',
        },
        outputJson: { status_antrean: 'menunggu_pemilik' },
      },
    ],
  },
  A102: {
    receiptTime: '10:14',
    defaultOutcome: { label: 'Menunggu pemilik', tone: 'warn' },
    steps: [
      {
        step: 1,
        tool: 'baca_bukti_gambar',
        inputSummary: 'file="bukti_a102.png"',
        resultSummary: 'Rp150.217 · 10:14 · RINA S. · ref sama A101',
        duration: '1,6 dtk',
        status: 'Selesai',
        inputJson: { file: 'bukti_a102.png', order_id: 'A102' },
        outputJson: {
          nominal: 150217,
          waktu: '10:14',
          pengirim: 'RINA S.',
          referensi: 'TRX48190',
        },
      },
      {
        step: 2,
        tool: 'ambil_pesanan',
        inputSummary: 'id=A102',
        resultSummary: 'Tas selempang · tagihan Rp150.217',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { id: 'A102' },
        outputJson: {
          id: 'A102',
          barang: 'Tas selempang',
          tagihan: 150217,
          status: 'menunggu_bukti',
        },
      },
      {
        step: 3,
        tool: 'cek_referensi_ganda',
        inputSummary: 'ref=TRX48190',
        resultSummary: 'Sudah dipakai pada pesanan A101',
        duration: '0,1 dtk',
        status: 'Temuan',
        inputJson: { referensi: 'TRX48190' },
        outputJson: { duplikat: true, pesanan_terkait: 'A101' },
      },
      {
        step: 4,
        tool: 'ambil_riwayat_pembeli',
        inputSummary: 'pembeli="Rina S."',
        resultSummary: '2 transaksi sebelumnya, 0 ditolak',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { pembeli: 'Rina S.' },
        outputJson: { transaksi_sebelumnya: 2, pernah_ditolak: 0 },
      },
      {
        step: 5,
        tool: 'minta_persetujuan',
        inputSummary: 'id=A102',
        resultSummary: 'Masuk antrean, rekomendasi Tanya pembeli',
        duration: '0,1 dtk',
        status: 'Menunggu',
        inputJson: {
          order_id: 'A102',
          rekomendasi: 'tanya_pembeli',
          alasan: 'Referensi transfer terdeteksi ganda dengan A101',
        },
        outputJson: { status_antrean: 'menunggu_pemilik' },
      },
    ],
  },
  A104: {
    receiptTime: '10:48',
    defaultOutcome: { label: 'Lunas otomatis', tone: 'ok' },
    steps: [
      {
        step: 1,
        tool: 'baca_bukti_gambar',
        inputSummary: 'file="bukti_a104.png"',
        resultSummary: 'Rp180.431 · 10:48 · SARI M. · TRX48244',
        duration: '1,4 dtk',
        status: 'Selesai',
        inputJson: { file: 'bukti_a104.png', order_id: 'A104' },
        outputJson: {
          nominal: 180431,
          waktu: '10:48',
          pengirim: 'SARI M.',
          referensi: 'TRX48244',
        },
      },
      {
        step: 2,
        tool: 'ambil_pesanan',
        inputSummary: 'id=A104',
        resultSummary: 'Totebag kanvas · tagihan Rp180.431',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { id: 'A104' },
        outputJson: {
          id: 'A104',
          barang: 'Totebag kanvas',
          tagihan: 180431,
          status: 'menunggu_bukti',
        },
      },
      {
        step: 3,
        tool: 'cari_mutasi',
        inputSummary: 'nominal=180431, jendela=2 jam',
        resultSummary: 'Cocok 1 mutasi masuk (10:47)',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { nominal: 180431, jendela_menit: 120 },
        outputJson: { ditemukan: true, waktu_mutasi: '10:47', nominal: 180431 },
      },
      {
        step: 4,
        tool: 'cek_referensi_ganda',
        inputSummary: 'ref=TRX48244',
        resultSummary: 'Belum pernah dipakai',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { referensi: 'TRX48244' },
        outputJson: { duplikat: false, pesanan_terkait: null },
      },
      {
        step: 5,
        tool: 'tandai_lunas',
        inputSummary: 'id=A104',
        resultSummary: 'Pesanan ditandai Lunas otomatis',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { order_id: 'A104', sumber: 'mutasi_bank' },
        outputJson: { status: 'lunas' },
      },
    ],
  },
  A101: {
    receiptTime: '09:41',
    defaultOutcome: { label: 'Lunas otomatis', tone: 'ok' },
    steps: [
      {
        step: 1,
        tool: 'baca_bukti_gambar',
        inputSummary: 'file="bukti_a101.png"',
        resultSummary: 'Rp85.112 · 09:41 · DEWI A. · TRX48190',
        duration: '1,3 dtk',
        status: 'Selesai',
        inputJson: { file: 'bukti_a101.png', order_id: 'A101' },
        outputJson: {
          nominal: 85112,
          waktu: '09:41',
          pengirim: 'DEWI A.',
          referensi: 'TRX48190',
        },
      },
      {
        step: 2,
        tool: 'ambil_pesanan',
        inputSummary: 'id=A101',
        resultSummary: 'Kaos polos · tagihan Rp85.112',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { id: 'A101' },
        outputJson: {
          id: 'A101',
          barang: 'Kaos polos',
          tagihan: 85112,
          status: 'menunggu_bukti',
        },
      },
      {
        step: 3,
        tool: 'cari_mutasi',
        inputSummary: 'nominal=85112, jendela=2 jam',
        resultSummary: 'Cocok 1 mutasi masuk (09:40)',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { nominal: 85112, jendela_menit: 120 },
        outputJson: { ditemukan: true, waktu_mutasi: '09:40', nominal: 85112 },
      },
      {
        step: 4,
        tool: 'cek_referensi_ganda',
        inputSummary: 'ref=TRX48190',
        resultSummary: 'Belum pernah dipakai saat itu',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { referensi: 'TRX48190' },
        outputJson: { duplikat: false, pesanan_terkait: null },
      },
      {
        step: 5,
        tool: 'tandai_lunas',
        inputSummary: 'id=A101',
        resultSummary: 'Pesanan ditandai Lunas otomatis',
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { order_id: 'A101', sumber: 'mutasi_bank' },
        outputJson: { status: 'lunas' },
      },
    ],
  },
};

function getOrderTrace(order) {
  if (!order) {
    return {
      receiptTime: '-',
      outcome: { label: 'Tidak ada', tone: 'idle' },
      steps: [],
    };
  }

  const preset = FALLBACK_TRACES[order.id];

  if (preset) {
    let outcome = preset.defaultOutcome;

    if (order.status === 'lunas' && preset.defaultOutcome.tone !== 'ok') {
      outcome = { label: 'Disetujui pemilik', tone: 'ok' };
    } else if (order.status === 'ditolak') {
      outcome = { label: 'Ditolak pemilik', tone: 'danger' };
    }

    return {
      receiptTime: order.proof?.time || preset.receiptTime,
      outcome,
      steps: preset.steps,
    };
  }

  if (order.status === 'menunggu_bukti' && !order.proof) {
    return {
      receiptTime: '-',
      outcome: { label: 'Menunggu bukti', tone: 'idle' },
      steps: [],
    };
  }

  const fallbackOutcome =
    order.status === 'lunas'
      ? { label: 'Lunas', tone: 'ok' }
      : order.status === 'ditolak'
        ? { label: 'Ditolak', tone: 'danger' }
        : { label: 'Menunggu pemilik', tone: 'warn' };

  return {
    receiptTime: order.proof?.time || '-',
    outcome: fallbackOutcome,
    steps: [
      {
        step: 1,
        tool: 'baca_bukti_gambar',
        inputSummary: `file="bukti_${order.id.toLowerCase()}.png"`,
        resultSummary: `${formatRupiah(order.totalAmount)} · ${order.buyerName}`,
        duration: '1,5 dtk',
        status: 'Selesai',
        inputJson: { order_id: order.id },
        outputJson: { nominal: order.totalAmount, pengirim: order.buyerName },
      },
      {
        step: 2,
        tool: 'ambil_pesanan',
        inputSummary: `id=${order.id}`,
        resultSummary: `${order.itemName} · tagihan ${formatRupiah(order.totalAmount)}`,
        duration: '0,1 dtk',
        status: 'Selesai',
        inputJson: { id: order.id },
        outputJson: {
          id: order.id,
          barang: order.itemName,
          tagihan: order.totalAmount,
        },
      },
    ],
  };
}

function AgentTrace({
  orders,
  selectedOrderId,
  onSelectOrder,
  onOpenApproval,
}) {
  const [expandedRow, setExpandedRow] = useState(null);
  const [exportedLabel, setExportedLabel] = useState('');

  const activeOrder =
    orders.find((order) => order.id === selectedOrderId) ||
    orders.find((order) => order.id === 'A103') ||
    orders[0] ||
    null;

  const trace = getOrderTrace(activeOrder);
  const activeExpandedStep =
    expandedRow && expandedRow.orderId === activeOrder?.id
      ? expandedRow.step
      : null;

  const handleToggleStep = (stepNumber) => {
    if (!activeOrder) return;
    setExpandedRow((prev) =>
      prev && prev.orderId === activeOrder.id && prev.step === stepNumber
        ? null
        : { orderId: activeOrder.id, step: stepNumber }
    );
  };

  const handleExportLog = () => {
    if (!activeOrder || trace.steps.length === 0) return;

    const payload = {
      dieksport_pada: new Date().toISOString(),
      pesanan: {
        id: activeOrder.id,
        pembeli: activeOrder.buyerName,
        barang: activeOrder.itemName,
        tagihan: activeOrder.totalAmount,
        status: activeOrder.status,
      },
      bukti_diterima: trace.receiptTime,
      hasil: trace.outcome.label,
      jumlah_langkah: trace.steps.length,
      catatan: 'Data dan durasi pada log ini merupakan contoh simulasi.',
      langkah: trace.steps.map((item) => ({
        langkah: item.step,
        tool: item.tool,
        input: item.inputJson,
        hasil_ringkas: item.resultSummary,
        output: item.outputJson,
        durasi: item.duration,
        status: item.status,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jejak-agen-${activeOrder.id.toLowerCase()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setExportedLabel('Log terunduh');
    setTimeout(() => setExportedLabel(''), 1800);
  };

  return (
    <div>
      {/* Header halaman */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-ink text-[40px] leading-none font-extrabold tracking-tight">
          Jejak langkah agen
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          {orders.length > 0 && (
            <label className="flex items-center gap-2 text-xs">
              <span className="sr-only">Pilih pesanan</span>
              <select
                value={activeOrder?.id || ''}
                onChange={(e) => {
                  onSelectOrder(e.target.value);
                  setExpandedRow(null);
                  setExportedLabel('');
                }}
                className="border-ink bg-paper text-ink focus:border-forest max-w-[230px] border-2 px-3 py-2.5 text-xs font-semibold focus:outline-none"
              >
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.id} · {order.itemName}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={handleExportLog}
            disabled={trace.steps.length === 0}
            className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
          >
            {exportedLabel || 'Ekspor log'}
          </button>
        </div>
      </header>

      {/* Strip ringkasan 4 kolom */}
      <section className="bg-paper border-ledge mt-7 grid grid-cols-2 border-b-[3px] lg:grid-cols-4">
        <div className="border-rule-dashed border-r border-b border-dashed px-5 py-4 lg:border-b-0">
          <p className="text-ink-muted text-xs">Pesanan</p>
          <p className="text-ink mt-1.5 text-[14px] font-bold">
            {activeOrder ? `${activeOrder.id} · ${activeOrder.itemName}` : '-'}
          </p>
        </div>

        <div className="border-rule-dashed border-b border-dashed px-5 py-4 lg:border-r lg:border-b-0">
          <p className="text-ink-muted text-xs">Bukti diterima</p>
          <p className="text-ink mt-1.5 text-[14px] font-bold tabular-nums">
            {trace.receiptTime}
          </p>
        </div>

        <div className="border-rule-dashed border-r border-dashed px-5 py-4">
          <p className="text-ink-muted text-xs">Langkah</p>
          <p className="text-ink mt-1.5 text-[14px] font-bold tabular-nums">
            {trace.steps.length === 0
              ? 'Belum berjalan'
              : `${trace.steps.length} panggilan tool`}
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="text-ink-muted text-xs">Hasil</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <span
              className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${
                OUTCOME_TONE_CLASS[trace.outcome.tone] ||
                OUTCOME_TONE_CLASS.idle
              }`}
            >
              {trace.outcome.label}
            </span>

            {activeOrder?.status === 'perlu_keputusan' && (
              <button
                type="button"
                onClick={() => onOpenApproval(activeOrder.id)}
                className="text-ink-muted hover:text-ink text-[11px] underline underline-offset-4"
              >
                Tinjau →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Tabel 6 kolom tool call */}
      <section className="bg-paper border-ledge mt-4 overflow-x-auto border-b-[3px]">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
              <th className="w-12 px-5 py-3 font-normal whitespace-nowrap">
                #
              </th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">Tool</th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">Input</th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">Hasil</th>
              <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                Durasi
              </th>
              <th className="px-5 py-3 font-normal whitespace-nowrap">
                Status
              </th>
            </tr>
          </thead>

          <tbody>
            {trace.steps.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-ink-muted px-5 py-10 text-center text-xs leading-relaxed"
                >
                  Agen belum menjalankan pemeriksaan untuk pesanan ini karena
                  bukti transfer belum diunggah pembeli.
                </td>
              </tr>
            ) : (
              trace.steps.flatMap((item) => {
                const isExpanded = activeExpandedStep === item.step;
                const rowKey = `${activeOrder.id}-${item.step}`;

                const rows = [
                  <tr
                    key={rowKey}
                    onClick={() => handleToggleStep(item.step)}
                    aria-expanded={isExpanded}
                    className={`border-rule cursor-pointer border-b transition-colors ${
                      isExpanded ? 'bg-paper-muted' : 'hover:bg-paper-muted/60'
                    }`}
                  >
                    <td className="text-ink-muted px-5 py-3.5 align-top whitespace-nowrap tabular-nums">
                      {item.step}
                    </td>
                    <td className="text-ink px-4 py-3.5 align-top font-bold whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span className="text-ink-muted text-[10px]">
                          {isExpanded ? '▾' : '▸'}
                        </span>
                        <span>{item.tool}</span>
                      </span>
                    </td>
                    <td className="text-ink-muted px-4 py-3.5 align-top text-xs">
                      {item.inputSummary}
                    </td>
                    <td className="text-ink px-4 py-3.5 align-top">
                      {item.resultSummary}
                    </td>
                    <td className="text-ink px-4 py-3.5 text-right align-top whitespace-nowrap tabular-nums">
                      {item.duration}
                    </td>
                    <td className="px-5 py-3.5 align-top whitespace-nowrap">
                      <span
                        className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${
                          STEP_STATUS_CLASS[item.status] ||
                          'border-status-idle text-status-idle'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>,
                ];

                if (isExpanded) {
                  rows.push(
                    <tr
                      key={`${rowKey}-json`}
                      className="border-rule bg-paper-muted border-b"
                    >
                      <td colSpan={6} className="px-5 pt-2 pb-5">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <p className="text-ink-muted mb-1.5 text-[11px] font-semibold">
                              Input JSON
                            </p>
                            <pre className="border-rule-dashed bg-paper text-ink overflow-x-auto border border-dashed p-3 text-xs leading-relaxed">
                              {JSON.stringify(item.inputJson, null, 2)}
                            </pre>
                          </div>

                          <div>
                            <p className="text-ink-muted mb-1.5 text-[11px] font-semibold">
                              Output JSON
                            </p>
                            <pre className="border-rule-dashed bg-paper text-ink overflow-x-auto border border-dashed p-3 text-xs leading-relaxed">
                              {JSON.stringify(item.outputJson, null, 2)}
                            </pre>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return rows;
              })
            )}
          </tbody>
        </table>
      </section>

      <p className="text-ink-muted mt-3 text-xs leading-relaxed">
        Setiap baris adalah satu panggilan tool oleh agen. Langkah berisiko
        berhenti di pemilik toko. Durasi pada layar ini hanya contoh. Klik baris
        mana saja untuk membuka detail JSON input dan output.
      </p>
    </div>
  );
}

export default AgentTrace;