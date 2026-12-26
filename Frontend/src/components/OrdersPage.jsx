import { useState } from 'react';
import { formatRupiah } from '../data/mockData';

const STATUS_BADGE = {
  menunggu_bukti: {
    label: 'Menunggu bukti',
    className: 'border-status-idle text-status-idle',
  },
  perlu_keputusan: {
    label: 'Perlu keputusan',
    className: 'border-status-warn text-status-warn',
  },
  lunas: {
    label: 'Lunas',
    className: 'border-status-ok text-status-ok',
  },
  ditolak: {
    label: 'Ditolak',
    className: 'border-status-danger text-status-danger',
  },
};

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

function OrdersPage({
  orders,
  onOpenImport,
  onOpenCreateOrder,
  onOpenOrderAction,
  onViewOrderDetail,
}) {
  const [activeFilter, setActiveFilter] = useState('semua');

  const reviewCount = orders.filter(
    (order) => order.status === 'perlu_keputusan'
  ).length;
  const waitingCount = orders.filter(
    (order) => order.status === 'menunggu_bukti'
  ).length;
  const paidCount = orders.filter((order) => order.status === 'lunas').length;
  const rejectedCount = orders.filter(
    (order) => order.status === 'ditolak'
  ).length;

  const filterTabs = [
    { id: 'semua', label: 'Semua', count: orders.length },
    { id: 'perlu_keputusan', label: 'Perlu keputusan', count: reviewCount },
    { id: 'menunggu_bukti', label: 'Menunggu bukti', count: waitingCount },
    { id: 'lunas', label: 'Lunas', count: paidCount },
    ...(rejectedCount > 0
      ? [{ id: 'ditolak', label: 'Ditolak', count: rejectedCount }]
      : []),
  ];

  const effectiveFilter =
    activeFilter === 'ditolak' && rejectedCount === 0 ? 'semua' : activeFilter;

  const filteredOrders =
    effectiveFilter === 'semua'
      ? orders
      : orders.filter((order) => order.status === effectiveFilter);

  return (
    <div>
      {/* Header halaman */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-ink text-[40px] leading-none font-extrabold tracking-tight">
          Pesanan
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenImport}
            className="border-ink bg-paper font-display text-ink hover:bg-paper-muted focus-visible:outline-forest border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Impor mutasi
          </button>

          <button
            type="button"
            onClick={onOpenCreateOrder}
            className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover focus-visible:outline-forest border-2 px-5 py-2.5 text-lg leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Pesanan baru
          </button>
        </div>
      </header>

      {/* Tab filter tanpa overflow agar tidak memunculkan panah scroll */}
      <div
        className="border-rule-dashed mt-7 flex flex-wrap items-end gap-x-7 gap-y-2 border-b border-dashed"
        role="tablist"
        aria-label="Filter status pesanan"
      >
        {filterTabs.map((tab) => {
          const isActive = effectiveFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tab.id)}
              className={`focus-visible:outline-forest -mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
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

      {/* Tabel pesanan */}
      <section className="bg-paper border-ledge mt-5 overflow-x-auto border-b-[3px]">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
              <th className="px-5 py-3 font-normal whitespace-nowrap">ID</th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">
                Pembeli
              </th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">
                Barang
              </th>
              <th className="px-4 py-3 text-right font-normal whitespace-nowrap">
                Tagihan
              </th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">
                Bukti masuk
              </th>
              <th className="px-4 py-3 font-normal whitespace-nowrap">
                Status
              </th>
              <th className="px-5 py-3 text-right font-normal whitespace-nowrap">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-ink-muted px-5 py-8 text-center text-xs"
                >
                  Tidak ada pesanan pada filter status ini.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const { prefix, unique } = splitRupiahParts(order.totalAmount);
                const statusInfo =
                  STATUS_BADGE[order.status] || STATUS_BADGE.menunggu_bukti;
                const proofTime = order.proof?.time || order.proofTime || '-';
                const needsReview = order.status === 'perlu_keputusan';

                return (
                  <tr
                    key={order.id}
                    className="border-rule hover:bg-paper-muted/60 border-b transition-colors last:border-b-0"
                  >
                    <td className="text-ink px-5 py-4 font-bold whitespace-nowrap tabular-nums">
                      <button
                        type="button"
                        onClick={() => onViewOrderDetail(order.id)}
                        className="focus-visible:outline-forest underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {order.id}
                      </button>
                    </td>
                    <td className="text-ink px-4 py-4 whitespace-nowrap">
                      {order.buyerName}
                    </td>
                    <td className="text-ink px-4 py-4 whitespace-nowrap">
                      {order.itemName}
                    </td>
                    <td className="text-ink px-4 py-4 text-right whitespace-nowrap tabular-nums">
                      <span>{prefix}</span>
                      <span className="bg-highlight text-ink px-0.5 font-semibold">
                        {unique}
                      </span>
                    </td>
                    <td className="text-ink px-4 py-4 whitespace-nowrap tabular-nums">
                      {proofTime}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {needsReview ? (
                        <button
                          type="button"
                          onClick={() => onOpenOrderAction(order.id, 'antrean')}
                          className="text-ink focus-visible:outline-forest font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          Tinjau
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onViewOrderDetail(order.id)}
                          className="text-ink focus-visible:outline-forest underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          Lihat
                        </button>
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
        Tagihan memuat kode unik tiga digit (ditandai kuning) agar setiap
        transfer bisa dikenali. Semua data pada layar ini sintetis.
      </p>
    </div>
  );
}

export default OrdersPage;