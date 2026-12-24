import { useState } from 'react';
import { INITIAL_ORDERS, INITIAL_SETTINGS, formatRupiah } from './data/mockData';
import Sidebar from './components/Sidebar';
import OrdersPage from './components/OrdersPage';
import ApprovalQueue from './components/ApprovalQueue';
import AgentTrace from './components/AgentTrace';
import BankMutations from './components/BankMutations';
import CreateOrderModal from './components/CreateOrderModal';
import BuyerPayment from './components/BuyerPayment';
import AssistantPage from './components/AssistantPage';
import EvaluationPage from './components/EvaluationPage';
import SettingsPage from './components/SettingsPage';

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
  const [activeMenu, setActiveMenu] = useState('pesanan');
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [mutations, setMutations] = useState(INITIAL_BANK_MUTATIONS);
  const [selectedOrderId, setSelectedOrderId] = useState('A103');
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

  const handleOpenBuyerPage = (orderId) => {
    const preferredOrderId =
      orderId ||
      orders.find((order) => order.status === 'menunggu_bukti')?.id ||
      orders[0]?.id ||
      'A105';
    setBuyerOrderId(preferredOrderId);
    setIsBuyerViewOpen(true);
    setNotice(null);
  };

  const handleOpenOrderAction = (orderId, targetMenu) => {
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
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: 'perlu_keputusan',
              queueSummary: 'Bukti baru diunggah — perlu cek mutasi',
              proof: proofPayload,
            }
          : order
      )
    );
    setSelectedOrderId(orderId);
    setNotice({
      text: `Bukti baru untuk pesanan ${orderId} masuk ke Antrean persetujuan.`,
      actionLabel: 'Tinjau sekarang →',
      onAction: () => {
        setIsBuyerViewOpen(false);
        setSelectedOrderId(orderId);
        setActiveMenu('antrean');
        setNotice(null);
      },
    });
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
      text: `Pengaturan toko "${nextSettings.storeName}" diperbarui.`,
    });
  };

  const handleOpenTrace = (orderId) => {
    setSelectedOrderId(orderId);
    setActiveMenu('jejak');
    setNotice(null);
  };

  const handleOpenApproval = (orderId) => {
    setSelectedOrderId(orderId);
    setActiveMenu('antrean');
    setNotice(null);
  };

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

  return (
    <div className="bg-sage text-ink flex min-h-screen flex-col md:flex-row">
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={(menuId) => {
          setActiveMenu(menuId);
          setNotice(null);
        }}
        queueCount={queueCount}
        storeName={settings.storeName}
        onOpenBuyerPage={() => handleOpenBuyerPage()}
      />

      <main className="min-w-0 flex-1 px-5 py-6 md:px-10 md:py-8">
        {notice && (
          <div className="border-ink bg-paper mb-5 flex flex-wrap items-center justify-between gap-4 border-l-4 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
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
              className="text-ink-muted hover:text-ink text-base leading-none font-bold"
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
            defaultSettings={INITIAL_SETTINGS}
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
    </div>
  );
}

export default App;