import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Check, ChevronDown,
  CircleHelp, CircleUserRound, Cpu, HardDrive, History, LoaderCircle,
  LockKeyhole, LogOut, Menu, Moon, Network, RefreshCw, Server, ShieldCheck,
  Sun, X,
} from 'lucide-react';

type Sample = {
  sampledAt: number; cpuPercent: number; cpuCores: number[];
  memoryUsed: number; memoryTotal: number; swapUsed: number; swapTotal: number;
  load: [number, number, number]; uptimeSeconds: number;
  networkRxBytes: number; networkTxBytes: number; networkRxPerSec: number; networkTxPerSec: number;
  disks: { mount: string; used: number; total: number; percent: number }[];
  host: { hostname: string; address: string; platform: string; distro: string; release: string; kernel: string; arch: string; timezone: string };
};
type User = { username: string };
type AuditEvent = { id: string; action: string; target: string; ip_address: string | null; outcome: 'success' | 'failure'; reason_code: string | null; occurred_at: number };
type SetupState = { username: string; secret: string; qrDataUrl: string };
type ActionChallenge = { nonce: string; expiresAt: number; action: { title: string; target: string; description: string; destructive: boolean } };
type Range = '1h' | '24h' | '7d';

class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = document.cookie.split('; ').find((part) => part.startsWith('vps_csrf=') || part.startsWith('__Host-vps_csrf='))?.split('=').slice(1).join('=');
    if (csrf) headers.set('X-CSRF-Token', decodeURIComponent(csrf));
  }
  const response = await fetch(path, { ...options, method, headers, credentials: 'include', cache: 'no-store' });
  const body = await response.json().catch(() => ({})) as { error?: { message?: string } } & T;
  if (!response.ok) throw new ApiError(body.error?.message ?? 'The request failed. Try again.', response.status);
  return body as T;
}

function readTheme(): 'dark' | 'light' {
  const stored = localStorage.getItem('vps-panel-theme');
  return stored === 'light' ? 'light' : 'dark';
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => readTheme());
  const [screen, setScreen] = useState<'loading' | 'setup' | 'login' | 'recovery' | 'app'>('loading');
  const [setup, setSetup] = useState<SetupState | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [range, setRange] = useState<Range>('1h');
  const [history, setHistory] = useState<Sample[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [page, setPage] = useState<'overview' | 'audit'>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState<ActionChallenge | null>(null);
  const [actionPassword, setActionPassword] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('vps-panel-theme', theme);
  }, [theme]);

  useEffect(() => {
    let canceled = false;
    const start = async () => {
      try {
        const session = await api<{ user: User; scope: 'admin' | 'setup' }>('/api/auth/session');
        if (canceled) return;
        setUser(session.user);
        if (session.scope === 'setup') {
          const enrollment = await api<SetupState>('/api/setup/enrollment');
          if (!canceled) { setSetup(enrollment); setScreen('setup'); }
        } else if (!canceled) setScreen('app');
      } catch {
        try {
          const status = await api<{ setupRequired: boolean }>('/api/setup/status');
          if (!canceled) setScreen(status.setupRequired ? 'setup' : 'login');
        } catch { if (!canceled) { setError('Could not connect to the VPS panel API.'); setScreen('login'); } }
      }
    };
    void start();
    return () => { canceled = true; };
  }, []);

  const loadDashboard = useCallback(async () => {
    const [dashboard, trend, audit] = await Promise.all([
      api<{ sample: Sample; live: boolean }>('/api/dashboard'),
      api<{ samples: Sample[] }>(`/api/metrics/history?range=${range}`),
      api<{ events: AuditEvent[] }>('/api/audit'),
    ]);
    setSample(dashboard.sample);
    setLive(dashboard.live);
    setHistory(trend.samples);
    setAuditEvents(audit.events);
  }, [range]);

  useEffect(() => {
    if (screen !== 'app') return;
    void loadDashboard().catch((reason: unknown) => setError(errorMessage(reason)));
  }, [screen, loadDashboard]);

  useEffect(() => {
    if (screen !== 'app') return;
    let socket: WebSocket | undefined;
    let canceled = false;
    let retry: number | undefined;
    const connect = () => {
      if (canceled || document.hidden) return;
      const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
      socket = new WebSocket(`${scheme}//${location.host}/api/stream/stats`);
      socket.onopen = () => setLive(true);
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as { sample: Sample };
          setSample(message.sample);
          setLive(Date.now() - message.sample.sampledAt < 25_000);
          setHistory((previous) => [...previous.slice(-898), message.sample]);
        } catch { /* Ignore malformed telemetry frames. */ }
      };
      socket.onclose = () => {
        setLive(false);
        if (!canceled && !document.hidden) retry = window.setTimeout(connect, 2500);
      };
      socket.onerror = () => socket?.close();
    };
    const visibility = () => {
      if (document.hidden) { socket?.close(); setLive(false); }
      else if (!socket || socket.readyState > WebSocket.OPEN) connect();
    };
    connect();
    document.addEventListener('visibilitychange', visibility);
    return () => { canceled = true; if (retry) clearTimeout(retry); socket?.close(); document.removeEventListener('visibilitychange', visibility); };
  }, [screen]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const beginSetup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setLoading(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await api<SetupState>('/api/setup/start', { method: 'POST', body: JSON.stringify({
        bootstrapToken: data.get('bootstrapToken'), username: data.get('username'), password: data.get('password'),
      }) });
      setSetup(result); setUser({ username: result.username });
      setToast('Authenticator enrollment started. Add the account before continuing.');
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setLoading(false); }
  };

  const completeSetup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!setup) return;
    setError(''); setLoading(true);
    const data = new FormData(event.currentTarget);
    try {
      const challenge = await api<{ nonce: string }>('/api/setup/challenge', { method: 'POST', body: JSON.stringify({}) });
      const result = await api<{ recoveryCodes: string[]; user: User }>('/api/setup/complete', { method: 'POST', body: JSON.stringify({
        nonce: challenge.nonce, vpsPassword: data.get('vpsPassword'), totpCode: data.get('totpCode'),
      }) });
      setRecoveryCodes(result.recoveryCodes); setUser(result.user); setScreen('recovery');
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setLoading(false); }
  };

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setLoading(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await api<{ user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify({
        username: data.get('username'), password: data.get('password'),
        totpCode: data.get('totpCode') || undefined, recoveryCode: data.get('recoveryCode') || undefined,
      }) });
      setUser(result.user); setScreen('app'); setError('');
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setLoading(false); }
  };

  const signOut = async () => {
    try { await api('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) }); }
    catch { /* Expired sessions still return the browser to the sign-in screen. */ }
    setUser(null); setScreen('login'); setPage('overview'); setSample(null); setError('');
  };

  const requestRefresh = async () => {
    setError(''); setActionPassword(''); setActionBusy(true);
    try {
      const challenge = await api<ActionChallenge>('/api/actions/challenge', { method: 'POST', body: JSON.stringify({ action: 'metrics.refresh', parameters: {} }) });
      setModal(challenge);
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setActionBusy(false); }
  };

  const executeRefresh = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!modal) return;
    setActionBusy(true); setError('');
    const nonce = modal.nonce;
    try {
      const result = await api<{ message: string }>('/api/actions/execute', { method: 'POST', body: JSON.stringify({
        approval: { nonce, action: 'metrics.refresh', parameters: {}, vpsPassword: actionPassword },
      }) });
      setToast(result.message); setModal(null); setActionPassword('');
      await loadDashboard();
    } catch (reason) {
      setError(errorMessage(reason));
      setActionPassword('');
      if (reason instanceof ApiError && [401, 409, 423].includes(reason.status)) setModal(null);
    } finally { setActionBusy(false); }
  };

  const finishRecovery = async () => {
    setRecoveryCodes([]); setScreen('app');
    try { await loadDashboard(); } catch (reason) { setError(errorMessage(reason)); }
  };

  const currentClock = useMemo(() => sample ? new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: sample.host.timezone || 'Asia/Kolkata',
  }).format(new Date(sample.sampledAt)) : '--:--:--', [sample]);

  if (screen === 'loading') return <main className="loading-screen"><LoaderCircle className="spin" size={24} /><span>Securing your panel session…</span></main>;
  if (screen === 'setup') return <SetupPage setup={setup} error={error} loading={loading} onStart={beginSetup} onComplete={completeSetup} />;
  if (screen === 'login') return <LoginPage error={error} loading={loading} theme={theme} onTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} onSubmit={signIn} />;
  if (screen === 'recovery') return <RecoveryPage username={user?.username ?? ''} codes={recoveryCodes} onContinue={finishRecovery} />;

  return <div className="panel-shell">
    {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Server size={18} /></div><div><strong>Northstar</strong><span>VPS CONTROL</span></div><button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileNav(false)}><X size={18} /></button></div>
      <div className="server-switch"><span className="server-pulse" /><div><small>MANAGED SERVER</small><strong>{sample?.host.hostname ?? 'Connecting…'}</strong></div><ChevronDown size={15} /></div>
      <div className="nav-label">OVERVIEW</div>
      <nav aria-label="Main navigation">
        <button className={`nav-link ${page === 'overview' ? 'active' : ''}`} onClick={() => { setPage('overview'); setMobileNav(false); }}><Activity size={17} /><span>Dashboard</span></button>
        <button className={`nav-link ${page === 'audit' ? 'active' : ''}`} onClick={() => { setPage('audit'); setMobileNav(false); }}><History size={17} /><span>Audit log</span></button>
      </nav>
      <div className="nav-label nav-label-spaced">COMING IN NEXT PHASES</div>
      <div className="nav-disabled"><span>Projects & processes</span><small>02</small></div>
      <div className="nav-disabled"><span>Ports & firewall</span><small>02</small></div>
      <div className="nav-disabled"><span>Logs & storage</span><small>03–04</small></div>
      <div className="sidebar-spacer" />
      <div className="sidebar-security"><ShieldCheck size={16} /><div><strong>Protected session</strong><span>Action checks are always on</span></div></div>
      <button className="profile-button" onClick={() => void signOut()}><span className="avatar"><CircleUserRound size={19} /></span><span className="profile-name"><strong>{user?.username ?? 'Administrator'}</strong><small>Administrator</small></span><LogOut size={17} /><span className="sr-only">Sign out</span></button>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
        <div className="breadcrumb"><span>VPS Panel</span><span className="crumb-divider">/</span><strong>{page === 'overview' ? 'Overview' : 'Audit log'}</strong></div>
        <div className="topbar-actions"><div className={`live-indicator ${live ? 'is-live' : 'is-stale'}`}><span />{live ? 'LIVE' : 'CONNECTING'}</div><span className="clock">{currentClock} <small>{sample?.host.timezone ?? 'Asia/Kolkata'}</small></span><button className="icon-button theme-toggle" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button><button className="icon-button top-help" aria-label="About this panel" title="This panel is read-only until each action is approved with your VPS password."><CircleHelp size={18} /></button></div>
      </header>
      {error && <div className="global-alert" role="alert"><AlertTriangle size={17} /><span>{error}</span><button className="alert-dismiss" aria-label="Dismiss" onClick={() => setError('')}><X size={16} /></button></div>}
      {page === 'overview' ? <Dashboard sample={sample} history={history} range={range} setRange={setRange} auditEvents={auditEvents} onRefresh={() => void requestRefresh()} actionBusy={actionBusy} /> : <AuditPage events={auditEvents} />}
    </main>
    {modal && <ActionModal challenge={modal} password={actionPassword} setPassword={setActionPassword} busy={actionBusy} error={error} onClose={() => { setModal(null); setActionPassword(''); setError(''); }} onSubmit={executeRefresh} />}
    {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
  </div>;
}

function SetupPage({ setup, error, loading, onStart, onComplete }: { setup: SetupState | null; error: string; loading: boolean; onStart: (event: React.FormEvent<HTMLFormElement>) => void; onComplete: (event: React.FormEvent<HTMLFormElement>) => void }) {
  return <main className="auth-wrap">
    <div className="auth-panel setup-panel">
      <div className="auth-brand"><div className="brand-mark"><Server size={18} /></div><span>Northstar <small>VPS CONTROL</small></span></div>
      <div className="auth-eyebrow"><ShieldCheck size={15} /> FIRST-TIME SECURE SETUP</div>
      <h1>{setup ? 'Protect your administrator account' : 'Create your panel administrator'}</h1>
      <p className="auth-copy">Your first login requires an authenticator app. Server-changing controls stay locked behind your VPS password every time.</p>
      {!setup ? <form className="form-stack" onSubmit={onStart}>
        <Field label="One-time setup token"><input name="bootstrapToken" autoComplete="off" required placeholder="Paste the token from your server shell" /></Field>
        <Field label="Panel username"><input name="username" autoComplete="username" required minLength={3} maxLength={48} pattern="[A-Za-z0-9._-]+" placeholder="admin" /></Field>
        <Field label="Panel password"><input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} placeholder="At least 12 characters" /></Field>
        <ActionButton busy={loading}>Begin secure setup</ActionButton>
      </form> : <>
        <div className="setup-steps"><span className="step-done"><Check size={13} /> Account</span><span className="step-current">2 <small>Authenticator</small></span><span>3 <small>Confirm</small></span></div>
        <div className="qr-layout"><div className="qr-frame"><img src={setup.qrDataUrl} alt="Authenticator enrollment QR code" width="200" height="200" /></div><div className="qr-instructions"><h2>Scan with your authenticator</h2><p>Use Google Authenticator, 1Password, or another TOTP app. This secret is shown only during setup.</p><label className="secret-label" htmlFor="totp-secret">Manual key</label><code id="totp-secret" className="secret-code">{setup.secret}</code></div></div>
        <form className="form-stack" onSubmit={onComplete}>
          <Field label="Current authenticator code"><input name="totpCode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="6-digit code" /></Field>
          <Field label="VPS account password"><input name="vpsPassword" type="password" autoComplete="new-password" required maxLength={256} placeholder="Required to activate the admin account" /></Field>
          <p className="field-hint">This one-time check proves access to the VPS account and enables TOTP. We discard the password after this request.</p>
          <ActionButton busy={loading}>Verify and finish setup</ActionButton>
        </form>
      </>}
      {error && <div className="form-error" role="alert"><AlertTriangle size={16} />{error}</div>}
      <p className="auth-footnote"><LockKeyhole size={14} /> Setup links expire after 10 minutes. HTTPS is required on a deployed panel.</p>
    </div>
  </main>;
}

function LoginPage({ error, loading, theme, onTheme, onSubmit }: { error: string; loading: boolean; theme: 'dark' | 'light'; onTheme: () => void; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void }) {
  const [recovery, setRecovery] = useState(false);
  return <main className="auth-wrap">
    <div className="auth-panel login-panel">
      <div className="auth-panel-tools"><button className="icon-button theme-toggle" aria-label="Toggle theme" onClick={onTheme}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button></div>
      <div className="auth-brand"><div className="brand-mark"><Server size={18} /></div><span>Northstar <small>VPS CONTROL</small></span></div>
      <div className="auth-eyebrow"><LockKeyhole size={15} /> SECURE ADMIN ACCESS</div>
      <h1>Welcome back</h1>
      <p className="auth-copy">Sign in to view your server. Any action that changes the VPS asks for your VPS password again.</p>
      <form className="form-stack" onSubmit={onSubmit}>
        <Field label="Username"><input name="username" autoComplete="username" required minLength={3} maxLength={48} placeholder="Your panel username" /></Field>
        <Field label="Panel password"><input name="password" type="password" autoComplete="current-password" required minLength={12} maxLength={128} placeholder="Your panel password" /></Field>
        {!recovery ? <Field label="Authenticator code"><input name="totpCode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="6-digit code" /></Field> : <Field label="Recovery code"><input name="recoveryCode" autoComplete="off" required maxLength={32} placeholder="Single-use recovery code" /></Field>}
        <ActionButton busy={loading}>Sign in securely</ActionButton>
      </form>
      <button className="text-button recovery-toggle" onClick={() => setRecovery(!recovery)}>{recovery ? 'Use authenticator code' : 'Use a recovery code'}</button>
      {error && <div className="form-error" role="alert"><AlertTriangle size={16} />{error}</div>}
      <div className="auth-security-note"><ShieldCheck size={17} /><span><strong>Every server action is verified</strong><small>Your panel password never grants write access by itself.</small></span></div>
    </div>
  </main>;
}

function RecoveryPage({ username, codes, onContinue }: { username: string; codes: string[]; onContinue: () => void }) {
  const [copied, setCopied] = useState(false);
  return <main className="auth-wrap"><section className="auth-panel recovery-panel">
    <div className="auth-brand"><div className="brand-mark"><ShieldCheck size={18} /></div><span>Northstar <small>VPS CONTROL</small></span></div>
    <div className="auth-eyebrow"><Check size={15} /> ENCRYPTION AND MFA ENABLED</div>
    <h1>Save your recovery codes</h1>
    <p className="auth-copy">These codes are shown once. Store them somewhere private. Each code can be used one time if you lose your authenticator.</p>
    <div className="recovery-grid">{codes.map((code) => <code key={code}>{code}</code>)}</div>
    <div className="recovery-actions"><button className="secondary-button" onClick={() => { void navigator.clipboard.writeText(codes.join('\n')); setCopied(true); }}><ArrowDownToLine size={16} />{copied ? 'Copied' : 'Copy codes'}</button><button className="primary-button" onClick={onContinue}>Continue to dashboard</button></div>
    <p className="auth-footnote"><CircleUserRound size={14} /> Administrator: {username}</p>
  </section></main>;
}

function Dashboard({ sample, history, range, setRange, auditEvents, onRefresh, actionBusy }: { sample: Sample | null; history: Sample[]; range: Range; setRange: (range: Range) => void; auditEvents: AuditEvent[]; onRefresh: () => void; actionBusy: boolean }) {
  const memPct = sample ? percent(sample.memoryUsed, sample.memoryTotal) : 0;
  const swapPct = sample ? percent(sample.swapUsed, sample.swapTotal) : 0;
  const mainDisk = sample?.disks.slice().sort((a, b) => b.total - a.total)[0];
  const networkMax = Math.max(1, ...history.map((item) => Math.max(item.networkRxPerSec, item.networkTxPerSec)));
  return <div className="content-wrap">
    <div className="page-heading"><div><div className="eyebrow">SERVER HEALTH <span className="eyebrow-dot" /></div><h1>Host overview</h1><p>Live system telemetry for your VPS.</p></div><button className="secondary-button refresh-button" onClick={onRefresh} disabled={actionBusy}><RefreshCw size={16} className={actionBusy ? 'spin' : ''} />{actionBusy ? 'Preparing…' : 'Protected refresh'}</button></div>
    <section className="metric-grid" aria-label="Key server metrics">
      <MetricCard icon={<Cpu size={17} />} label="CPU usage" value={sample ? `${sample.cpuPercent.toFixed(1)}%` : '—'} sub={sample ? `${sample.cpuCores.length} logical cores` : 'Waiting for sample'} tone={tone(sample?.cpuPercent ?? 0)} progress={sample?.cpuPercent ?? 0} />
      <MetricCard icon={<Activity size={17} />} label="Memory" value={sample ? `${memPct.toFixed(1)}%` : '—'} sub={sample ? `${bytes(sample.memoryUsed)} of ${bytes(sample.memoryTotal)}` : 'Waiting for sample'} tone={tone(memPct)} progress={memPct} />
      <MetricCard icon={<HardDrive size={17} />} label="Primary disk" value={mainDisk ? `${mainDisk.percent.toFixed(1)}%` : '—'} sub={mainDisk ? `${bytes(mainDisk.used)} of ${bytes(mainDisk.total)} · ${mainDisk.mount}` : 'No disk sample'} tone={tone(mainDisk?.percent ?? 0)} progress={mainDisk?.percent ?? 0} />
      <MetricCard icon={<Activity size={17} />} label="Load average" value={sample ? sample.load[0].toFixed(2) : '—'} sub={sample ? `5 min ${sample.load[1].toFixed(2)} · 15 min ${sample.load[2].toFixed(2)}` : 'Waiting for sample'} />
    </section>

    <section className="dashboard-grid">
      <article className="panel-card chart-card"><div className="card-heading"><div><div className="card-kicker">PERFORMANCE</div><h2>CPU and memory</h2></div><div className="range-group" role="group" aria-label="Chart time range">{(['1h', '24h', '7d'] as const).map((item) => <button key={item} className={range === item ? 'selected' : ''} onClick={() => setRange(item)} aria-pressed={range === item}>{item}</button>)}</div></div><LineChart samples={history} /><div className="chart-legend"><span><i className="legend-cpu" /> CPU</span><span><i className="legend-memory" /> Memory</span><small>{history.length ? `${history.length} samples · ${sample ? new Date(sample.sampledAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : ''}` : 'Waiting for history'}</small></div></article>
      <article className="panel-card host-card"><div className="card-heading"><div><div className="card-kicker">SYSTEM</div><h2>Host details</h2></div><span className="health-tag"><span />{sample ? 'Healthy' : 'Collecting'}</span></div><div className="host-list">
        <InfoRow label="Hostname" value={sample?.host.hostname ?? '—'} /><InfoRow label="Public IPv4" value={sample?.host.address ?? '—'} /><InfoRow label="Operating system" value={sample ? `${sample.host.distro} ${sample.host.release}` : '—'} /><InfoRow label="Kernel" value={sample?.host.kernel ?? '—'} /><InfoRow label="Architecture" value={sample?.host.arch ?? '—'} /><InfoRow label="Uptime" value={sample ? duration(sample.uptimeSeconds) : '—'} /><InfoRow label="Timezone" value={sample?.host.timezone ?? 'Asia/Kolkata'} />
      </div><div className="host-note"><ShieldCheck size={15} /><span>Telemetry sampled every 10 seconds. Data older than 7 days is removed.</span></div></article>
    </section>

    <section className="dashboard-grid lower-grid">
      <article className="panel-card resource-card"><div className="card-heading"><div><div className="card-kicker">RESOURCES</div><h2>Memory and swap</h2></div><span className="card-note">Live</span></div>
        <ResourceBar label="RAM" value={memPct} detail={sample ? `${bytes(sample.memoryUsed)} / ${bytes(sample.memoryTotal)}` : '—'} />
        <ResourceBar label="Swap" value={swapPct} detail={sample?.swapTotal ? `${bytes(sample.swapUsed)} / ${bytes(sample.swapTotal)}` : 'Not configured'} />
        <div className="core-title">PER-CORE CPU</div><div className="cores-grid">{sample?.cpuCores.map((value, index) => <div className="core" key={index}><div className="core-bar"><span style={{ height: `${value}%` }} /></div><small>C{index + 1}</small><b>{value.toFixed(0)}%</b></div>) ?? <span className="muted">Waiting for sample…</span>}</div>
      </article>
      <article className="panel-card network-card"><div className="card-heading"><div><div className="card-kicker">NETWORK</div><h2>Traffic</h2></div><Network size={18} className="card-icon" /></div>
        <div className="network-stats"><div><span><ArrowDownToLine size={15} /> Inbound</span><strong>{sample ? `${rate(sample.networkRxPerSec)}/s` : '—'}</strong><small>{sample ? `${bytes(sample.networkRxBytes)} total` : '—'}</small></div><div><span><ArrowUpFromLine size={15} /> Outbound</span><strong>{sample ? `${rate(sample.networkTxPerSec)}/s` : '—'}</strong><small>{sample ? `${bytes(sample.networkTxBytes)} total` : '—'}</small></div></div>
        <div className="traffic-chart"><TrafficChart samples={history} max={networkMax} /></div><div className="chart-legend"><span><i className="legend-cpu" /> In</span><span><i className="legend-memory" /> Out</span><small>Interface totals</small></div>
      </article>
    </section>

    <section className="panel-card audit-preview"><div className="card-heading"><div><div className="card-kicker">SECURITY ACTIVITY</div><h2>Recent events</h2></div><span className="card-note">Latest 5</span></div>{auditEvents.length ? <div className="audit-list">{auditEvents.slice(0, 5).map((event) => <AuditRow event={event} key={event.id} />)}</div> : <div className="empty-state"><ShieldCheck size={20} /><span>No security events have been recorded yet.</span></div>}</section>
    <footer className="footer-note"><span>Local telemetry only · Session activity is audited</span><span>Panel time: {sample ? new Date(sample.sampledAt).toLocaleString(undefined, { timeZone: sample.host.timezone || 'Asia/Kolkata' }) : '—'}</span></footer>
  </div>;
}

function MetricCard({ icon, label, value, sub, progress, tone: colorTone }: { icon: React.ReactNode; label: string; value: string; sub: string; progress?: number; tone?: string }) {
  return <article className="metric-card"><div className="metric-top"><span className="metric-icon">{icon}</span><span className="metric-label">{label}</span>{colorTone && <span className={`metric-dot ${colorTone}`} />}</div><strong className="metric-value">{value}</strong><div className="metric-bottom"><span>{sub}</span>{progress !== undefined && <span className={`metric-line ${colorTone}`}><i style={{ width: `${Math.max(2, Math.min(progress, 100))}%` }} /></span>}</div></article>;
}

function LineChart({ samples }: { samples: Sample[] }) {
  const points = samples.slice(-100);
  const point = (value: number, index: number) => `${points.length <= 1 ? 50 : (index / (points.length - 1)) * 1000},${196 - Math.max(0, Math.min(value, 100)) * 1.7}`;
  const cpu = points.map((item, index) => point(item.cpuPercent, index)).join(' ');
  const mem = points.map((item, index) => point(percent(item.memoryUsed, item.memoryTotal), index)).join(' ');
  return <div className="line-chart"><div className="chart-y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><svg viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="CPU and memory usage history"><defs><linearGradient id="cpu-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--green)" stopOpacity=".2" /><stop offset="100%" stopColor="var(--green)" stopOpacity="0" /></linearGradient></defs><path className="chart-gridline" d="M0 26H1000 M0 68H1000 M0 111H1000 M0 153H1000 M0 196H1000" />{points.length > 1 && <><polyline points={`0,196 ${cpu} 1000,196`} fill="url(#cpu-fill)" stroke="none" /><polyline points={cpu} className="line-cpu" /><polyline points={mem} className="line-memory" /></>}</svg>{points.length < 2 && <div className="chart-empty">Collecting telemetry history…</div>}</div>;
}

function TrafficChart({ samples, max }: { samples: Sample[]; max: number }) {
  const points = samples.slice(-60);
  const path = (key: 'networkRxPerSec' | 'networkTxPerSec') => points.map((sample, index) => `${points.length < 2 ? 50 : index / (points.length - 1) * 400},${92 - Math.min(1, sample[key] / max) * 78}`).join(' ');
  return <svg viewBox="0 0 400 100" preserveAspectRatio="none" role="img" aria-label="Inbound and outbound network throughput"><path className="chart-gridline" d="M0 14H400 M0 52H400 M0 92H400" />{points.length > 1 && <><polyline points={path('networkRxPerSec')} className="line-cpu" /><polyline points={path('networkTxPerSec')} className="line-memory" /></>}</svg>;
}

function ResourceBar({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <div className="resource-row"><div className="resource-label"><span>{label}</span><strong>{detail}</strong></div><div className="resource-track"><span className={tone(value)} style={{ width: `${Math.max(0, Math.min(value, 100))}%` }} /></div><small>{value.toFixed(1)}%</small></div>;
}

function InfoRow({ label, value }: { label: string; value: string }) { return <div className="info-row"><span>{label}</span><strong title={value}>{value}</strong></div>; }

function AuditPage({ events }: { events: AuditEvent[] }) {
  return <div className="content-wrap"><div className="page-heading"><div><div className="eyebrow">SECURITY</div><h1>Audit log</h1><p>Recent sign-ins, action approvals, and security outcomes.</p></div></div><section className="panel-card audit-page-card"><div className="audit-table-head"><span>EVENT</span><span>TARGET</span><span>RESULT</span><span>TIME</span></div>{events.length ? events.map((event) => <AuditRow event={event} key={event.id} detailed />) : <div className="empty-state"><History size={20} /><span>No audit events yet. Sign-in and protected action attempts will appear here.</span></div>}</section><p className="audit-privacy"><LockKeyhole size={14} /> Passwords, TOTP codes, session tokens, and recovery codes are never included in this log.</p></div>;
}

function AuditRow({ event, detailed = false }: { event: AuditEvent; detailed?: boolean }) {
  return <div className={`audit-row ${detailed ? 'audit-row-detailed' : ''}`}><div className="audit-event"><span className={`event-dot ${event.outcome}`} /><span><strong>{event.action.replaceAll('.', ' ')}</strong>{detailed && event.reason_code && <small>{event.reason_code.replaceAll('_', ' ')}</small>}</span></div><span className="audit-target">{event.target}{detailed && event.ip_address ? <small>{event.ip_address}</small> : null}</span><span className={`result-pill ${event.outcome}`}>{event.outcome === 'success' ? 'Success' : 'Failed'}</span><time dateTime={new Date(event.occurred_at).toISOString()}>{new Date(event.occurred_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></div>;
}

function ActionModal({ challenge, password, setPassword, busy, error, onClose, onSubmit }: { challenge: ActionChallenge; password: string; setPassword: (value: string) => void; busy: boolean; error: string; onClose: () => void; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}><section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="action-title"><button className="icon-button modal-close" aria-label="Close confirmation" onClick={onClose} disabled={busy}><X size={18} /></button><div className="modal-icon"><LockKeyhole size={20} /></div><div className="eyebrow">PASSWORD REQUIRED FOR THIS ACTION</div><h2 id="action-title">{challenge.action.title}</h2><div className="action-summary"><span>Target</span><strong>{challenge.action.target}</strong></div><p>{challenge.action.description}</p><form onSubmit={onSubmit}><Field label="VPS account password"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required autoFocus maxLength={256} /></Field><p className="field-hint">Verified for this request only. It is not saved or reused.</p>{error && <div className="form-error" role="alert"><AlertTriangle size={15} />{error}</div>}<div className="modal-actions"><button className="secondary-button" type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="primary-button" type="submit" disabled={busy || !password}>{busy ? <><LoaderCircle size={16} className="spin" />Checking…</> : <><LockKeyhole size={16} />Confirm once</>}</button></div></form></section></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }
function ActionButton({ busy, children }: { busy: boolean; children: React.ReactNode }) { return <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? <><LoaderCircle size={17} className="spin" />Working…</> : children}</button>; }
function errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'The request failed. Try again.'; }
function percent(value: number, total: number): number { return total > 0 ? Math.max(0, Math.min(100, value / total * 100)) : 0; }
function tone(value: number): string { return value >= 90 ? 'critical' : value >= 75 ? 'warning' : 'good'; }
function bytes(value: number): string { if (!Number.isFinite(value) || value < 0) return '—'; const units = ['B', 'KB', 'MB', 'GB', 'TB']; let amount = value; let index = 0; while (amount >= 1024 && index < units.length - 1) { amount /= 1024; index++; } return `${amount.toFixed(index > 0 ? 1 : 0)} ${units[index]}`; }
function rate(value: number): string { return bytes(value); }
function duration(seconds: number): string { const days = Math.floor(seconds / 86_400); const hours = Math.floor((seconds % 86_400) / 3600); const minutes = Math.floor((seconds % 3600) / 60); return days ? `${days}d ${hours}h ${minutes}m` : `${hours}h ${minutes}m`; }
