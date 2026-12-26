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
    <aside className="bg-forest text-sidebar-text flex w-full shrink-0 flex-col px-3 py-4 md:min-h-screen md:w-[228px] md:py-7">
      <div className="mb-4 flex items-center justify-between gap-2 px-3 md:mb-8 md:block">
        <span className="font-display text-paper text-[32px] leading-none font-extrabold tracking-tight">
          CekBayar
        </span>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={onOpenBuyerPage}
            className="border-sidebar-text/40 text-sidebar-text hover:text-paper border px-2 py-1 text-[11px] font-semibold"
          >
            Halaman bayar →
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="border-sidebar-text/40 text-sidebar-text hover:text-paper border px-2 py-1 text-[11px] font-semibold"
            >
              Keluar
            </button>
          )}
        </div>
      </div>

      <nav
        className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0"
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
              className={`focus-visible:outline-paper flex shrink-0 items-center justify-between gap-2 px-3 py-2.5 text-left text-[13px] leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] md:w-full ${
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