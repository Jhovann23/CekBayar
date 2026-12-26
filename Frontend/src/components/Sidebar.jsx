const MENU_ITEMS = [
  { id: 'pesanan', label: 'Pesanan' },
  { id: 'antrean', label: 'Antrean persetujuan' },
  { id: 'asisten', label: 'Asisten' },
  { id: 'jejak', label: 'Jejak agen' },
  { id: 'mutasi', label: 'Mutasi bank' },
  { id: 'evaluasi', label: 'Evaluasi' },
  { id: 'pengaturan', label: 'Pengaturan' },
];

function Sidebar({
  activeMenu,
  onSelectMenu,
  queueCount,
  storeName,
  onOpenBuyerPage,
  demoUser,
  onLogout,
}) {
  return (
    <aside className="bg-forest text-sidebar-text flex w-full max-w-full min-w-0 shrink-0 flex-col px-3 py-3.5 md:min-h-screen md:w-[228px] md:py-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 sm:px-2 md:mb-8 md:block md:px-3">
        <span className="font-display text-paper text-[28px] leading-none font-extrabold tracking-tight sm:text-[32px]">
          CekBayar
        </span>

        <div className="flex shrink-0 items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={onOpenBuyerPage}
            className="border-sidebar-text/40 text-sidebar-text hover:text-paper border px-2 py-1 text-[11px] font-semibold whitespace-nowrap"
          >
            <span className="sm:hidden">Bayar →</span>
            <span className="hidden sm:inline">Halaman bayar →</span>
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="border-sidebar-text/40 text-sidebar-text hover:text-paper border px-2 py-1 text-[11px] font-semibold whitespace-nowrap"
            >
              Keluar
            </button>
          )}
        </div>
      </div>

      <div className="relative w-full min-w-0 md:static">
        <nav
          className="flex w-full gap-1 overflow-x-auto pr-8 pb-1 md:flex-col md:overflow-visible md:pr-0 md:pb-0"
          aria-label="Menu utama"
        >
          {MENU_ITEMS.map((item) => {
            const isActive = activeMenu === item.id;
            const showBadge = item.id === 'antrean' && queueCount > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMenu(item.id)}
                className={`focus-visible:outline-paper flex shrink-0 items-center justify-between gap-2 px-2.5 py-2 text-left text-xs leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] md:w-full md:px-3 md:py-2.5 md:text-[13px] ${
                  isActive
                    ? 'bg-paper text-ink font-semibold'
                    : 'text-sidebar-text hover:bg-forest-hover hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {showBadge && (
                  <span className="bg-status-danger flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white tabular-nums">
                    {queueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div
          aria-hidden="true"
          className="from-forest pointer-events-none absolute top-0 right-0 bottom-1 w-8 bg-linear-to-l to-transparent md:hidden"
        />
      </div>

      <div className="border-sidebar-text/20 mt-auto hidden border-t border-dashed px-3 pt-4 md:block">
        <button
          type="button"
          onClick={onOpenBuyerPage}
          className="text-sidebar-text hover:text-paper mb-2 block text-left text-xs underline-offset-4 hover:underline"
        >
          Halaman bayar pembeli →
        </button>
        <div className="text-sidebar-text/75 text-xs">{storeName}</div>
        {onLogout && (
          <div className="border-sidebar-text/15 mt-3 flex items-center justify-between gap-2 border-t border-dashed pt-2.5 text-[11px]">
            <span className="text-sidebar-text/70 truncate">
              {demoUser?.email || 'Akun demo'}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="text-sidebar-text hover:text-paper shrink-0 font-semibold underline-offset-4 hover:underline"
            >
              Keluar
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;