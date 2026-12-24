import { useRef, useState } from 'react';
import { formatRupiah } from '../data/mockData';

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

function splitCsvLine(line, delimiter) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  cells.push(current.trim());
  return cells;
}

function parseAmount(rawValue) {
  if (!rawValue) return 0;
  let cleaned = String(rawValue)
    .replace(/rp/gi, '')
    .replace(/\s+/g, '')
    .trim();

  // Hapus desimal 2 digit (mis. 245318.00 atau 245.318,00)
  if (/[.,]\d{2}$/.test(cleaned)) {
    cleaned = cleaned.slice(0, -3);
  }

  const digits = cleaned.replace(/[^\d]/g, '');
  const numeric = Number(digits);
  return Number.isFinite(numeric) ? numeric : 0;
}

function parseMutationsCsv(text, existingMutations) {
  const normalized = text.replace(/^\uFEFF/, '').trim();
  if (!normalized) return { added: [], skipped: 0, error: 'File CSV kosong.' };

  const lines = normalized
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { added: [], skipped: 0, error: 'Tidak ada baris data di file.' };
  }

  const firstLine = lines[0];
  const delimiter =
    (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length
      ? ';'
      : ',';

  const firstCells = splitCsvLine(firstLine, delimiter).map((cell) =>
    cell.toLowerCase()
  );
  const hasHeader = firstCells.some((cell) =>
    /(tanggal|tgl|waktu|jam|pengirim|nominal|jumlah|kredit|ref)/.test(cell)
  );

  const findIndex = (pattern, fallback) => {
    const idx = firstCells.findIndex((cell) => pattern.test(cell));
    return idx >= 0 ? idx : fallback;
  };

  const colMap = hasHeader
    ? {
        date: findIndex(/^(tanggal|tgl)/, 0),
        time: findIndex(/^(jam|waktu)/, 1),
        sender: findIndex(/(pengirim|nama)/, 2),
        amount: findIndex(/(nominal|jumlah|kredit|amount)/, 3),
        reference: findIndex(/(ref|referensi|kode)/, 4),
        note: findIndex(/(ket|keterangan|catatan|berita)/, 5),
      }
    : {
        date: 0,
        time: 1,
        sender: 2,
        amount: 3,
        reference: 4,
        note: 5,
      };

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const seenKeys = new Set(
    existingMutations.map((item) =>
      item.reference && item.reference !== '-'
        ? `ref:${item.reference.toUpperCase()}:${item.amount}`
        : `tx:${item.time}:${item.sender.toUpperCase()}:${item.amount}`
    )
  );

  const today = new Date().toISOString().slice(0, 10);
  const added = [];
  let skipped = 0;

  dataLines.forEach((line, index) => {
    const cells = splitCsvLine(line, delimiter);
    const amount = parseAmount(cells[colMap.amount]);

    if (amount <= 0) {
      skipped += 1;
      return;
    }

    const sender = (cells[colMap.sender] || 'TANPA NAMA').toUpperCase();
    const reference = (cells[colMap.reference] || '-').toUpperCase();
    const rawTime = cells[colMap.time] || '12:00';
    const time = /^\d{1,2}:\d{2}/.test(rawTime) ? rawTime.slice(0, 5) : rawTime;
    const date = cells[colMap.date] || today;
    const note = cells[colMap.note] || `Impor CSV ${sender}`;

    const dedupeKey =
      reference !== '-'
        ? `ref:${reference}:${amount}`
        : `tx:${time}:${sender}:${amount}`;

    if (seenKeys.has(dedupeKey)) {
      skipped += 1;
      return;
    }

    seenKeys.add(dedupeKey);
    added.push({
      id: `MUT-CSV-${Date.now()}-${index}`,
      date,
      time,
      sender,
      amount,
      reference,
      note,
      matchedOrderId: null,
    });
  });

  return { added, skipped, error: '' };
}

function getCurrentTimeShort() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function BankMutations({
  mutations,
  orders,
  onImportMutations,
  onMatchMutation,
  onOpenTrace,
}) {
  const fileInputRef = useRef(null);
  const [activeFilter, setActiveFilter] = useState('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState(null);

  const matchedCount = mutations.filter((item) => item.matchedOrderId).length;
  const unmatchedCount = mutations.length - matchedCount;
  const totalIncoming = mutations.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const filterTabs = [
    { id: 'semua', label: 'Semua', count: mutations.length },
    { id: 'belum_cocok', label: 'Belum cocok', count: unmatchedCount },
    { id: 'cocok', label: 'Cocok', count: matchedCount },
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredMutations = mutations.filter((item) => {
    const matchesTab =
      activeFilter === 'semua'
        ? true
        : activeFilter === 'cocok'
          ? Boolean(item.matchedOrderId)
          : !item.matchedOrderId;

    if (!matchesTab) return false;
    if (!normalizedQuery) return true;

    return (
      item.sender.toLowerCase().includes(normalizedQuery) ||
      item.reference.toLowerCase().includes(normalizedQuery) ||
      String(item.amount).includes(normalizedQuery) ||
      (item.matchedOrderId || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const findCandidateOrder = (amount) =>
    orders.find(
      (order) =>
        (order.status === 'menunggu_bukti' ||
          order.status === 'perlu_keputusan') &&
        Number(order.totalAmount) === Number(amount)
    ) || null;

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const result = parseMutationsCsv(content, mutations);

      if (result.error) {
        setFeedback({ tone: 'danger', text: result.error });
        return;
      }

      if (result.added.length === 0) {
        setFeedback({
          tone: 'warn',
          text: `Tidak ada mutasi baru dari ${file.name} (${result.skipped} baris dilewati atau duplikat).`,
        });
        return;
      }

      onImportMutations(result.added);
      setFeedback({
        tone: 'ok',
        text: `${result.added.length} mutasi baru diimpor dari ${file.name}${
          result.skipped > 0 ? ` (${result.skipped} baris dilewati)` : ''
        }.`,
      });
    };
    reader.onerror = () => {
      setFeedback({ tone: 'danger', text: 'Gagal membaca file CSV.' });
    };
    reader.readAsText(file);
  };

  const buildSampleRows = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = getCurrentTimeShort();
    const pendingOrder = orders.find(
      (order) =>
        order.status === 'menunggu_bukti' || order.status === 'perlu_keputusan'
    );

    const rows = [];
    if (pendingOrder) {
      rows.push({
        date: today,
        time: nowTime,
        sender: pendingOrder.buyerName.toUpperCase(),
        amount: pendingOrder.totalAmount,
        reference: `TRX${pendingOrder.id.replace(/\D/g, '')}99`,
        note: `BI-FAST CR ${pendingOrder.totalAmount} ${pendingOrder.buyerName.toUpperCase()}`,
      });
    }

    rows.push({
      date: today,
      time: nowTime,
      sender: 'TARI P.',
      amount: 99214,
      reference: 'TRX48299',
      note: 'TRSF E-BANKING CR 99214 TARI P',
    });

    return rows;
  };

  const handleDownloadSampleCsv = () => {
    const header = 'tanggal,jam,pengirim,nominal,referensi,keterangan';
    const body = buildSampleRows()
      .map(
        (row) =>
          `${row.date},${row.time},"${row.sender}",${row.amount},${row.reference},"${row.note}"`
      )
      .join('\n');

    const blob = new Blob([`${header}\n${body}\n`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'contoh-mutasi-cekbayar.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setFeedback({
      tone: 'ok',
      text: 'Contoh file CSV diunduh. Silakan unggah lewat tombol Impor CSV untuk uji coba.',
    });
  };

  const handleLoadSimulation = () => {
    const sampleText = [
      'tanggal,jam,pengirim,nominal,referensi,keterangan',
      ...buildSampleRows().map(
        (row) =>
          `${row.date},${row.time},"${row.sender}",${row.amount},${row.reference},"${row.note}"`
      ),
    ].join('\n');

    const result = parseMutationsCsv(sampleText, mutations);
    if (result.added.length === 0) {
      setFeedback({
        tone: 'warn',
        text: 'Mutasi simulasi sudah ada di daftar saat ini.',
      });
      return;
    }

    onImportMutations(result.added);
    setFeedback({
      tone: 'ok',
      text: `${result.added.length} mutasi contoh ditambahkan (simulasi).`,
    });
  };

  const feedbackStyle =
    feedback?.tone === 'danger'
      ? 'border-status-danger bg-[#fdf4f3] text-[#9f2323]'
      : feedback?.tone === 'warn'
        ? 'border-status-warn bg-[#fef9ec] text-[#92400e]'
        : 'border-status-ok bg-[#f0fdf4] text-[#166534]';

  return (
    <div>
      {/* Header halaman */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-ink text-[40px] leading-none font-extrabold tracking-tight">
          Mutasi bank
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors"
          >
            Unduh contoh CSV
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors"
          >
            Impor CSV
          </button>
        </div>
      </header>

      {/* Strip ringkasan 4 kolom */}
      <section className="bg-paper border-ledge mt-7 grid grid-cols-2 border-b-[3px] lg:grid-cols-4">
        <div className="border-rule-dashed border-r border-b border-dashed px-5 py-4 lg:border-b-0">
          <p className="text-ink-muted text-xs">Total mutasi</p>
          <p className="font-display text-ink mt-1 text-[30px] leading-none font-extrabold tabular-nums">
            {mutations.length}
          </p>
        </div>

        <div className="border-rule-dashed border-b border-dashed px-5 py-4 lg:border-r lg:border-b-0">
          <p className="text-ink-muted text-xs">Sudah cocok</p>
          <p className="font-display text-status-ok mt-1 text-[30px] leading-none font-extrabold tabular-nums">
            {matchedCount}
          </p>
        </div>

        <div className="border-rule-dashed border-r border-dashed px-5 py-4">
          <p className="text-ink-muted text-xs">Belum cocok</p>
          <p className="font-display text-status-warn mt-1 text-[30px] leading-none font-extrabold tabular-nums">
            {unmatchedCount}
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="text-ink-muted text-xs">Total dana masuk</p>
          <p className="font-display text-ink mt-1 text-[30px] leading-none font-extrabold tabular-nums">
            {formatRupiah(totalIncoming)}
          </p>
        </div>
      </section>

      {/* Baris simulasi cepat */}
      <div className="border-rule-dashed bg-paper-muted mt-4 flex flex-wrap items-center justify-between gap-3 border border-dashed px-4 py-3 text-xs">
        <span className="text-ink-muted">
          Format CSV: <strong className="text-ink">tanggal, jam, pengirim, nominal, referensi, keterangan</strong>
        </span>
        <button
          type="button"
          onClick={handleLoadSimulation}
          className="text-forest font-semibold underline underline-offset-4 hover:opacity-80"
        >
          Muat mutasi contoh (simulasi)
        </button>
      </div>

      {feedback && (
        <div
          className={`mt-4 flex items-center justify-between gap-4 border-[1.5px] border-dashed px-4 py-3 text-xs ${feedbackStyle}`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-base leading-none font-bold"
            aria-label="Tutup pesan"
          >
            ×
          </button>
        </div>
      )}

      {/* Tab filter & pencarian */}
      <div className="border-rule-dashed mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-dashed">
        <div
          className="flex items-center gap-6 overflow-x-auto"
          role="tablist"
          aria-label="Filter status mutasi"
        >
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(tab.id)}
                className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 text-[13px] transition-colors ${
                  isActive
                    ? 'border-forest text-ink font-semibold'
                    : 'text-ink-muted hover:text-ink border-transparent'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-ink bg-[#d5e0da] px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <label className="pb-2">
          <span className="sr-only">Cari mutasi</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pengirim / ref / nominal"
            className="border-ink bg-paper text-ink focus:border-forest w-60 max-w-full border px-3 py-1.5 text-xs focus:outline-none"
          />
        </label>
      </div>

      {/* Tabel 6 kolom mutasi */}
      <section className="bg-paper border-ledge mt-4 overflow-x-auto border-b-[3px]">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
              <th className="px-5 py-3 font-normal whitespace-nowrap">Waktu</th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">
                Pengirim
              </th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">
                Referensi
              </th>
              <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                Nominal
              </th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">Status</th>
              <th className="px-5 py-3 text-right font-normal whitespace-nowrap">
                Pesanan
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredMutations.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-ink-muted px-5 py-8 text-center text-xs"
                >
                  Tidak ada mutasi yang sesuai dengan filter ini.
                </td>
              </tr>
            ) : (
              filteredMutations.map((mutation) => {
                const { prefix, unique } = splitRupiahParts(mutation.amount);
                const candidateOrder = !mutation.matchedOrderId
                  ? findCandidateOrder(mutation.amount)
                  : null;

                return (
                  <tr
                    key={mutation.id}
                    className="border-rule hover:bg-paper-muted/60 border-b transition-colors last:border-b-0"
                  >
                    <td className="text-ink px-5 py-3.5 align-top whitespace-nowrap tabular-nums">
                      <div>{mutation.time}</div>
                      <div className="text-ink-muted text-[11px]">
                        {mutation.date}
                      </div>
                    </td>
                    <td className="text-ink px-4 py-3.5 align-top">
                      <div className="font-bold whitespace-nowrap">
                        {mutation.sender}
                      </div>
                      <div className="text-ink-muted text-[11px]">
                        {mutation.note}
                      </div>
                    </td>
                    <td className="text-ink-muted px-4 py-3.5 align-top text-xs whitespace-nowrap tabular-nums">
                      {mutation.reference}
                    </td>
                    <td className="text-ink px-4 py-3.5 text-right align-top whitespace-nowrap tabular-nums">
                      <span>{prefix}</span>
                      <span className="bg-highlight text-ink px-0.5 font-semibold">
                        {unique}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      {mutation.matchedOrderId ? (
                        <span className="border-status-ok text-status-ok inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold">
                          Cocok
                        </span>
                      ) : candidateOrder ? (
                        <span className="border-status-info text-status-info inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold">
                          Siap dicocokkan
                        </span>
                      ) : (
                        <span className="border-status-idle text-status-idle inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold">
                          Belum cocok
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right align-top whitespace-nowrap">
                      {mutation.matchedOrderId ? (
                        <button
                          type="button"
                          onClick={() => onOpenTrace(mutation.matchedOrderId)}
                          className="text-ink font-semibold underline underline-offset-4 hover:opacity-75"
                        >
                          {mutation.matchedOrderId}
                        </button>
                      ) : candidateOrder ? (
                        <button
                          type="button"
                          onClick={() =>
                            onMatchMutation(mutation.id, candidateOrder.id)
                          }
                          className="border-forest bg-forest font-display text-paper hover:bg-forest-hover border px-3 py-1 text-sm leading-none font-bold transition-colors"
                        >
                          Cocokkan {candidateOrder.id}
                        </button>
                      ) : (
                        <span className="text-ink-muted text-xs">-</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      <p className="text-ink-muted mt-3 text-xs leading-relaxed">
        Mutasi bank adalah penentu utama verifikasi pembayaran; bukti gambar
        hanya pendukung. Tiga digit terakhir nominal ditandai kuning untuk
        memudahkan pencocokan kode unik. Semua data awal bersifat sintetis.
      </p>
    </div>
  );
}

export default BankMutations;