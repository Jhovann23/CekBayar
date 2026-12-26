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
    <div className="w-full max-w-full min-w-0">
      {/* Header halaman */}
      <header className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <h1 className="font-display text-ink text-[34px] leading-none font-extrabold tracking-tight sm:text-[40px]">
          Pesanan
        </h1>

        <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3">
          <button
            type="button"
            onClick={onOpenImport}
            className="border-ink bg-paper font-display text-ink hover:bg-paper-muted focus-visible:outline-forest border-2 px-3 py-2.5 text-[15px] leading-none font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-5 sm:text-lg"
          >
            Impor mutasi
          </button>

          <button
            type="button"
            onClick={onOpenCreateOrder}
            className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover focus-visible:outline-forest border-2 px-3 py-2.5 text-[15px] leading-none font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-5 sm:text-lg"
          >
            Pesanan baru
          </button>
        </div>
      </header>

      {/* Tab filter tanpa overflow agar tidak memunculkan panah scroll */}
      <div
        className="border-rule-dashed mt-5 flex flex-wrap items-end gap-x-4 gap-y-2 border-b border-dashed sm:mt-7 sm:gap-x-7"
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
              className={`focus-visible:outline-forest -mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-2.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:pb-3 sm:text-[13px] ${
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

      {/* Petunjuk geser khusus layar kecil */}
      <p className="text-ink-muted mt-4 text-right text-[11px] sm:hidden">
        Geser tabel ke samping →
      </p>

      {/* Tabel pesanan */}
      <section className="relative bg-paper border-ledge mt-1.5 w-full max-w-full overflow-x-auto border-b-[3px] sm:mt-5">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-paper-muted border-rule-dashed text-ink-muted border-b border-dashed text-left text-xs">
              <th className="bg-paper-muted border-rule sticky left-0 z-10 border-r px-3.5 py-3 font-normal whitespace-nowrap sm:px-5 md:static md:border-r-0">
                ID
              </th>
              <th className="px-3.5 py-3 font-normal whitespace-nowrap sm:px-4">
                Pembeli
              </th>
              <th className="px-3.5 py-3 font-normal whitespace-nowrap sm:px-4">
                Barang
              </th>
              <th className="px-3.5 py-3 text-right font-normal whitespace-nowrap sm:px-4">
                Tagihan
              </th>
              <th className="px-3.5 py-3 font-normal whitespace-nowrap sm:px-4">
                Bukti masuk
              </th>
              <th className="px-3.5 py-3 font-normal whitespace-nowrap sm:px-4">
                Status
              </th>
              <th
                className="px-3.5 py-3 text-right font-normal whitespace-nowrap sm:px-5"
                aria-label="Aksi"
              />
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
                    className="group border-rule hover:bg-paper-muted/60 border-b transition-colors last:border-b-0"
                  >
                    <td className="bg-paper group-hover:bg-paper-muted border-rule text-ink sticky left-0 z-10 border-r px-3.5 py-3.5 font-bold whitespace-nowrap tabular-nums transition-colors sm:px-5 sm:py-4 md:static md:border-r-0">
                      <button
                        type="button"
                        onClick={() => onViewOrderDetail(order.id)}
                        className="focus-visible:outline-forest underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {order.id}
                      </button>
                    </td>
                    <td className="text-ink px-3.5 py-3.5 whitespace-nowrap sm:px-4 sm:py-4">
                      {order.buyerName}
                    </td>
                    <td className="text-ink px-3.5 py-3.5 whitespace-nowrap sm:px-4 sm:py-4">
                      {order.itemName}
                    </td>
                    <td className="text-ink px-3.5 py-3.5 text-right whitespace-nowrap tabular-nums sm:px-4 sm:py-4">
                      <span>{prefix}</span>
                      <span className="bg-highlight text-ink px-0.5 font-semibold">
                        {unique}
                      </span>
                    </td>
                    <td className="text-ink px-3.5 py-3.5 whitespace-nowrap tabular-nums sm:px-4 sm:py-4">
                      {proofTime}
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap sm:px-4 sm:py-4">
                      <span
                        className={`inline-block border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-3.5 py-3.5 text-right whitespace-nowrap sm:px-5 sm:py-4">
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