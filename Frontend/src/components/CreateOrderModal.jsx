import { useState } from 'react';
import { formatRupiah } from '../data/mockData';
import './CreateOrderModal.css';

function generateNextOrderId(orders) {
  const maxNum = orders.reduce((max, order) => {
    const match = /^A(\d+)$/.exec(order.id);
    if (!match) return max;
    return Math.max(max, Number(match[1]));
  }, 100);

  return `A${maxNum + 1}`;
}

function generateUniqueCode(orders) {
  const usedCodes = new Set(orders.map((order) => order.uniqueCode));

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = Math.floor(100 + Math.random() * 900);
    if (!usedCodes.has(candidate)) return candidate;
  }

  for (let code = 100; code <= 999; code += 1) {
    if (!usedCodes.has(code)) return code;
  }

  return 101;
}

function CreateOrderModal({ orders, onClose, onCreateOrder }) {
  const [buyerName, setBuyerName] = useState('');
  const [itemName, setItemName] = useState('');
  const [baseAmountInput, setBaseAmountInput] = useState('');
  const [uniqueCode, setUniqueCode] = useState(() => generateUniqueCode(orders));
  const [errorMsg, setErrorMsg] = useState('');

  const nextOrderId = generateNextOrderId(orders);
  const baseAmount = Number(baseAmountInput.replace(/[^\d]/g, '')) || 0;
  const totalAmount = baseAmount > 0 ? baseAmount + uniqueCode : 0;

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!buyerName.trim()) {
      setErrorMsg('Nama pembeli wajib diisi.');
      return;
    }

    if (!itemName.trim()) {
      setErrorMsg('Nama barang wajib diisi.');
      return;
    }

    if (baseAmount < 1000) {
      setErrorMsg('Nominal dasar minimal Rp1.000.');
      return;
    }

    onCreateOrder({
      id: nextOrderId,
      buyerName: buyerName.trim(),
      itemName: itemName.trim(),
      baseAmount,
      uniqueCode,
      totalAmount: baseAmount + uniqueCode,
      status: 'menunggu_bukti',
      queueNote: '',
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="create-modal-head">
          <h3>Buat pesanan baru</h3>
          <span className="status-badge badge-neutral">{nextOrderId}</span>
        </div>
        <p className="modal-desc">
          Sistem menambahkan kode unik tiga digit secara otomatis supaya setiap
          transfer pembeli mudah dikenali.
        </p>

        <form className="create-order-form" onSubmit={handleSubmit}>
          <label className="create-order-field">
            <span>Nama pembeli</span>
            <input
              type="text"
              placeholder="mis. Citra L."
              value={buyerName}
              onChange={(event) => setBuyerName(event.target.value)}
            />
          </label>

          <label className="create-order-field">
            <span>Nama barang</span>
            <input
              type="text"
              placeholder="mis. Topi kanvas"
              value={itemName}
              onChange={(event) => setItemName(event.target.value)}
            />
          </label>

          <label className="create-order-field">
            <span>Nominal dasar (Rp)</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="mis. 150000"
              value={baseAmountInput}
              onChange={(event) => setBaseAmountInput(event.target.value)}
            />
          </label>

          <div className="create-order-preview">
            <div className="create-preview-row">
              <span>Nominal dasar</span>
              <strong>{formatRupiah(baseAmount)}</strong>
            </div>
            <div className="create-preview-row">
              <span>Kode unik</span>
              <div className="create-code-group">
                <strong>{formatRupiah(uniqueCode)}</strong>
                <button
                  type="button"
                  className="create-reroll-btn"
                  onClick={() => setUniqueCode(generateUniqueCode(orders))}
                >
                  Acak
                </button>
              </div>
            </div>
            <div className="create-preview-row create-preview-total">
              <span>Total tagihan</span>
              <strong>{formatRupiah(totalAmount)}</strong>
            </div>
          </div>

          {errorMsg && <p className="create-order-error">{errorMsg}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Buat pesanan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateOrderModal;