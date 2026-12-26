import { useState } from 'react';

const DEMO_EMAIL = 'demo@cekbayar.id';
const DEMO_PASSWORD = 'demo1234';

function DemoLoginPage({ storeName, onLogin, onOpenBuyerPage }) {
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState('');

  const handleInstantDemo = () => {
    setError('');
    onLogin({
      name: 'Pemilik Toko Demo',
      email: DEMO_EMAIL,
      role: 'demo',
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Masukkan alamat email yang valid.');
      return;
    }

    if (cleanPassword.length < 4) {
      setError('Kata sandi minimal 4 karakter.');
      return;
    }

    setError('');
    onLogin({
      name: cleanEmail === DEMO_EMAIL ? 'Pemilik Toko Demo' : cleanEmail,
      email: cleanEmail,
      role: 'demo',
    });
  };

  return (
    <div className="bg-sage text-ink flex min-h-screen items-center justify-center p-5">
      <div className="border-ledge grid w-full max-w-4xl grid-cols-1 overflow-hidden border-b-[3px] md:grid-cols-[1fr_1.15fr]">
        {/* Panel kiri: identitas CekBayar */}
        <section className="bg-forest text-sidebar-text flex flex-col justify-between p-7 md:p-9">
          <div>
            <p className="font-display text-paper text-[44px] leading-none font-extrabold tracking-tight">
              CekBayar
            </p>
            <p className="text-sidebar-text mt-4 text-[13px] leading-relaxed">
              Agen AI verifikasi bukti transfer manual untuk penjual online
              kecil. Bukti dicocokkan dengan mutasi bank, dan kasus berisiko
              selalu berhenti di pemilik toko.
            </p>
          </div>

          <div className="border-sidebar-text/25 mt-8 border-t border-dashed pt-5 text-xs">
            <p className="text-paper font-bold">Akun demo siap pakai (juri)</p>
            <p className="text-sidebar-text mt-2 tabular-nums">
              Email: <span className="text-paper">{DEMO_EMAIL}</span>
            </p>
            <p className="text-sidebar-text mt-1 tabular-nums">
              Sandi: <span className="text-paper">{DEMO_PASSWORD}</span>
            </p>
            <p className="text-sidebar-text/75 mt-3 leading-relaxed">
              Toko aktif: {storeName}. Seluruh data di sesi ini bersifat
              sintetis.
            </p>
          </div>
        </section>

        {/* Panel kanan: form masuk & tombol 1 klik */}
        <section className="bg-paper p-7 md:p-9">
          <h1 className="font-display text-ink text-[34px] leading-none font-extrabold tracking-tight">
            Masuk ke dasbor
          </h1>
          <p className="text-ink-muted mt-2 text-xs leading-relaxed">
            Gunakan tombol satu klik di bawah untuk langsung mencoba semua fitur
            demo tanpa registrasi.
          </p>

          <button
            type="button"
            onClick={handleInstantDemo}
            className="border-forest bg-forest font-display text-paper hover:bg-forest-hover hover:border-forest-hover focus-visible:outline-forest mt-6 w-full border-2 py-3.5 text-xl leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Masuk dengan akun demo
          </button>

          <div className="border-rule-dashed text-ink-muted my-6 flex items-center gap-3 text-[11px]">
            <span className="border-rule-dashed flex-1 border-t border-dashed" />
            <span>atau masuk manual</span>
            <span className="border-rule-dashed flex-1 border-t border-dashed" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                autoComplete="username"
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-ink-muted mb-1.5 block font-semibold">
                Kata sandi
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                autoComplete="current-password"
                className="border-ink bg-paper text-ink focus:border-forest w-full border px-3 py-2 text-[13px] focus:outline-none"
              />
            </label>

            {error && (
              <p className="text-status-danger text-xs font-semibold">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="border-ink bg-paper font-display text-ink hover:bg-paper-muted focus-visible:outline-forest w-full border-2 py-2.5 text-lg leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Masuk
            </button>
          </form>

          <div className="border-rule-dashed mt-6 border-t border-dashed pt-4 text-xs">
            <button
              type="button"
              onClick={onOpenBuyerPage}
              className="text-forest focus-visible:outline-forest font-semibold underline underline-offset-4 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Lihat halaman bayar pembeli (tanpa login) →
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default DemoLoginPage;