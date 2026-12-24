import { useEffect, useState } from 'react';
import { formatRupiah } from '../data/mockData';

function getNextOrderId(orders) {
  const maxNum = orders.reduce((max, order) => {
    const match = /^A(\d+)$/i.exec(order.id);
    if (!match) return max;
    return Math.max(max, Number(match[1]));
  }, 100);

  return `A${maxNum + 1}`;
}

function generateUniqueCode(orders) {
  const usedCodes = new Set(
    orders
      .filter(
        (order) =>
          order.status === 'menunggu_bukti' ||
          order.status === 'perlu_keputusan'
      )
      .map((order) => Number(order.totalAmount) % 1000)
  );

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = Math.floor(100 + Math.random() * 900);
    if (!usedCodes.has(candidate)) {
      return candidate;
    }
  }

  return 101;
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

function getCurrentTimeShort() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function CreateOrderModal({ orders, onClose, onCreate }) {
  const [nextOrderId] = useState(() => getNextOrderId(orders));
  const [buyerName, setBuyerName] = useState('');
  const [itemName, setItemName] = useState('');
  const [baseAmountInput, setBaseAmountInput] = useState('');
  const [uniqueCodeInput, setUniqueCodeInput] = useState(() =>
    String(generateUniqueCode(orders))
  );
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const parsedBaseAmount = Number(baseAmountInput.replace(/[^\d]/g, '')) || 0;
  const parsedUniqueCode = Number(uniqueCodeInput.replace(/[^\d]/g, '')) || 0;
  const isUniqueCodeValid = parsedUniqueCode >= 100 && parsedUniqueCode <= 999;
  const totalAmount =
    parsedBaseAmount > 0 && isUniqueCodeValid
      ? parsedBaseAmount + parsedUniqueCode
      : 0;

  const isCodeTaken =
    isUniqueCodeValid &&
    orders.some(
      (order) =>
        (order.status === 'menunggu_bukti' ||
          order.status === 'perlu_keputusan') &&
        Number(order.totalAmount) % 1000 ===
          (totalAmount > 0 ? totalAmount % 1000 : parsedUniqueCode)
    );

  const totalParts = splitRupiahParts(totalAmount);

  const handleRerollCode = () => {
    setUniqueCodeInput(String(generateUniqueCode(orders)));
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
    if (parsedBaseAmount <= 0) {
      setError('Harga barang harus lebih dari Rp0.');
      return;
    }
    if (!isUniqueCodeValid) {
      setError('Kode unik harus berupa 3 digit (100 sampai 999).');
      return;
    }

    onCreate({
      id: nextOrderId,
      buyerName: cleanBuyer,
      itemName: cleanItem,
      baseAmount: parsedBaseAmount,
      uniqueCode: parsedUniqueCode,
      totalAmount,
      status: 'menunggu_bukti',
      createdAt: getCurrentTimeShort(),
      proof: null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1915]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-order-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="border-ink bg-paper border-b-ledge w-full max-w-lg border-2 border-b-4 p-6">
        <div className="border-rule-dashed flex items-start justify-between gap-4 border-b border-dashed pb-3">
          <div>
            <h2
              id="create-order-title"
              className="font-display text-ink text-3xl leading-none font-extrabold"
            >
              Pesanan baru · {nextOrderId}
            </h2>
            <p className="text-ink-muted mt-1 text-xs">
              Tagihan otomatis ditambahkan kode unik 3 digit untuk pencocokan
              mutasi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted hover:text-ink text-xl leading-none font-bold"
            aria-label="Tutup modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] focus:outline-none"
                autoFocus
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
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Harga barang (Rp)
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={baseAmountInput}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/[^\d]/g, '');
                  setBaseAmountInput(digitsOnly);
                  setError('');
                }}
                placeholder="150000"
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] tabular-nums focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Kode unik (3 digit)
              </span>
              <div className="flex">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  value={uniqueCodeInput}
                  onChange={(e) => {
                    const digitsOnly = e.target.value
                      .replace(/[^\d]/g, '')
                      .slice(0, 3);
                    setUniqueCodeInput(digitsOnly);
                    setError('');
                  }}
                  className="border-ink bg-paper text-ink focus:border-forest min-w-0 flex-1 border border-r-0 px-3 py-2 text-[13px] font-bold tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleRerollCode}
                  className="border-ink bg-paper-muted text-ink hover:bg-sage border px-2.5 text-[11px] font-semibold transition-colors"
                >
                  Acak
                </button>
              </div>
            </label>
          </div>

          {/* Ringkasan struk */}
          <div className="border-rule-dashed bg-paper-muted border border-dashed p-4 text-[13px]">
            <div className="flex items-center justify-between py-1">
              <span className="text-ink-muted">Harga barang</span>
              <span className="text-ink tabular-nums">
                {formatRupiah(parsedBaseAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-ink-muted">Kode unik</span>
              <span className="text-ink tabular-nums">
                {isUniqueCodeValid ? formatRupiah(parsedUniqueCode) : '-'}
              </span>
            </div>
            <div className="border-rule-dashed mt-2 flex items-center justify-between border-t border-dashed pt-3">
              <span className="text-ink font-bold">Total transfer</span>
              {totalAmount > 0 ? (
                <span className="font-display text-ink text-[30px] leading-none font-extrabold tabular-nums">
                  <span>{totalParts.prefix}</span>
                  <span className="bg-highlight px-1">{totalParts.unique}</span>
                </span>
              ) : (
                <span className="text-ink-muted text-xs">
                  Isi harga & kode unik
                </span>
              )}
            </div>
            {isCodeTaken && (
              <p className="text-status-warn mt-2 text-[11px]">
                Peringatan: 3 digit akhir ini sama dengan pesanan aktif lain.
                Klik <strong>Acak</strong> agar tidak bentrok.
              </p>
            )}
          </div>

          {error && (
            <p className="text-status-danger text-xs font-semibold">{error}</p>
          )}

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="border-ink bg-paper font-display text-ink hover:bg-paper-muted border-2 px-5 py-2 text-lg leading-none font-bold transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="border-forest bg-forest font-display text-paper hover:bg-forest-hover border-2 px-5 py-2 text-lg leading-none font-bold transition-colors"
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