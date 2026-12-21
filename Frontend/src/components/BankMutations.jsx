import { useState } from 'react';
import { formatRupiah } from '../data/mockData';
import './BankMutations.css';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentTime() {
  return new Date()
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    .replace('.', ':');
}

function parseCsvLine(line, delimiter) {
  const result = [];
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
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  result.push(current.trim());
  return result;
}

function generateMutationId(existingList, offset = 0) {
  const maxNum = existingList.reduce((max, item) => {
    const match = /^MUT-\d{4}-(\d+)$/.exec(item.id);
    if (!match) return max;
    return Math.max(max, Number(match[1]));
  }, 0);

  return `MUT-2026-${String(maxNum + 1 + offset).padStart(3, '0')}`;
}

function BankMutations({ mutations, onAddMutations }) {
  const [amountInput, setAmountInput] = useState('');
  const [senderInput, setSenderInput] = useState('');
  const [timeInput, setTimeInput] = useState(getCurrentTime);
  const [noteInput, setNoteInput] = useState('');
  const [formError, setFormError] = useState('');
  const [importStatus, setImportStatus] = useState(null);

  const matchedCount = mutations.filter((item) => item.matchedOrderId).length;
  const totalIncoming = mutations.reduce((sum, item) => sum + item.amount, 0);

  const handleDownloadSampleCsv = () => {
    const today = getTodayIso();
    const csvContent = [
      'tanggal,jam,nominal,pengirim,keterangan',
      `${today},11:05,245318,BUDI K.,Transfer Dompet kulit A105`,
      `${today},11:12,120500,TITAN P.,Transfer masuk sintetis`,
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'contoh_mutasi_cekbayar.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const rawText = typeof reader.result === 'string' ? reader.result : '';
      const cleanText = rawText.replace(/^\uFEFF/, '');
      const lines = cleanText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      if (lines.length === 0) {
        setImportStatus({
          type: 'error',
          text: 'File CSV kosong atau tidak memiliki baris data.',
        });
        return;
      }

      const commaCount = (lines[0].match(/,/g) || []).length;
      const semiCount = (lines[0].match(/;/g) || []).length;
      const delimiter = semiCount > commaCount ? ';' : ',';

      const firstCols = parseCsvLine(lines[0], delimiter);
      const firstRowText = firstCols.join(' ').toLowerCase();
      const hasHeader =
        firstRowText.includes('nominal') ||
        firstRowText.includes('tanggal') ||
        firstRowText.includes('pengirim');

      const dataLines = hasHeader ? lines.slice(1) : lines;
      const newItems = [];
      let skipped = 0;

      dataLines.forEach((line) => {
        const cols = parseCsvLine(line, delimiter);
        const rawAmount = (cols[2] || '').replace(/[^\d]/g, '');
        const parsedAmount = Number(rawAmount);

        if (!parsedAmount || parsedAmount <= 0) {
          skipped += 1;
          return;
        }

        newItems.push({
          id: generateMutationId(mutations, newItems.length),
          date: cols[0] || getTodayIso(),
          time: cols[1] || getCurrentTime(),
          amount: parsedAmount,
          sender: (cols[3] || 'TANPA NAMA').toUpperCase(),
          note: cols[4] || 'Impor CSV',
          source: 'Impor CSV',
          matchedOrderId: null,
        });
      });

      if (newItems.length === 0) {
        setImportStatus({
          type: 'error',
          text: 'Tidak ada baris valid. Pastikan urutan kolom: tanggal,jam,nominal,pengirim,keterangan.',
        });
        return;
      }

      onAddMutations(newItems);
      setImportStatus({
        type: 'success',
        text: `${newItems.length} mutasi berhasil diimpor dari ${file.name}${skipped > 0 ? ` (${skipped} baris dilewati)` : ''}.`,
      });
    };

    reader.readAsText(file);
  };

  const handleManualSubmit = (event) => {
    event.preventDefault();
    const numericAmount = Number(amountInput.replace(/[^\d]/g, ''));

    if (!numericAmount || numericAmount <= 0) {
      setFormError('Masukkan nominal mutasi yang valid.');
      return;
    }

    if (!senderInput.trim()) {
      setFormError('Masukkan nama pengirim.');
      return;
    }

    const newMutation = {
      id: generateMutationId(mutations),
      date: getTodayIso(),
      time: timeInput || getCurrentTime(),
      amount: numericAmount,
      sender: senderInput.trim().toUpperCase(),
      note: noteInput.trim() || 'Simulasi mutasi masuk',
      source: 'Simulator',
      matchedOrderId: null,
    };

    onAddMutations([newMutation]);
    setAmountInput('');
    setSenderInput('');
    setNoteInput('');
    setFormError('');
    setImportStatus({
      type: 'success',
      text: `Mutasi ${newMutation.id} sebesar ${formatRupiah(newMutation.amount)} ditambahkan (simulator).`,
    });
  };

  return (
    <>
      <header className="page-header">
        <h1>Mutasi bank</h1>
        <p>
          Impor CSV atau tambahkan mutasi masuk sintetis sebagai acuan utama
          pencocokan agen.
        </p>
      </header>

      <section className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total mutasi masuk</span>
          <strong className="kpi-value">{mutations.length}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Sudah cocok ke pesanan</span>
          <strong className="kpi-value kpi-success">{matchedCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total nominal masuk</span>
          <strong className="kpi-value mutasi-kpi-money">
            {formatRupiah(totalIncoming)}
          </strong>
        </div>
      </section>

      {importStatus && (
        <div className={`mutasi-feedback ${importStatus.type}`}>
          <span>{importStatus.text}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setImportStatus(null)}
            aria-label="Tutup pesan"
          >
            ×
          </button>
        </div>
      )}

      <div className="mutasi-tools-grid">
        {/* Panel impor CSV */}
        <section className="mutasi-card">
          <h2>Impor mutasi CSV</h2>
          <p className="mutasi-desc">
            Format kolom: <code>tanggal,jam,nominal,pengirim,keterangan</code>{' '}
            (pemisah koma atau titik koma).
          </p>

          <div className="mutasi-csv-actions">
            <label className="btn-primary mutasi-upload-label">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
              />
              Pilih file CSV
            </label>

            <button
              type="button"
              className="btn-outline"
              onClick={handleDownloadSampleCsv}
            >
              Unduh contoh CSV
            </button>
          </div>

          <p className="mutasi-hint">
            File contoh berisi mutasi sintetis Rp245.318 (cocok untuk menguji
            pesanan A105). Data tetap di browser selama belum terhubung ke
            backend Go.
          </p>
        </section>

        {/* Panel simulator mutasi */}
        <section className="mutasi-card">
          <h2>Simulator tambah mutasi</h2>
          <p className="mutasi-desc">
            Tambahkan mutasi masuk satuan untuk skenario demo juri sebelum bukti
            dikirim pembeli.
          </p>

          <form className="mutasi-form" onSubmit={handleManualSubmit}>
            <div className="mutasi-form-row">
              <label className="mutasi-field">
                <span>Nominal (Rp)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="mis. 245318"
                  value={amountInput}
                  onChange={(event) => setAmountInput(event.target.value)}
                />
              </label>

              <label className="mutasi-field mutasi-field-time">
                <span>Jam</span>
                <input
                  type="text"
                  placeholder="10:30"
                  value={timeInput}
                  onChange={(event) => setTimeInput(event.target.value)}
                />
              </label>
            </div>

            <label className="mutasi-field">
              <span>Pengirim</span>
              <input
                type="text"
                placeholder="mis. BUDI K."
                value={senderInput}
                onChange={(event) => setSenderInput(event.target.value)}
              />
            </label>

            <label className="mutasi-field">
              <span>Keterangan (opsional)</span>
              <input
                type="text"
                placeholder="mis. Transfer Dompet kulit A105"
                value={noteInput}
                onChange={(event) => setNoteInput(event.target.value)}
              />
            </label>

            {formError && <p className="mutasi-form-error">{formError}</p>}

            <div className="mutasi-form-actions">
              <button type="submit" className="btn-primary">
                Tambah mutasi
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Tabel daftar mutasi */}
      <section className="panel">
        <div className="table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>ID Mutasi</th>
                <th>Waktu</th>
                <th>Pengirim</th>
                <th>Nominal</th>
                <th>Keterangan</th>
                <th>Sumber</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {mutations.map((item) => (
                <tr key={item.id}>
                  <td className="cell-id mutasi-mono">{item.id}</td>
                  <td>
                    {item.date} · {item.time}
                  </td>
                  <td>{item.sender}</td>
                  <td className="cell-amount">{formatRupiah(item.amount)}</td>
                  <td className="mutasi-note-cell">{item.note}</td>
                  <td>
                    <span className="status-badge badge-neutral">
                      {item.source}
                    </span>
                  </td>
                  <td>
                    {item.matchedOrderId ? (
                      <span className="status-badge badge-success">
                        Cocok: {item.matchedOrderId}
                      </span>
                    ) : (
                      <span className="status-badge badge-neutral">
                        Belum dicocokkan
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="footnote">
        Koneksi otomatis ke rekening bank sungguhan belum dikerjakan pada tahap
        MVP. Semua data mutasi di layar ini bersifat sintetis.
      </p>
    </>
  );
}

export default BankMutations;