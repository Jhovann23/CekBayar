import { useState } from 'react';
import { INITIAL_ORDERS, INITIAL_SETTINGS, formatRupiah } from './data/mockData';
import Sidebar from './components/Sidebar';
import OrdersPage from './components/OrdersPage';
import ApprovalQueue from './components/ApprovalQueue';
import AgentTrace from './components/AgentTrace';
import BankMutations from './components/BankMutations';
import CreateOrderModal from './components/CreateOrderModal';
import OrderDetailModal from './components/OrderDetailModal';
import BuyerPayment from './components/BuyerPayment';
import AssistantPage from './components/AssistantPage';
import EvaluationPage from './components/EvaluationPage';
import SettingsPage from './components/SettingsPage';
import DemoLoginPage from './components/DemoLoginPage';

const DEMO_SESSION_KEY = 'cekbayar_demo_user';

const INITIAL_BANK_MUTATIONS = [
  {
    id: 'MUT-004',
    date: '2026-12-24',
    time: '10:47',
    sender: 'SARI M.',
    amount: 180431,
    reference: 'TRX48244',
    note: 'TRSF E-BANKING CR 180431 SARI M',
    matchedOrderId: 'A104',
  },
  {
    id: 'MUT-003',
    date: '2026-12-24',
    time: '09:40',
    sender: 'DEWI A.',
    amount: 85112,
    reference: 'TRX48190',
    note: 'TRSF E-BANKING CR 85112 DEWI A',
    matchedOrderId: 'A101',
  },
  {
    id: 'MUT-002',
    date: '2026-12-24',
    time: '09:12',
    sender: 'HENDRA W.',
    amount: 129305,
    reference: 'TRX48171',
    note: 'BI-FAST CR 129305 HENDRA W',
    matchedOrderId: null,
  },
  {
    id: 'MUT-001',
    date: '2026-12-24',
    time: '08:55',
    sender: 'NINA K.',
    amount: 64118,
    reference: 'TRX48155',
    note: 'QRIS CR 64118 NINA K',
    matchedOrderId: null,
  },
];

const INITIAL_DECISION_HISTORY = INITIAL_ORDERS.filter(
  (order) => order.status === 'lunas' || order.status === 'ditolak'
).map((order) => ({
  id: `init-${order.id}`,
  orderId: order.id,
  buyerName: order.buyerName,
  totalAmount: order.totalAmount,
  action: order.status === 'lunas' ? 'Disetujui' : 'Ditolak',
  time: order.proof?.time || '-',
  note:
    order.status === 'lunas'
      ? 'Mutasi sesuai (data contoh awal)'
      : 'Ditolak pada data contoh awal',
}));

const INITIAL_COMMAND_HISTORY = [
  {
    id: 'cmd-init-1',
    time: '10:15',
    prompt: 'Rekap pembayaran hari ini',
    modeLabel: 'Rekap harian',
    stepCount: 4,
    status: 'Selesai',
    result: '2 lunas (Rp265.543), 2 perlu keputusan',
  },
];

const KNOWN_REF_OWNERS = {
  TRX48190: 'A101',
  TRX48244: 'A104',
  TRX48213: 'A103',
};

function getInitialDemoUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getInitialBuyerOrderParam() {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('bayar') || '';
}

function getCurrentTimeLabel() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function App() {
  const initialBuyerParam = getInitialBuyerOrderParam();
  const [demoUser, setDemoUser] = useState(getInitialDemoUser);
  const [activeMenu, setActiveMenu] = useState('pesanan');
  const [settings, setSettings] = useState(() => ({
    ...INITIAL_SETTINGS,
    autoApproveLimit: INITIAL_SETTINGS.autoApproveLimit ?? 200000,
  }));
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [mutations, setMutations] = useState(INITIAL_BANK_MUTATIONS);
  const [selectedOrderId, setSelectedOrderId] = useState('A103');
  const [detailOrderId, setDetailOrderId] = useState(null);
  const [isBuyerViewOpen, setIsBuyerViewOpen] = useState(
    Boolean(initialBuyerParam)
  );
  const [buyerOrderId, setBuyerOrderId] = useState(() => {
    if (
      initialBuyerParam &&
      INITIAL_ORDERS.some((order) => order.id === initialBuyerParam)
    ) {
      return initialBuyerParam;
    }
    return (
      INITIAL_ORDERS.find((order) => order.status === 'menunggu_bukti')?.id ||
      INITIAL_ORDERS[0]?.id ||
      'A105'
    );
  });
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [decisionHistory, setDecisionHistory] = useState(
    INITIAL_DECISION_HISTORY
  );
  const [commandHistory, setCommandHistory] = useState(INITIAL_COMMAND_HISTORY);
  const [notice, setNotice] = useState(null);

  const queueCount = orders.filter(
    (order) => order.status === 'perlu_keputusan'
  ).length;
  const detailOrder = detailOrderId
    ? orders.find((order) => order.id === detailOrderId) || null
    : null;

  const handleLogin = (userPayload) => {
    setDemoUser(userPayload);
    setNotice(null);
    try {
      window.sessionStorage.setItem(
        DEMO_SESSION_KEY,
        JSON.stringify(userPayload)
      );
    } catch {
      // Abaikan jika browser memblokir sessionStorage
    }
  };

  const handleLogout = () => {
    setDemoUser(null);
    setDetailOrderId(null);
    setIsCreateOrderOpen(false);
    setNotice(null);
    try {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY);
    } catch {
      // Abaikan jika browser memblokir sessionStorage
    }
  };

  const handleOpenBuyerPage = (orderId) => {
    const preferredOrderId =
      orderId ||
      orders.find((order) => order.status === 'menunggu_bukti')?.id ||
      orders[0]?.id ||
      'A105';
    setDetailOrderId(null);
    setBuyerOrderId(preferredOrderId);
    setIsBuyerViewOpen(true);
    setNotice(null);
  };

  const handleOpenOrderAction = (orderId, targetMenu) => {
    setDetailOrderId(null);
    setSelectedOrderId(orderId);
    setActiveMenu(targetMenu);
    setNotice(null);
  };

  const handleCreateOrder = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);
    setSelectedOrderId(newOrder.id);
    setBuyerOrderId(newOrder.id);
    setIsCreateOrderOpen(false);
    setActiveMenu('pesanan');
    setNotice({
      text: `Pesanan ${newOrder.id} dibuat dengan total tagihan ${formatRupiah(
        newOrder.totalAmount
      )}.`,
      actionLabel: `Buka halaman bayar ${newOrder.id} →`,
      onAction: () => handleOpenBuyerPage(newOrder.id),
    });
  };

  const handleSubmitProof = (orderId, proofPayload) => {
    const targetOrder = orders.find((order) => order.id === orderId);
    if (!targetOrder) {
      return {
        autoApproved: false,
        message: 'Pesanan tidak ditemukan.',
      };
    }

    const totalAmount = Number(targetOrder.totalAmount);
    const readAmount = Number(proofPayload.readAmount ?? totalAmount);
    const normalizedRef = String(proofPayload.reference || '').toUpperCase();
    const autoApproveLimit = Number(settings.autoApproveLimit ?? 200000);
    const autoApproveEnabled = settings.autoApproveExactMatch !== false;
    const isUnderLimit = totalAmount < autoApproveLimit;
    const amountMatched = readAmount === totalAmount;

    const duplicateFromState = orders.find(
      (order) =>
        order.id !== orderId &&
        order.proof?.reference &&
        order.proof.reference.toUpperCase() === normalizedRef
    );
    const knownOwnerId = KNOWN_REF_OWNERS[normalizedRef];
    const duplicateOrderId =
      duplicateFromState?.id ||
      (knownOwnerId && knownOwnerId !== orderId ? knownOwnerId : null);
    const isDuplicateRef = Boolean(duplicateOrderId);

    const matchingMutation =
      proofPayload.simulatorScenario === 'editan'
        ? null
        : mutations.find(
            (item) =>
              !item.matchedOrderId && Number(item.amount) === readAmount
          ) || null;

    if (
      !isDuplicateRef &&
      amountMatched &&
      matchingMutation &&
      isUnderLimit &&
      autoApproveEnabled
    ) {
      setMutations((prev) =>
        prev.map((item) =>
          item.id === matchingMutation.id
            ? { ...item, matchedOrderId: orderId }
            : item
        )
      );
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: 'lunas',
                proof: proofPayload,
                reviewMeta: null,
              }
            : order
        )
      );
      setDecisionHistory((prev) => [
        {
          id: `${orderId}-auto-${Date.now()}`,
          orderId,
          buyerName: targetOrder.buyerName,
          totalAmount,
          action: 'Disetujui',
          time: proofPayload.time || getCurrentTimeLabel(),
          note: `Auto-lunas: mutasi cocok (${matchingMutation.reference}) dan tagihan di bawah batas ${formatRupiah(autoApproveLimit)}`,
        },
        ...prev,
      ]);

      const message = `Pesanan ${orderId} ditandai Lunas otomatis (mutasi cocok & di bawah batas ${formatRupiah(autoApproveLimit)}).`;
      setNotice({ text: message });
      return { autoApproved: true, message };
    }

    const checks = [
      { label: 'Pesanan ditemukan', status: 'Lolos', tone: 'ok' },
      {
        label: 'Nominal sama dengan tagihan',
        status: amountMatched ? 'Lolos' : 'Selisih',
        tone: amountMatched ? 'ok' : 'danger',
      },
      {
        label: 'Referensi belum dipakai',
        status: isDuplicateRef ? 'Ganda' : 'Lolos',
        tone: isDuplicateRef ? 'danger' : 'ok',
      },
      {
        label: 'Mutasi masuk',
        status: matchingMutation ? 'Cocok' : 'Tidak ada',
        tone: matchingMutation ? 'ok' : 'danger',
      },
      {
        label: `Di bawah batas (${formatRupiah(autoApproveLimit)})`,
        status: isUnderLimit ? 'Lolos' : 'Di atas batas',
        tone: isUnderLimit ? 'ok' : 'warn',
      },
    ];

    let queueSummary = 'Mutasi masuk tidak ditemukan';
    let recommendation = 'tolak';
    let recommendationLabel = 'Disarankan: Tolak';
    let recommendationText = `Tidak ada dana masuk senilai ${formatRupiah(readAmount)} di mutasi bank. Analisis gambar hanya bukti pendukung; penentunya mutasi bank.`;

    if (isDuplicateRef) {
      queueSummary = `Referensi sudah dipakai pesanan ${duplicateOrderId}`;
      recommendation = 'tanya';
      recommendationLabel = 'Disarankan: Tanya pembeli';
      recommendationText = `Nomor referensi ${normalizedRef} sudah tercatat pada pesanan ${duplicateOrderId}. Minta konfirmasi atau bukti transfer baru sebelum menyetujui.`;
    } else if (!amountMatched) {
      queueSummary = `Nominal bukti kurang (${formatRupiah(readAmount)})`;
      recommendation = 'tanya';
      recommendationLabel = 'Disarankan: Tanya pembeli';
      recommendationText = `Nominal terbaca ${formatRupiah(readAmount)} tidak sama dengan tagihan ${formatRupiah(totalAmount)}. Minta pembeli melunasi selisih atau mengirim bukti lain.`;
    } else if (!matchingMutation && !isUnderLimit) {
      queueSummary = 'Mutasi tidak ditemukan & di atas batas';
      recommendation = 'tolak';
      recommendationLabel = 'Disarankan: Tolak';
      recommendationText = `Tidak ada dana masuk senilai ${formatRupiah(readAmount)} di mutasi bank, dan tagihan juga berada pada/di atas batas auto-setuju ${formatRupiah(autoApproveLimit)}.`;
    } else if (matchingMutation && !isUnderLimit) {
      queueSummary = `Di atas batas auto-setuju (${formatRupiah(autoApproveLimit)})`;
      recommendation = 'setujui';
      recommendationLabel = 'Disarankan: Setujui';
      recommendationText = `Mutasi masuk cocok (${formatRupiah(readAmount)}), namun tagihan tidak boleh auto-lunas karena nilainya sama atau di atas batas ${formatRupiah(autoApproveLimit)}.`;
    } else if (matchingMutation && !autoApproveEnabled) {
      queueSummary = 'Auto-lunas dinonaktifkan di Pengaturan';
      recommendation = 'setujui';
      recommendationLabel = 'Disarankan: Setujui';
      recommendationText = `Mutasi masuk cocok (${formatRupiah(readAmount)}), menunggu konfirmasi manual pemilik toko.`;
    }

    const reviewMeta = {
      queueSummary,
      duplicateOrderId,
      checks,
      buyerHistory: {
        previousTx: 1,
        rejectedCount: 0,
        duplicateRef: isDuplicateRef
          ? `1 (${duplicateOrderId})`
          : 'Tidak ada',
        duplicateTone: isDuplicateRef ? 'danger' : 'neutral',
      },
      recommendation,
      recommendationLabel,
      recommendationText,
    };

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: 'perlu_keputusan',
              queueSummary,
              proof: proofPayload,
              reviewMeta,
            }
          : order
      )
    );
    setSelectedOrderId(orderId);

    const message = `Bukti untuk pesanan ${orderId} diterima dan masuk Antrean persetujuan (${queueSummary}).`;
    setNotice({
      text: message,
      actionLabel: 'Tinjau sekarang →',
      onAction: () => {
        setIsBuyerViewOpen(false);
        setSelectedOrderId(orderId);
        setActiveMenu('antrean');
        setNotice(null);
      },
    });

    return { autoApproved: false, message };
  };

  const handleImportMutations = (newRows) => {
    setMutations((prev) => [...newRows, ...prev]);
  };

  const handleMatchMutation = (mutationId, orderId) => {
    const targetMutation = mutations.find((item) => item.id === mutationId);
    const targetOrder = orders.find((order) => order.id === orderId);
    if (!targetMutation || !targetOrder) return;

    setMutations((prev) =>
      prev.map((item) =>
        item.id === mutationId ? { ...item, matchedOrderId: orderId } : item
      )
    );
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: 'lunas' } : order
      )
    );
    setDecisionHistory((prev) => [
      {
        id: `${orderId}-mut-${Date.now()}`,
        orderId,
        buyerName: targetOrder.buyerName,
        totalAmount: targetOrder.totalAmount,
        action: 'Disetujui',
        time: getCurrentTimeLabel(),
        note: `Dicocokkan dengan mutasi ${
          targetMutation.reference !== '-'
            ? targetMutation.reference
            : targetMutation.sender
        } (${targetMutation.time})`,
      },
      ...prev,
    ]);
    setNotice({
      text: `Mutasi ${formatRupiah(
        targetMutation.amount
      )} dicocokkan ke ${orderId}. Pesanan ditandai Lunas.`,
    });
  };

  const handleDecision = (orderId, action, note) => {
    const targetOrder = orders.find((order) => order.id === orderId);
    if (!targetOrder) return;

    const nextStatus = action === 'setujui' ? 'lunas' : 'ditolak';
    const updatedOrders = orders.map((order) =>
      order.id === orderId ? { ...order, status: nextStatus } : order
    );
    const remainingQueue = updatedOrders.filter(
      (order) => order.status === 'perlu_keputusan'
    );

    setOrders(updatedOrders);
    setSelectedOrderId(remainingQueue[0]?.id || orderId);
    setDecisionHistory((prev) => [
      {
        id: `${orderId}-${Date.now()}`,
        orderId,
        buyerName: targetOrder.buyerName,
        totalAmount: targetOrder.totalAmount,
        action: action === 'setujui' ? 'Disetujui' : 'Ditolak',
        time: getCurrentTimeLabel(),
        note,
      },
      ...prev,
    ]);
    setNotice({
      text:
        action === 'setujui'
          ? `Pesanan ${orderId} disetujui dan ditandai Lunas.`
          : `Bukti pesanan ${orderId} ditolak.`,
    });
  };

  const handleAskBuyer = (orderId, message) => {
    const targetOrder = orders.find((order) => order.id === orderId);
    if (!targetOrder) return;

    const sentAt = getCurrentTimeLabel();

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? { ...order, clarificationSentAt: sentAt }
          : order
      )
    );
    setDecisionHistory((prev) => [
      {
        id: `${orderId}-ask-${Date.now()}`,
        orderId,
        buyerName: targetOrder.buyerName,
        totalAmount: targetOrder.totalAmount,
        action: 'Tanya pembeli',
        time: sentAt,
        note: message || 'Permintaan bukti tambahan dikirim ke pembeli',
      },
      ...prev,
    ]);
    setNotice({
      text: `Pesan klarifikasi untuk ${orderId} dicatat (simulasi).`,
    });
  };

  const handleLogCommand = (entry) => {
    setCommandHistory((prev) => [entry, ...prev]);
  };

  const handleSaveSettings = (nextSettings) => {
    setSettings(nextSettings);
    setNotice({
      text: `Pengaturan toko "${nextSettings.storeName}" diperbarui (batas auto-setuju ${formatRupiah(
        nextSettings.autoApproveLimit
      )}).`,
    });
  };

  const handleOpenTrace = (orderId) => {
    setDetailOrderId(null);
    setSelectedOrderId(orderId);
    setActiveMenu('jejak');
    setNotice(null);
  };

  const handleOpenApproval = (orderId) => {
    setDetailOrderId(null);
    setSelectedOrderId(orderId);
    setActiveMenu('antrean');
    setNotice(null);
  };

  // Halaman bayar pembeli selalu terbuka tanpa perlu login pemilik toko
  if (isBuyerViewOpen) {
    return (
      <BuyerPayment
        orders={orders}
        selectedOrderId={buyerOrderId}
        onSelectOrder={setBuyerOrderId}
        settings={settings}
        onSubmitProof={handleSubmitProof}
        onBackToDashboard={() => setIsBuyerViewOpen(false)}
      />
    );
  }

  // Halaman masuk akun demo untuk juri (bila belum masuk)
  if (!demoUser) {
    return (
      <DemoLoginPage
        storeName={settings.storeName}
        onLogin={handleLogin}
        onOpenBuyerPage={() => handleOpenBuyerPage()}
      />
    );
  }

  return (
    <div className="bg-sage text-ink relative flex min-h-screen w-full max-w-full flex-col overflow-x-clip md:flex-row">
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={(menuId) => {
          setActiveMenu(menuId);
          setNotice(null);
        }}
        queueCount={queueCount}
        storeName={settings.storeName}
        onOpenBuyerPage={() => handleOpenBuyerPage()}
        demoUser={demoUser}
        onLogout={handleLogout}
      />

      <main className="w-full max-w-full min-w-0 flex-1 px-4 py-5 sm:px-5 sm:py-6 md:px-10 md:py-8">
        {notice && (
          <div className="border-ink bg-paper mb-5 flex flex-wrap items-center justify-between gap-3 border-l-4 px-4 py-3 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-3 break-words">
              <span>{notice.text}</span>
              {notice.actionLabel && notice.onAction && (
                <button
                  type="button"
                  onClick={notice.onAction}
                  className="text-forest font-bold underline underline-offset-4 hover:opacity-80"
                >
                  {notice.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-ink-muted hover:text-ink shrink-0 text-base leading-none font-bold"
              aria-label="Tutup pemberitahuan"
            >
              ×
            </button>
          </div>
        )}

        {activeMenu === 'pesanan' ? (
          <OrdersPage
            orders={orders}
            onOpenImport={() => {
              setActiveMenu('mutasi');
              setNotice(null);
            }}
            onOpenCreateOrder={() => setIsCreateOrderOpen(true)}
            onOpenOrderAction={handleOpenOrderAction}
            onViewOrderDetail={(orderId) => setDetailOrderId(orderId)}
          />
        ) : activeMenu === 'antrean' ? (
          <ApprovalQueue
            orders={orders}
            selectedOrderId={selectedOrderId}
            onSelectOrder={setSelectedOrderId}
            onDecision={handleDecision}
            onAskBuyer={handleAskBuyer}
            decisionHistory={decisionHistory}
            onOpenTrace={handleOpenTrace}
          />
        ) : activeMenu === 'jejak' ? (
          <AgentTrace
            orders={orders}
            selectedOrderId={selectedOrderId}
            onSelectOrder={setSelectedOrderId}
            onOpenApproval={handleOpenApproval}
          />
        ) : activeMenu === 'mutasi' ? (
          <BankMutations
            mutations={mutations}
            orders={orders}
            onImportMutations={handleImportMutations}
            onMatchMutation={handleMatchMutation}
            onOpenTrace={handleOpenTrace}
          />
        ) : activeMenu === 'asisten' ? (
          <AssistantPage
            orders={orders}
            mutations={mutations}
            commandHistory={commandHistory}
            onLogCommand={handleLogCommand}
            onOpenOrders={() => {
              setActiveMenu('pesanan');
              setNotice(null);
            }}
            onOpenApproval={handleOpenApproval}
            onOpenTrace={handleOpenTrace}
          />
        ) : activeMenu === 'evaluasi' ? (
          <EvaluationPage />
        ) : (
          <SettingsPage
            settings={settings}
            defaultSettings={{
              ...INITIAL_SETTINGS,
              autoApproveLimit: INITIAL_SETTINGS.autoApproveLimit ?? 200000,
            }}
            onSaveSettings={handleSaveSettings}
          />
        )}
      </main>

      {isCreateOrderOpen && (
        <CreateOrderModal
          orders={orders}
          onClose={() => setIsCreateOrderOpen(false)}
          onCreate={handleCreateOrder}
        />
      )}

      {detailOrder && (
        <OrderDetailModal
          order={detailOrder}
          onClose={() => setDetailOrderId(null)}
          onOpenBuyerPage={handleOpenBuyerPage}
          onOpenTrace={handleOpenTrace}
          onOpenApproval={handleOpenApproval}
        />
      )}
    </div>
  );
}

export default App;