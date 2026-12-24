import { useEffect, useRef, useState } from 'react';

const OUTCOME_BADGE_CLASS = {
  Setujui: 'border-status-ok text-status-ok',
  Tolak: 'border-status-danger text-status-danger',
  'Tanya pembeli': 'border-status-warn text-status-warn',
};

const DEFAULT_EVALUATION = {
  source: 'contoh',
  sourceLabel: 'Data contoh',
  note: 'Angka di layar ini hanya contoh tampilan. Isi dengan hasil uji sungguhan dari set uji 100 kasus sintetis.',
  positiveClassNote:
    'Saat hasil uji asli dimuat, cantumkan definisi kelas positif untuk Presisi dan Recall (misalnya kasus bermasalah yang wajib Tolak atau Tanya pembeli).',
  precision: 96,
  recall: 92,
  totalCases: 100,
  avgLatencySec: 2.1,
  lastRunAt: '-',
  categories: [
    { name: 'Bukti asli', count: 40, correct: 38, wrong: 2 },
    { name: 'Bukti editan', count: 20, correct: 18, wrong: 2 },
    { name: 'Referensi ganda', count: 15, correct: 15, wrong: 0 },
    { name: 'Kurang atau lebih bayar', count: 10, correct: 9, wrong: 1 },
    { name: 'QRIS statis', count: 10, correct: 9, wrong: 1 },
    { name: 'Kasus ambigu', count: 5, correct: 4, wrong: 1 },
  ],
  failures: [
    {
      id: 'E-14',
      expected: 'Tolak',
      predicted: 'Setujui',
      reason: 'Nominal terbaca keliru pada bukti buram',
    },
    {
      id: 'K-03',
      expected: 'Tanya pembeli',
      predicted: 'Setujui',
      reason: 'Selisih kecil dianggap sama dengan tagihan',
    },
    {
      id: 'Q-07',
      expected: 'Setujui',
      predicted: 'Tolak',
      reason: 'Nama pengirim QRIS tidak terbaca',
    },
  ],
};

function formatPercent(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? `${Math.round(numeric)}%` : '-';
}

function formatLatency(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric)
    ? `${numeric.toFixed(1).replace('.', ',')} dtk`
    : '-';
}

function getCurrentTimeShort() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseImportedEvaluation(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.categories)) {
    return {
      error:
        'Struktur JSON tidak valid. Wajib memiliki array "categories" (name, count, correct, wrong).',
    };
  }

  const categories = raw.categories.map((row) => ({
    name: String(row.name || 'Tanpa kategori'),
    count: Math.max(0, Number(row.count) || 0),
    correct: Math.max(0, Number(row.correct) || 0),
    wrong: Math.max(0, Number(row.wrong) || 0),
  }));

  if (categories.length === 0) {
    return { error: 'Daftar "categories" di file JSON kosong.' };
  }

  const sumCases = categories.reduce((sum, row) => sum + row.count, 0);
  const failures = Array.isArray(raw.failures)
    ? raw.failures.map((item, idx) => ({
        id: String(item.id || `F-${idx + 1}`),
        expected: String(item.expected || 'Tolak'),
        predicted: String(item.predicted || 'Setujui'),
        reason: String(item.reason || '-'),
      }))
    : [];

  return {
    data: {
      source: 'impor',
      sourceLabel: 'Hasil impor',
      note:
        raw.note ||
        `Dimuat dari file JSON hasil uji (${sumCases} kasus sintetis).`,
      positiveClassNote:
        raw.positiveClassNote ||
        DEFAULT_EVALUATION.positiveClassNote,
      precision: Number.isFinite(Number(raw.precision))
        ? Number(raw.precision)
        : 0,
      recall: Number.isFinite(Number(raw.recall)) ? Number(raw.recall) : 0,
      totalCases: Number.isFinite(Number(raw.totalCases))
        ? Number(raw.totalCases)
        : sumCases,
      avgLatencySec: Number.isFinite(Number(raw.avgLatencySec))
        ? Number(raw.avgLatencySec)
        : 0,
      lastRunAt: getCurrentTimeShort(),
      categories,
      failures,
    },
  };
}

function EvaluationPage() {
  const fileInputRef = useRef(null);
  const timerRef = useRef(null);
  const [evaluation, setEvaluation] = useState(DEFAULT_EVALUATION);
  const [isRunning, setIsRunning] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const totalCategoryCases = evaluation.categories.reduce(
    (sum, row) => sum + row.count,
    0
  );
  const totalCorrect = evaluation.categories.reduce(
    (sum, row) => sum + row.correct,
    0
  );
  const totalWrong = evaluation.categories.reduce(
    (sum, row) => sum + row.wrong,
    0
  );
  const overallAccuracy =
    totalCategoryCases > 0 ? (totalCorrect / totalCategoryCases) * 100 : 0;

  const handleRerun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setFeedback(null);

    timerRef.current = setTimeout(() => {
      const completedAt = getCurrentTimeShort();
      setEvaluation((prev) => ({ ...prev, lastRunAt: completedAt }));
      setIsRunning(false);
      setFeedback({
        tone: evaluation.source === 'impor' ? 'ok' : 'warn',
        text:
          evaluation.source === 'impor'
            ? `Hasil uji impor dimuat ulang pada pukul ${completedAt} (simulasi tanpa panggilan ulang ke model AI).`
            : `Set uji contoh diputar ulang pada pukul ${completedAt} (simulasi). Sambungkan file JSON hasil uji asli atau endpoint backend untuk angka aktual.`,
      });
    }, 900);
  };

  const handleImportFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const result = parseImportedEvaluation(parsed);

        if (result.error) {
          setFeedback({ tone: 'danger', text: result.error });
          return;
        }

        setEvaluation(result.data);
        setFeedback({
          tone: 'ok',
          text: `Berhasil memuat ${result.data.totalCases} kasus uji dari ${file.name}.`,
        });
      } catch {
        setFeedback({
          tone: 'danger',
          text: `File ${file.name} bukan JSON yang valid.`,
        });
      }
    };
    reader.onerror = () => {
      setFeedback({ tone: 'danger', text: 'Gagal membaca file JSON.' });
    };
    reader.readAsText(file);
  };

  const feedbackStyle =
    feedback?.tone === 'danger'
      ? 'border-status-danger bg-[#fdf4f3] text-[#9f2323]'
      : feedback?.tone === 'ok'
        ? 'border-status-ok bg-[#f0fdf4] text-[#166534]'
        : 'border-status-warn bg-[#fef9ec] text-[#92400e]';

  return (
    <div>
      {/* Header halaman */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-ink text-[40px] leading-none font-extrabold tracking-tight">
          Evaluasi agen
        </h1>

        <button
          type="button"
          disabled={isRunning}
          onClick={handleRerun}
          className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isRunning ? 'Menjalankan uji...' : 'Jalankan ulang set uji'}
        </button>
      </header>

      {/* Banner keterangan sumber data */}
      <div className="bg-paper border-ledge mt-6 flex flex-wrap items-center justify-between gap-3 border-b-[3px] px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-block shrink-0 border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${
              evaluation.source === 'impor'
                ? 'border-status-ok text-status-ok'
                : 'border-ink text-ink'
            }`}
          >
            {evaluation.sourceLabel}
          </span>
          <span className="text-ink-muted leading-relaxed">
            {evaluation.note}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-forest font-semibold underline underline-offset-4 hover:opacity-80"
          >
            Impor JSON hasil uji
          </button>
          {evaluation.source === 'impor' && (
            <button
              type="button"
              onClick={() => {
                setEvaluation(DEFAULT_EVALUATION);
                setFeedback(null);
              }}
              className="text-ink-muted hover:text-ink underline underline-offset-4"
            >
              Reset contoh
            </button>
          )}
        </div>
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
            aria-label="Tutup pemberitahuan"
          >
            ×
          </button>
        </div>
      )}

      {/* Strip 4 metrik KPI */}
      <section className="bg-paper border-ledge mt-5 grid grid-cols-2 border-b-[3px] lg:grid-cols-4">
        <div className="border-rule-dashed border-r border-b border-dashed px-5 py-4 lg:border-b-0">
          <p className="text-ink-muted text-xs">Presisi</p>
          <p className="font-display text-ink mt-1.5 text-[42px] leading-none font-extrabold tracking-tight tabular-nums">
            {formatPercent(evaluation.precision)}
          </p>
        </div>

        <div className="border-rule-dashed border-b border-dashed px-5 py-4 lg:border-r lg:border-b-0">
          <p className="text-ink-muted text-xs">Recall</p>
          <p className="font-display text-ink mt-1.5 text-[42px] leading-none font-extrabold tracking-tight tabular-nums">
            {formatPercent(evaluation.recall)}
          </p>
        </div>

        <div className="border-rule-dashed border-r border-dashed px-5 py-4">
          <p className="text-ink-muted text-xs">Kasus uji</p>
          <p className="font-display text-ink mt-1.5 text-[42px] leading-none font-extrabold tracking-tight tabular-nums">
            {evaluation.totalCases}
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="text-ink-muted text-xs">Rata-rata waktu per bukti</p>
          <p className="font-display text-ink mt-1.5 text-[42px] leading-none font-extrabold tracking-tight tabular-nums">
            {formatLatency(evaluation.avgLatencySec)}
          </p>
        </div>
      </section>

      <p className="text-ink-muted mt-2.5 text-[11px] leading-relaxed">
        {evaluation.positiveClassNote}
        {evaluation.lastRunAt !== '-' && (
          <span> · Pemutaran terakhir: {evaluation.lastRunAt}</span>
        )}
      </p>

      {/* Tabel hasil per kategori */}
      <section className="mt-7">
        <h2 className="font-display text-ink text-[26px] leading-none font-extrabold tracking-tight">
          Hasil per kategori
        </h2>

        <div className="bg-paper border-ledge mt-3 overflow-x-auto border-b-[3px]">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
                <th className="px-5 py-3 font-normal whitespace-nowrap">
                  Kategori
                </th>
                <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                  Jumlah
                </th>
                <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                  Benar
                </th>
                <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                  Salah
                </th>
                <th className="px-5 py-3 text-right font-normal whitespace-nowrap">
                  Akurasi
                </th>
              </tr>
            </thead>

            <tbody>
              {evaluation.categories.map((row) => {
                const accuracy =
                  row.count > 0 ? (row.correct / row.count) * 100 : 0;

                return (
                  <tr
                    key={row.name}
                    className="border-rule hover:bg-paper-muted/60 border-b transition-colors last:border-b-0"
                  >
                    <td className="text-ink px-5 py-3.5 whitespace-nowrap">
                      {row.name}
                    </td>
                    <td className="text-ink px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                      {row.count}
                    </td>
                    <td className="text-ink px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                      {row.correct}
                    </td>
                    <td className="text-ink px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                      {row.wrong}
                    </td>
                    <td className="text-ink px-5 py-3.5 text-right font-bold whitespace-nowrap tabular-nums">
                      {formatPercent(accuracy)}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot>
              <tr className="bg-paper-muted border-rule-dashed text-ink border-t border-dashed font-bold">
                <td className="px-5 py-3 whitespace-nowrap">Total</td>
                <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                  {totalCategoryCases}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                  {totalCorrect}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                  {totalWrong}
                </td>
                <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums">
                  {formatPercent(overallAccuracy)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Tabel kegagalan terbaru */}
      <section className="mt-7">
        <h2 className="font-display text-ink text-[26px] leading-none font-extrabold tracking-tight">
          Kegagalan terbaru
        </h2>

        <div className="bg-paper border-ledge mt-3 overflow-x-auto border-b-[3px]">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
                <th className="w-24 px-5 py-3 font-normal whitespace-nowrap">
                  ID
                </th>
                <th className="w-40 px-4 py-3 font-normal whitespace-nowrap">
                  Seharusnya
                </th>
                <th className="w-40 px-4 py-3 font-normal whitespace-nowrap">
                  Prediksi agen
                </th>
                <th className="px-5 py-3 font-normal whitespace-nowrap">
                  Penyebab
                </th>
              </tr>
            </thead>

            <tbody>
              {evaluation.failures.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="text-ink-muted px-5 py-8 text-center text-xs"
                  >
                    Tidak ada kasus gagal pada hasil uji ini.
                  </td>
                </tr>
              ) : (
                evaluation.failures.map((item) => (
                  <tr
                    key={item.id}
                    className="border-rule hover:bg-paper-muted/60 border-b transition-colors last:border-b-0"
                  >
                    <td className="text-ink px-5 py-3.5 font-bold whitespace-nowrap tabular-nums">
                      {item.id}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${
                          OUTCOME_BADGE_CLASS[item.expected] ||
                          'border-status-idle text-status-idle'
                        }`}
                      >
                        {item.expected}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${
                          OUTCOME_BADGE_CLASS[item.predicted] ||
                          'border-status-idle text-status-idle'
                        }`}
                      >
                        {item.predicted}
                      </span>
                    </td>
                    <td className="text-ink px-5 py-3.5">{item.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default EvaluationPage;