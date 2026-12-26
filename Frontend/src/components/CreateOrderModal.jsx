import { useEffect, useState } from 'react';
import { formatRupiah } from '../data/mockData';

function getNextOrderId(orders) {
  const maxNumber = orders.reduce((max, order) => {
    const match = String(order.id || '').match(/\d+/);
    const num = match ? Number(match[0]) : 0;
    return num > max ? num : max;
  }, 100);
  return `A${maxNumber + 1}`;
}

function generateUniqueCode(orders) {
  const used = new Set(orders.map((order) => Number(order.uniqueCode)));
  for (let i = 0; i < 50; i += 1) {
    const candidate = Math.floor(100 + Math.random() * 900);
    if (!used.has(candidate)) return candidate;
  }
  return Math.floor(100 + Math.random() * 900);
}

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

function CreateOrderModal({ orders, onClose, onCreate }) {
  const [nextOrderId] = useState(() => getNextOrderId(orders));
  const [buyerName, setBuyerName] = useState('');
  const [itemName, setItemName] = useState('');
  const [baseAmount, setBaseAmount] = useState('150000');
  const [uniqueCode, setUniqueCode] = useState(() =>
    String(generateUniqueCode(orders))
  );
  const [error, setError] = useState('');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const numericBase = Number(baseAmount);
  const numericCode = Number(uniqueCode);
  const isBaseValid =
    baseAmount !== '' && Number.isFinite(numericBase) && numericBase > 0;
  const isCodeValid =
    uniqueCode !== '' &&
    Number.isInteger(numericCode) &&
    numericCode >= 100 &&
    numericCode <= 999;

  const totalPreview =
    isBaseValid && isCodeValid ? numericBase + numericCode : null;
  const totalParts =
    totalPreview !== null ? splitRupiahParts(totalPreview) : null;

  const handleRegenerateCode = () => {
    setUniqueCode(String(generateUniqueCode(orders)));
    setError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleanBuyer = buyerName.trim();
    const cleanItem = itemName.trim();

    if (!cleanBuyer) {
      setError('Nama pembeli wajib diisi.');
      return;
    }

    if (!cleanItem) {
      setError('Nama barang wajib diisi.');
      return;
    }

    if (!isBaseValid) {
      setError('Harga barang harus berupa angka lebih dari Rp0.');
      return;
    }

    if (!isCodeValid) {
      setError('Kode unik harus 3 digit (100 sampai 999).');
      return;
    }

    onCreate({
      id: nextOrderId,
      buyerName: cleanBuyer,
      itemName: cleanItem,
      baseAmount: Math.round(numericBase),
      uniqueCode: numericCode,
      totalAmount: Math.round(numericBase) + numericCode,
      status: 'menunggu_bukti',
      proof: null,
      createdAt: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 box-border flex w-full items-center justify-center overflow-x-hidden overflow-y-auto bg-[#0b1915]/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-order-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="border-ink bg-paper border-b-ledge box-border flex max-h-[92dvh] w-full max-w-lg min-w-0 flex-col overflow-hidden border-2 border-b-4">
        {/* Header modal */}
        <div className="border-rule-dashed flex shrink-0 items-start justify-between gap-3 border-b border-dashed px-4 pt-4 pb-3.5 sm:px-6 sm:pt-6 sm:pb-4">
          <div className="min-w-0">
            <h2
              id="create-order-title"
              className="font-display text-ink text-[26px] leading-none font-extrabold sm:text-3xl"
            >
              Pesanan baru · {nextOrderId}
            </h2>
            <p className="text-ink-muted mt-1.5 text-xs leading-relaxed">
              Tagihan otomatis ditambahkan kode unik 3 digit untuk pencocokan
              mutasi.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted hover:text-ink focus-visible:outline-forest shrink-0 px-1 text-2xl leading-none font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label="Tutup modal pesanan baru"
          >
            ×
          </button>
        </div>

        {/* Form: isi bisa di-scroll, footer tetap terlihat */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4 sm:space-y-4 sm:px-6">
            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Nama pembeli
              </span>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => {
                  setBuyerName(e.target.value);
                  setError('');
                }}
                placeholder="Mis. Budi Santoso"
                className="border-ink bg-paper text-ink focus:border-forest w-full min-w-0 border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Nama barang
              </span>
              <input
                type="text"
                value={itemName}
                onChange={(e) => {
                  setItemName(e.target.value);
                  setError('');
                }}
                placeholder="Mis. Kemeja linen"
                className="border-ink bg-paper text-ink focus:border-forest w-full min-w-0 border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
              <label className="block text-xs">
                <span className="text-ink-muted mb-1.5 block font-semibold">
                  Harga barang (Rp)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={baseAmount}
                  onChange={(e) => {
                    setBaseAmount(e.target.value);
                    setError('');
                  }}
                  className="border-ink bg-paper text-ink focus:border-forest w-full min-w-0 border px-3 py-2 text-[13px] tabular-nums focus:outline-none"
                />
              </label>

              <div className="text-xs">
                <span className="text-ink-muted mb-1.5 block font-semibold">
                  Kode unik (3 digit)
                </span>
                <div className="flex items-stretch gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={100}
                    max={999}
                    value={uniqueCode}
                    onChange={(e) => {
                      setUniqueCode(e.target.value);
                      setError('');
                    }}
                    aria-label="Kode unik 3 digit"
                    className="border-ink bg-paper text-ink focus:border-forest w-full min-w-0 border px-3 py-2 text-[13px] font-bold tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleRegenerateCode}
                    className="border-ink bg-paper text-ink hover:bg-paper-muted focus-visible:outline-forest shrink-0 border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    Acak
                  </button>
                </div>
              </div>
            </div>

            {/* Pratinjau total tagihan */}
            <div className="border-rule-dashed bg-paper-muted flex flex-wrap items-end justify-between gap-2 border border-dashed px-4 py-3">
              <div>
                <p className="text-ink-muted text-[11px] font-semibold">
                  Total transfer pembeli
                </p>
                <p className="text-ink-muted mt-0.5 text-[11px]">
                  Harga barang + kode unik
                </p>
              </div>
              <div className="font-display text-ink text-[26px] leading-none font-extrabold tabular-nums sm:text-[30px]">
                {totalParts ? (
                  <>
                    <span>{totalParts.prefix}</span>
                    <span className="bg-highlight px-1">
                      {totalParts.unique}
                    </span>
                  </>
                ) : (
                  '-'
                )}
              </div>
            </div>

            {error && (
              <div className="border-status-danger border-[1.5px] border-dashed bg-[#fdf4f3] px-3 py-2.5 text-xs font-semibold text-[#9f2323]">
                {error}
              </div>
            )}
          </div>

          {/* Footer aksi */}
          <div className="border-rule-dashed bg-paper grid shrink-0 grid-cols-2 gap-2.5 border-t border-dashed px-4 py-3.5 sm:flex sm:items-center sm:justify-end sm:gap-3 sm:px-6 sm:py-4">
            <button
              type="button"
              onClick={onClose}
              className="border-ink bg-paper font-display text-ink hover:bg-paper-muted focus-visible:outline-forest border-2 px-4 py-2.5 text-base leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-5 sm:text-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover focus-visible:outline-forest border-2 px-4 py-2.5 text-base leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-5 sm:text-lg"
            >
              Buat pesanan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateOrderModal;