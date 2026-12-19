import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Check, ChevronDown,
  CircleHelp, CircleUserRound, Cpu, HardDrive, History, LoaderCircle,
  LockKeyhole, LogOut, Menu, Moon, Network, RefreshCw, Server, ShieldCheck, Terminal as TerminalIcon, Settings, Container, Globe, CalendarClock, Package,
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
type ActionChallenge = { nonce: string; expiresAt: number; action: { action: string; title: string; target: string; description: string; destructive: boolean }; parameters: Record<string, unknown> };
type Range = '1h' | '24h' | '7d';
type PanelPage = 'overview' | 'projects' | 'ports' | 'firewall' | 'logs' | 'storage' | 'docker' | 'nginx' | 'cron' | 'apt' | 'backups' | 'terminal' | 'settings' | 'audit';
type Project = { id: string; kind: 'pm2' | 'systemd' | 'docker'; name: string; status: string; pid: number | null; cpuPercent: number | null; memoryBytes: number | null; uptimeSeconds: number | null; restarts: number | null; workingDirectory: string | null; ports: number[]; image?: string };
type Listener = { id: string; protocol: string; address: string; port: number; pid: number | null; process: string; exposure: 'local' | 'public' | 'private'; warning: boolean; projectName: string | null };
type Firewall = { available: boolean; status: 'active' | 'inactive' | 'unknown'; sshPort: number; panelHttpsPort: number; rules: { id: number; fingerprint: string; summary: string; action: string; protected: boolean; deletable: boolean; port: number | null; protocol: string }[]; fail2ban: { available: boolean; jails: { name: string; bannedIps: string[] }[] }; message?: string; sampledAt: number };
type LogSource = { id: string; name: string; kind: 'pm2' | 'systemd' | 'docker' | 'nginx' | 'file'; project?: string };
type StorageRoot = { id: string; name: string; path: string; available: boolean };
type StorageEntry = { name: string; path: string; kind: 'file' | 'directory'; size: number | null; modifiedAt: number; extension: string };
type StorageUsage = { roots: { id: string; name: string; bytes: number; files: number; folders: number; truncated: boolean }[]; largestFiles: { rootId: string; path: string; size: number }[]; sampledAt: number };
type CleanupPreview = { cards: { kind: string; title: string; available: boolean; count: number; bytes: number | null; targets: string[]; note: string }[]; candidates: { id: string; path: string; size: number; modifiedAt: number }[]; sampledAt: number };
type DockerView = { containers: Project[]; images: { id: string; repository: string; tag: string; size: string; dangling: boolean }[]; volumes: { name: string; driver: string }[]; composeProjects: { name: string; status: string; configFiles: string }[] };
type BackupView = { backups: { filename: string; rootId: string; path: string; createdAt: number; sizeBytes: number; available: boolean }[]; backupRoot: string; backupRootAvailable: boolean; timezone: string; schedule: { enabled: boolean; rootId: string; path: string; time: string } | null };

class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }
const MonacoEditor = lazy(() => import('./MonacoEditor.js'));
const TerminalPanel = lazy(() => import('./TerminalPanel.js'));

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
  const [page, setPage] = useState<PanelPage>('overview');
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectWarnings, setProjectWarnings] = useState<string[]>([]);
  const [ports, setPorts] = useState<Listener[]>([]);
  const [firewall, setFirewall] = useState<Firewall | null>(null);
  const [logSources, setLogSources] = useState<LogSource[]>([]);
  const [selectedLog, setSelectedLog] = useState('');
  const [logLines, setLogLines] = useState<string[]>([]);
  const [logSearch, setLogSearch] = useState('');
  const [logLevel, setLogLevel] = useState('all');
  const [logPaused, setLogPaused] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const logPaneRef = useRef<HTMLDivElement>(null);
  const logPausedRef = useRef(false);
  const [storageRoots, setStorageRoots] = useState<StorageRoot[]>([]);
  const [storageRootId, setStorageRootId] = useState('');
  const [storagePath, setStoragePath] = useState('');
  const [storageEntries, setStorageEntries] = useState<StorageEntry[]>([]);
  const [storageUsage, setStorageUsage] = useState<StorageUsage | null>(null);
  const [cleanupPreview, setCleanupPreview] = useState<CleanupPreview | null>(null);
  const [terminalEnabled, setTerminalEnabled] = useState(false);
  const [terminalTicket, setTerminalTicket] = useState('');
  const [dockerView, setDockerView] = useState<DockerView | null>(null);
  const [nginxSites, setNginxSites] = useState<string[]>([]);
  const [nginxForm, setNginxForm] = useState({ domain: '', port: '', email: '' });
  const [nginxTestResult, setNginxTestResult] = useState('');
  const [cronContent, setCronContent] = useState('');
  const [aptPackages, setAptPackages] = useState<string[]>([]);
  const [aptSelected, setAptSelected] = useState<string[]>([]);
  const [backupView, setBackupView] = useState<BackupView | null>(null);
  const [backupRootId, setBackupRootId] = useState('');
  const [backupPath, setBackupPath] = useState('');
  const [backupTime, setBackupTime] = useState('02:30');
  const [storageEntryLoading, setStorageEntryLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [fileNameInput, setFileNameInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState<ActionChallenge | null>(null);
  const [actionPassword, setActionPassword] = useState('');
  const [actionTotp, setActionTotp] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [inventoryLoading, setInventoryLoading] = useState(false);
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

  const closeTerminal = useCallback(() => {
    setTerminalTicket('');
    setToast('Terminal session closed.');
  }, []);

  useEffect(() => {
    if (screen !== 'app') return;
    void loadDashboard().catch((reason: unknown) => setError(errorMessage(reason)));
  }, [screen, loadDashboard]);

  const loadInventory = useCallback(async () => {
    if (page === 'projects') {
      const result = await api<{ projects: Project[]; warnings: string[] }>('/api/projects');
      setProjects(result.projects); setProjectWarnings(result.warnings);
    } else if (page === 'ports') {
      const result = await api<{ ports: Listener[] }>('/api/ports'); setPorts(result.ports);
    } else if (page === 'firewall') setFirewall(await api<Firewall>('/api/firewall'));
    else if (page === 'docker') setDockerView(await api<DockerView>('/api/docker'));
    else if (page === 'nginx') { const [sites, result] = await Promise.all([api<{ sites: string[] }>('/api/nginx'), api<{ message: string; details: string }>('/api/nginx/test')]); setNginxSites(sites.sites); setNginxTestResult(`${result.message} ${result.details}`.trim()); }
    else if (page === 'cron') setCronContent((await api<{ content: string }>('/api/cron')).content);
    else if (page === 'apt') { const result = await api<{ packages: string[] }>('/api/apt'); setAptPackages(result.packages); setAptSelected(result.packages); }
    else if (page === 'backups') { const [roots, data] = await Promise.all([api<{ roots: StorageRoot[] }>('/api/storage/roots'), api<BackupView>('/api/backups')]); setStorageRoots(roots.roots); setBackupView(data); const root = roots.roots.find((item) => item.id === backupRootId && item.available) ?? roots.roots.find((item) => item.available); if (root) setBackupRootId(root.id); if (data.schedule) setBackupTime(data.schedule.time); }
  }, [page]);

  const loadStorageDirectory = useCallback(async (rootId: string, path: string) => {
    const result = await api<{ rootId: string; path: string; entries: StorageEntry[] }>('/api/storage/list?' + new URLSearchParams({ rootId, path }));
    setStorageRootId(rootId); setStoragePath(path); setStorageEntries(result.entries);
  }, []);

  const loadStorageUsage = useCallback(async () => {
    const [usage, cleanup] = await Promise.all([api<StorageUsage>('/api/storage/usage'), api<CleanupPreview>('/api/storage/cleanup')]);
    setStorageUsage(usage); setCleanupPreview(cleanup);
  }, []);

  useEffect(() => {
    if (screen !== 'app' || page !== 'logs') return;
    let canceled = false;
    void api<{ sources: LogSource[] }>('/api/logs/sources').then((result) => {
      if (canceled) return;
      setLogSources(result.sources);
      setSelectedLog((current) => result.sources.some((source) => source.id === current) ? current : result.sources[0]?.id ?? '');
    }).catch((reason: unknown) => setError(errorMessage(reason)));
    return () => { canceled = true; };
  }, [screen, page]);

  useEffect(() => {
    logPausedRef.current = logPaused;
  }, [logPaused]);

  useEffect(() => {
    if (screen !== 'app' || page !== 'logs' || !selectedLog) return;
    let canceled = false;
    let retry: number | undefined;
    let socket: WebSocket | undefined;
    const connect = () => {
      if (canceled || document.hidden) return;
      const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
      socket = new WebSocket(`${scheme}//${location.host}/api/stream/logs?${new URLSearchParams({ source: selectedLog, lines: '200' })}`);
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as { type: string; lines?: string[]; message?: string };
          if (message.type === 'warning' && message.message) { setError(message.message); return; }
          if (logPausedRef.current) return;
          if (message.type === 'snapshot' || message.type === 'reset') setLogLines(message.lines ?? []);
          if (message.type === 'append' && message.lines?.length) setLogLines((current) => [...current, ...message.lines!].slice(-1000));
        } catch { /* Ignore malformed log frames. */ }
      };
      socket.onclose = () => { if (!canceled && !document.hidden) retry = window.setTimeout(connect, 2500); };
      socket.onerror = () => socket?.close();
    };
    connect();
    const visibility = () => { if (document.hidden) socket?.close(); else if (!socket || socket.readyState > WebSocket.OPEN) connect(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { canceled = true; if (retry) clearTimeout(retry); socket?.close(); document.removeEventListener('visibilitychange', visibility); };
  }, [screen, page, selectedLog]);

  useEffect(() => {
    if (autoScroll && !logPaused && logPaneRef.current) logPaneRef.current.scrollTop = logPaneRef.current.scrollHeight;
  }, [logLines, autoScroll, logPaused]);

  useEffect(() => {
    if (screen !== 'app' || page !== 'storage') return;
    let canceled = false;
    setStorageEntryLoading(true);
    void Promise.all([api<{ roots: StorageRoot[] }>('/api/storage/roots'), api<StorageUsage>('/api/storage/usage'), api<CleanupPreview>('/api/storage/cleanup')]).then(async ([rootResult, usage, cleanup]) => {
      if (canceled) return;
      setStorageRoots(rootResult.roots); setStorageUsage(usage); setCleanupPreview(cleanup);
      const current = rootResult.roots.find((root) => root.id === storageRootId && root.available) ?? rootResult.roots.find((root) => root.available);
      if (current) await loadStorageDirectory(current.id, storageRootId === current.id ? storagePath : '');
      else setStorageEntries([]);
    }).catch((reason: unknown) => { if (!canceled) setError(errorMessage(reason)); })
      .finally(() => { if (!canceled) setStorageEntryLoading(false); });
    return () => { canceled = true; };
  }, [screen, page, loadStorageDirectory]);

  useEffect(() => {
    if (screen !== 'app' || !['projects', 'ports', 'firewall', 'docker', 'nginx', 'cron', 'apt', 'backups'].includes(page)) return;
    setInventoryLoading(true);
    void loadInventory().catch((reason: unknown) => setError(errorMessage(reason))).finally(() => setInventoryLoading(false));
  }, [screen, page, loadInventory]);

  useEffect(() => {
    if (screen !== 'app' || !['terminal', 'settings'].includes(page)) return;
    void api<{ enabled: boolean }>('/api/terminal/status').then((result) => setTerminalEnabled(result.enabled)).catch((reason: unknown) => setError(errorMessage(reason)));
  }, [screen, page]);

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

  const requestAction = async (action: string, parameters: Record<string, unknown>) => {
    setError(''); setActionPassword(''); setActionTotp(''); setActionBusy(true);
    try {
      const challenge = await api<Omit<ActionChallenge, 'parameters'>>('/api/actions/challenge', { method: 'POST', body: JSON.stringify({ action, parameters }) });
      setModal({ ...challenge, parameters });
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setActionBusy(false); }
  };

  const executeAction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!modal) return;
    setActionBusy(true); setError('');
    try {
      const result = await api<{ message: string; target?: string; ticket?: string; details?: string }>('/api/actions/execute', { method: 'POST', body: JSON.stringify({
        approval: { nonce: modal.nonce, action: modal.action.action, parameters: modal.parameters, vpsPassword: actionPassword, ...(modal.action.destructive ? { totpCode: actionTotp } : {}) },
      }) });
      setToast(result.message); setModal(null); setActionPassword(''); setActionTotp('');
      if (modal.action.action === 'terminal.open' && result.ticket) { setTerminalTicket(result.ticket); setPage('terminal'); }
      if (modal.action.action === 'terminal.toggle') setTerminalEnabled(modal.parameters.enabled === true);
      if (modal.action.action === 'nginx.config.test') setNginxTestResult(`${result.message} ${result.details ?? ''}`.trim());
      if (modal.action.action === 'cron.save') setCronContent((await api<{ content: string }>('/api/cron')).content);
      if (modal.action.action === 'metrics.refresh') await loadDashboard();
      else if (page === 'storage') {
        if (modal.action.action === 'file.delete' || modal.action.action === 'folder.delete' || modal.action.action === 'file.rename') { setSelectedFile(''); setFileContent(''); }
        await Promise.all([loadStorageDirectory(storageRootId, storagePath), loadStorageUsage()]);
      } else if (modal.action.action === 'terminal.toggle') { /* The terminal setting does not change other inventory. */ }
      else await loadInventory();
    } catch (reason) {
      setError(errorMessage(reason));
      setActionPassword(''); setActionTotp('');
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
        <NavButton page={page} id="overview" label="Dashboard" icon={<Activity size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="projects" label="Projects & processes" icon={<Server size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="ports" label="Ports" icon={<Network size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="firewall" label="Firewall" icon={<ShieldCheck size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="logs" label="Logs" icon={<Activity size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="storage" label="Storage & files" icon={<HardDrive size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="docker" label="Docker" icon={<Container size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="nginx" label="Nginx & domains" icon={<Globe size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="cron" label="Cron jobs" icon={<CalendarClock size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="apt" label="System updates" icon={<Package size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="backups" label="Backups" icon={<HardDrive size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="terminal" label="Web terminal" icon={<TerminalIcon size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="audit" label="Audit log" icon={<History size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
        <NavButton page={page} id="settings" label="Settings" icon={<Settings size={17} />} onSelect={setPage} close={() => setMobileNav(false)} />
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-security"><ShieldCheck size={16} /><div><strong>Protected session</strong><span>Action checks are always on</span></div></div>
      <button className="profile-button" onClick={() => void signOut()}><span className="avatar"><CircleUserRound size={19} /></span><span className="profile-name"><strong>{user?.username ?? 'Administrator'}</strong><small>Administrator</small></span><LogOut size={17} /><span className="sr-only">Sign out</span></button>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
        <div className="breadcrumb"><span>VPS Panel</span><span className="crumb-divider">/</span><strong>{pageTitle(page)}</strong></div>
        <div className="topbar-actions"><div className={`live-indicator ${live ? 'is-live' : 'is-stale'}`}><span />{live ? 'LIVE' : 'CONNECTING'}</div><span className="clock">{currentClock} <small>{sample?.host.timezone ?? 'Asia/Kolkata'}</small></span><button className="icon-button theme-toggle" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button><button className="icon-button top-help" aria-label="About this panel" title="This panel is read-only until each action is approved with your VPS password."><CircleHelp size={18} /></button></div>
      </header>
      {error && <div className="global-alert" role="alert"><AlertTriangle size={17} /><span>{error}</span><button className="alert-dismiss" aria-label="Dismiss" onClick={() => setError('')}><X size={16} /></button></div>}
      {page === 'overview' && <Dashboard sample={sample} history={history} range={range} setRange={setRange} auditEvents={auditEvents} onRefresh={() => void requestAction('metrics.refresh', {})} actionBusy={actionBusy} />}
      {page === 'projects' && <ProjectsPage projects={projects} warnings={projectWarnings} loading={inventoryLoading} onRefresh={() => void loadInventory()} onAction={(action, parameters) => void requestAction(action, parameters)} />}
      {page === 'ports' && <PortsPage ports={ports} loading={inventoryLoading} onRefresh={() => void loadInventory()} />}
      {page === 'firewall' && <FirewallPage firewall={firewall} loading={inventoryLoading} onRefresh={() => void loadInventory()} onAction={(action, parameters) => void requestAction(action, parameters)} />}
      {page === 'logs' && <LogsPage sources={logSources} selected={selectedLog} onSelect={(id) => { setSelectedLog(id); setLogLines([]); }} lines={logLines} search={logSearch} setSearch={setLogSearch} level={logLevel} setLevel={setLogLevel} paused={logPaused} onPause={() => setLogPaused(true)} onResume={async () => { setLogPaused(false); if (selectedLog) { try { const result = await api<{ lines: string[] }>('/api/logs/tail?' + new URLSearchParams({ source: selectedLog, lines: '200' })); setLogLines(result.lines); } catch (reason) { setError(errorMessage(reason)); } } }} autoScroll={autoScroll} setAutoScroll={setAutoScroll} paneRef={logPaneRef} onRefresh={async () => { if (selectedLog) { const result = await api<{ lines: string[] }>('/api/logs/tail?' + new URLSearchParams({ source: selectedLog, lines: '200' })); setLogLines(result.lines); } }} />}
      {page === 'storage' && <StoragePage roots={storageRoots} rootId={storageRootId} path={storagePath} entries={storageEntries} usage={storageUsage} cleanup={cleanupPreview} loading={storageEntryLoading} selectedFile={selectedFile} fileContent={fileContent} setFileContent={setFileContent} nameInput={fileNameInput} setNameInput={setFileNameInput} onRoot={async (id) => { setSelectedFile(''); setFileContent(''); await loadStorageDirectory(id, ''); }} onNavigate={async (path) => { setSelectedFile(''); setFileContent(''); await loadStorageDirectory(storageRootId, path); }} onOpenFile={async (path) => { try { const query = new URLSearchParams({ rootId: storageRootId, path }); const result = await api<{ content: string }>(`/api/storage/read?${query}`); setSelectedFile(path); setFileContent(result.content); } catch (reason) { setError(errorMessage(reason)); } }} onAction={(action, parameters) => void requestAction(action, parameters)} onRefresh={async () => { try { await Promise.all([loadStorageDirectory(storageRootId, storagePath), loadStorageUsage()]); } catch (reason) { setError(errorMessage(reason)); } }} />}
      {page === 'docker' && <DockerPage data={dockerView} onRefresh={() => void loadInventory()} onAction={(action, parameters) => void requestAction(action, parameters)} onStorage={() => setPage('storage')} />}
      {page === 'nginx' && <NginxPage sites={nginxSites} form={nginxForm} setForm={setNginxForm} testResult={nginxTestResult} onTest={() => void requestAction('nginx.config.test', {})} onReload={() => void requestAction('nginx.reload', {})} onAdd={() => { const port = Number(nginxForm.port); if (!Number.isInteger(port)) { setError('Enter a valid local application port.'); return; } void requestAction('nginx.site.add', { domain: nginxForm.domain, port }); }} onSsl={(domain) => void requestAction('nginx.ssl.issue', { domain, email: nginxForm.email })} />}
      {page === 'cron' && <CronPage content={cronContent} setContent={setCronContent} onSave={() => void requestAction('cron.save', { content: cronContent })} />}
      {page === 'apt' && <AptPage packages={aptPackages} selected={aptSelected} setSelected={setAptSelected} onRefresh={() => void loadInventory()} onUpdate={() => void requestAction('apt.update', {})} onUpgrade={() => void requestAction('apt.upgrade', { packages: aptSelected })} />}
      {page === 'backups' && <BackupPage data={backupView} roots={storageRoots} rootId={backupRootId} setRootId={setBackupRootId} path={backupPath} setPath={setBackupPath} time={backupTime} setTime={setBackupTime} onRefresh={() => void loadInventory()} onCreate={() => void requestAction('backup.create', { rootId: backupRootId, path: backupPath })} onSchedule={(enabled) => void requestAction('backup.schedule', { enabled, rootId: backupRootId, path: backupPath, time: backupTime })} onRestore={(filename) => void requestAction('backup.restore', { filename })} />}
      {page === 'terminal' && <section className="page-section"><div className="page-heading"><div><div className="eyebrow">CONTROLLED SHELL</div><h1>Web terminal</h1><p>Each terminal session requires fresh VPS password and authenticator approval. It runs as the panel service account and closes after five idle minutes.</p></div></div>{!terminalEnabled ? <div className="panel-card terminal-locked"><LockKeyhole size={22} /><strong>Terminal is disabled</strong><span>Enable it in Settings before opening a session.</span><button className="primary-button" onClick={() => setPage('settings')}>Open settings</button></div> : terminalTicket ? <Suspense fallback={<div className="panel-card empty-state">Loading terminal…</div>}><TerminalPanel ticket={terminalTicket} onClosed={closeTerminal} /></Suspense> : <div className="panel-card terminal-locked"><TerminalIcon size={22} /><strong>Terminal is locked</strong><span>Opening a shell will require your VPS password and a fresh authenticator code.</span><button className="primary-button" onClick={() => void requestAction('terminal.open', {})}>Open terminal session</button></div>}</section>}
      {page === 'settings' && <section className="page-section"><div className="page-heading"><div><div className="eyebrow">SECURITY CONTROLS</div><h1>Settings</h1><p>Controls that can widen access to the server require a password and fresh authenticator approval.</p></div></div><section className="panel-card settings-row"><div><div className="card-kicker">WEB TERMINAL</div><h2>{terminalEnabled ? 'Enabled' : 'Disabled'}</h2><p>The terminal is off by default. Sessions run as the dedicated panel account and expire after five minutes without activity. Typed commands are not recorded.</p></div><button className={terminalEnabled ? 'danger-button' : 'primary-button'} onClick={() => void requestAction('terminal.toggle', { enabled: !terminalEnabled })}>{terminalEnabled ? 'Disable terminal' : 'Enable terminal'}</button></section></section>}
      {page === 'audit' && <AuditPage events={auditEvents} />}
    </main>
    {modal && <ActionModal challenge={modal} password={actionPassword} setPassword={setActionPassword} totp={actionTotp} setTotp={setActionTotp} busy={actionBusy} error={error} onClose={() => { setModal(null); setActionPassword(''); setActionTotp(''); setError(''); }} onSubmit={executeAction} />}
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

function NavButton({ page, id, label, icon, onSelect, close }: { page: PanelPage; id: PanelPage; label: string; icon: React.ReactNode; onSelect: (page: PanelPage) => void; close: () => void }) {
  return <button type="button" className={`nav-link ${page === id ? 'active' : ''}`} onClick={() => { onSelect(id); close(); }}>{icon}<span>{label}</span></button>;
}

function pageTitle(page: PanelPage): string { return ({ overview: 'Overview', projects: 'Projects & processes', ports: 'Ports', firewall: 'Firewall', logs: 'Live logs', storage: 'Storage & files', docker: 'Docker', nginx: 'Nginx & domains', cron: 'Cron jobs', apt: 'System updates', backups: 'Backups', terminal: 'Web terminal', settings: 'Settings', audit: 'Audit log' })[page]; }

function LogsPage({ sources, selected, onSelect, lines, search, setSearch, level, setLevel, paused, onPause, onResume, autoScroll, setAutoScroll, paneRef, onRefresh }: { sources: LogSource[]; selected: string; onSelect: (id: string) => void; lines: string[]; search: string; setSearch: (value: string) => void; level: string; setLevel: (value: string) => void; paused: boolean; onPause: () => void; onResume: () => void; autoScroll: boolean; setAutoScroll: (value: boolean) => void; paneRef: React.RefObject<HTMLDivElement | null>; onRefresh: () => Promise<void> }) {
  const filtered = lines.filter((line) => (!search || line.toLowerCase().includes(search.toLowerCase())) && matchesLevel(line, level));
  const download = () => { const blob = new Blob([filtered.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `hbn-${selected.replace(/[^a-z0-9-]/gi, '-')}-logs.txt`; anchor.click(); URL.revokeObjectURL(url); };
  return <div className="content-wrap"><div className="page-heading"><div><div className="eyebrow">LIVE JOURNAL</div><h1>Logs</h1><p>Tail the latest bounded log lines and follow new events without loading full files.</p></div><div className="heading-actions"><span className="timestamp-note">{filtered.length} visible lines</span><button className="secondary-button" onClick={() => void onRefresh()}><RefreshCw size={14} />Refresh</button></div></div>
    <section className="log-workspace"><aside className="panel-card log-sources"><div className="card-heading"><div><div className="card-kicker">AVAILABLE SOURCES</div><h2>Choose a stream</h2></div></div>{sources.length ? sources.map((source) => <button className={`log-source ${selected === source.id ? 'selected' : ''}`} key={source.id} onClick={() => onSelect(source.id)}><span className="log-source-kind">{source.kind}</span><strong>{source.name}</strong></button>) : <div className="empty-state">No readable log sources were detected. Check allowed roots and service-account permissions.</div>}</aside>
      <section className="panel-card log-console"><div className="log-toolbar"><input aria-label="Search log lines" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search visible lines…" /><select aria-label="Filter log severity" value={level} onChange={(event) => setLevel(event.target.value)}><option value="all">All levels</option><option value="error">Errors</option><option value="warning">Warnings</option><option value="info">Info</option><option value="debug">Debug</option></select><button className="secondary-button" onClick={() => paused ? onResume() : onPause()}>{paused ? 'Resume' : 'Pause'}</button><button className={`secondary-button ${autoScroll ? 'selected' : ''}`} onClick={() => setAutoScroll(!autoScroll)}>Auto-scroll {autoScroll ? 'on' : 'off'}</button><button className="secondary-button" onClick={download}><ArrowDownToLine size={14} />Download</button></div><div className="log-output" ref={paneRef} role="log" aria-live="polite" aria-label="Live log output">{filtered.length ? filtered.map((line, index) => <div className={`log-line log-${lineLevel(line)}`} key={`${index}-${line.slice(0, 50)}`}><time>{timestampFromLine(line)}</time><span>{line}</span></div>) : <div className="empty-state">{selected ? 'Waiting for log output…' : 'Choose a source to begin.'}</div>}</div><p className="inventory-footnote">Only the latest 200 lines are kept in this view. Source reads are capped; pause stops display updates and the stream reconnects when the page is visible.</p></section></section>
  </div>;
}

function StoragePage({ roots, rootId, path, entries, usage, cleanup, loading, selectedFile, fileContent, setFileContent, nameInput, setNameInput, onRoot, onNavigate, onOpenFile, onAction, onRefresh }: { roots: StorageRoot[]; rootId: string; path: string; entries: StorageEntry[]; usage: StorageUsage | null; cleanup: CleanupPreview | null; loading: boolean; selectedFile: string; fileContent: string; setFileContent: (value: string) => void; nameInput: string; setNameInput: (value: string) => void; onRoot: (id: string) => void; onNavigate: (path: string) => void; onOpenFile: (path: string) => void; onAction: (action: string, parameters: Record<string, unknown>) => void; onRefresh: () => void }) {
  const [renaming, setRenaming] = useState(false);
  const [renameTarget, setRenameTarget] = useState('');
  const selectedRoot = roots.find((root) => root.id === rootId);
  const breadcrumbs = path ? path.split('/') : [];
  const parentPath = breadcrumbs.slice(0, -1).join('/');
  const actionBase = { rootId };
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file || file.size > 3 * 1024 * 1024) return;
    const contentBase64 = await arrayBufferToBase64(await file.arrayBuffer());
    onAction('file.upload', { ...actionBase, path: path ? `${path}/${file.name}` : file.name, contentBase64 });
  };
  const submitName = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!nameInput.trim()) return;
    onAction('folder.create', { ...actionBase, path: path ? `${path}/${nameInput.trim()}` : nameInput.trim() }); setNameInput('');
  };
  const save = async () => onAction('file.edit', { ...actionBase, path: selectedFile, contentBase64: await arrayBufferToBase64(new TextEncoder().encode(fileContent).buffer) });
  const submitRename = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!nameInput.trim()) return;
    onAction('file.rename', { ...actionBase, path: renameTarget, newPath: path ? `${path}/${nameInput.trim()}` : nameInput.trim() }); setRenaming(false); setNameInput(''); setRenameTarget('');
  };
  const downloadUrl = selectedFile ? `/api/storage/download?${new URLSearchParams({ rootId, path: selectedFile })}` : '';
  return <div className="content-wrap"><div className="page-heading"><div><div className="eyebrow">DISK & FILES</div><h1>Storage</h1><p>Browse only the configured file roots. File changes always ask for your VPS password.</p></div><button className="secondary-button" onClick={onRefresh} disabled={loading}><RefreshCw size={14} className={loading ? 'spin' : ''} />Refresh storage</button></div>
    <section className="storage-summary">{usage?.roots.map((item) => { const max = Math.max(1, ...usage.roots.map((root) => root.bytes)); return <article className="panel-card storage-root-summary" key={item.id}><div className="card-heading"><div><div className="card-kicker">ALLOWED ROOT</div><h2>{item.name}</h2></div><span className="storage-size">{bytes(item.bytes)}</span></div><div className="resource-track"><span style={{ width: `${Math.max(1, item.bytes / max * 100)}%` }} /></div><small>{item.files.toLocaleString()} files · {item.folders.toLocaleString()} folders{item.truncated ? ' · scan capped' : ''}</small></article>; })}</section>
    <section className="storage-layout"><div className="panel-card file-browser"><div className="card-heading"><div><div className="card-kicker">FILE BROWSER</div><h2>{selectedRoot?.path ?? 'Configured roots'}</h2></div><select aria-label="Allowed file root" value={rootId} onChange={(event) => void onRoot(event.target.value)}>{roots.map((root) => <option value={root.id} key={root.id} disabled={!root.available}>{root.name}{root.available ? '' : ' · unavailable'}</option>)}</select></div><div className="file-breadcrumbs"><button onClick={() => void onNavigate('')}>{selectedRoot?.name ?? 'Root'}</button>{breadcrumbs.map((part, index) => <span key={`${part}-${index}`}><span>/</span><button onClick={() => void onNavigate(breadcrumbs.slice(0, index + 1).join('/'))}>{part}</button></span>)}</div><div className="file-toolbar"><form onSubmit={submitName}><input value={nameInput} onChange={(event) => setNameInput(event.target.value)} placeholder="New folder name" maxLength={128} /><button className="secondary-button" type="submit" disabled={!nameInput.trim()}>Create folder</button></form><label className="secondary-button upload-control"><ArrowUpFromLine size={14} />Upload file<input type="file" onChange={(event) => void upload(event)} /></label></div><div className="file-list-head"><span>NAME</span><span>SIZE</span><span>MODIFIED</span><span>ACTIONS</span></div><div className="file-list">{path && <button className="file-row file-parent" onClick={() => void onNavigate(parentPath)}><span>↰ ..</span><span>—</span><span>Parent folder</span><span /></button>}{entries.map((entry) => <div className={`file-row ${selectedFile === entry.path ? 'file-selected' : ''}`} key={entry.path}><button className="file-name" onClick={() => entry.kind === 'directory' ? void onNavigate(entry.path) : onOpenFile(entry.path)}><span className="file-icon">{entry.kind === 'directory' ? '▰' : '▤'}</span><span>{entry.name}</span></button><span>{entry.size === null ? '—' : bytes(entry.size)}</span><span>{new Date(entry.modifiedAt).toLocaleDateString()}</span><span className="file-actions">{entry.kind === 'file' && <a href={`/api/storage/download?${new URLSearchParams({ rootId, path: entry.path })}`} download aria-label={`Download ${entry.name}`}><ArrowDownToLine size={14} /></a>}<button aria-label={`Rename ${entry.name}`} onClick={() => { setRenaming(true); setRenameTarget(entry.path); setNameInput(entry.name); if (entry.kind === 'file') onOpenFile(entry.path); }}><ChevronDown size={14} /></button><button aria-label={`Delete ${entry.name}`} onClick={() => onAction(entry.kind === 'file' ? 'file.delete' : 'folder.delete', { ...actionBase, path: entry.path })}><X size={14} /></button></span></div>)}{!entries.length && <div className="empty-state">{loading ? 'Reading allowed folder…' : 'This folder is empty or unavailable.'}</div>}</div>{renaming && <form className="rename-form" onSubmit={submitRename}><Field label="New name"><input value={nameInput} onChange={(event) => setNameInput(event.target.value)} required autoFocus /></Field><button className="primary-button" type="submit">Rename</button><button className="secondary-button" type="button" onClick={() => { setRenaming(false); setRenameTarget(''); }}>Cancel</button></form>}</div>
      <aside className="storage-aside"><section className="panel-card file-editor"><div className="card-heading"><div><div className="card-kicker">TEXT EDITOR</div><h2>{selectedFile || 'Select a text file'}</h2></div></div>{selectedFile ? <><div className="editor-note">Text files up to 512 KB. Edits are previewed here and saved only after password confirmation.</div><Suspense fallback={<div className="empty-state">Loading code editor…</div>}><MonacoEditor height="380px" language={languageForFile(selectedFile)} theme={document.documentElement.dataset.theme === 'light' ? 'vs' : 'vs-dark'} value={fileContent} onChange={(value) => setFileContent(value ?? '')} options={{ automaticLayout: true, minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false, fontSize: 12, tabSize: 2 }} /></Suspense><div className="editor-actions"><a className="secondary-button" href={downloadUrl} download>Download</a><button className="primary-button" onClick={() => void save()}>Save changes</button></div></> : <div className="empty-state">Select a file to preview and edit text.</div>}</section><section className="panel-card largest-files"><div className="card-heading"><div><div className="card-kicker">LARGEST FILES</div><h2>Space to review</h2></div></div>{usage?.largestFiles.length ? usage.largestFiles.map((file) => <div className="largest-file-row" key={`${file.rootId}:${file.path}`}><span title={file.path}>{file.path}</span><strong>{bytes(file.size)}</strong></div>) : <div className="empty-state">No files found in available roots.</div>}<p className="inventory-footnote">Folder sizes cover a bounded scan of the configured roots; they are not a full disk capacity report.</p></section></aside></section>
    <section className="cleanup-section"><div className="card-heading"><div><div className="eyebrow">REVIEW BEFORE CLEANUP</div><h2>Free storage carefully</h2></div><span className="card-note">Every cleanup needs your password and authenticator</span></div><div className="cleanup-grid">{cleanup?.cards.map((card) => <article className="panel-card cleanup-card" key={card.kind}><div className="card-heading"><div><div className="card-kicker">{card.kind.replaceAll('-', ' ').toUpperCase()}</div><h3>{card.title}</h3></div><strong>{card.bytes === null ? `${card.count} item${card.count === 1 ? '' : 's'}` : bytes(card.bytes)}</strong></div><p>{card.note}</p>{card.kind === 'old-logs' && cleanup.candidates.length > 0 && <div className="cleanup-candidates">{cleanup.candidates.slice(0, 3).map((candidate) => <span key={candidate.id} title={candidate.path}>{candidate.path}</span>)}{cleanup.candidates.length > 3 && <small>and {cleanup.candidates.length - 3} more</small>}</div>}<div className="cleanup-footer"><span>{card.available ? `${card.count} preview target${card.count === 1 ? '' : 's'}` : 'Unavailable on this host'}</span><button className="danger-button" disabled={!card.available || card.count === 0} onClick={() => onAction('storage.cleanup', { kind: card.kind, targets: card.targets })}>Review & clean</button></div></article>)}</div><p className="inventory-footnote">Previews are rechecked before execution. Docker volume cleanup permanently removes stored volume data. The /tmp cleanup targets only top-level regular files older than seven days.</p></section>
  </div>;
}

function matchesLevel(line: string, level: string): boolean { if (level === 'all') return true; const lower = line.toLowerCase(); if (level === 'error') return /\b(error|fatal|critical|panic|failed)\b/.test(lower); if (level === 'warning') return /\b(warn|warning)\b/.test(lower); if (level === 'debug') return /\b(debug|trace)\b/.test(lower); return /\b(info|notice)\b/.test(lower); }
function lineLevel(line: string): string { const lower = line.toLowerCase(); return /\b(error|fatal|critical|panic|failed)\b/.test(lower) ? 'error' : /\b(warn|warning)\b/.test(lower) ? 'warning' : /\b(debug|trace)\b/.test(lower) ? 'debug' : 'info'; }
function timestampFromLine(line: string): string { const value = line.match(/^\[?((?:\d{4}-\d\d-\d\d[T ]?)?\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:?\d\d)?)\]?/)?.[1]; return value ?? ''; }
function languageForFile(path: string): string { const extension = path.split('.').pop()?.toLowerCase(); return ({ js: 'javascript', cjs: 'javascript', mjs: 'javascript', ts: 'typescript', tsx: 'typescript', jsx: 'javascript', json: 'json', md: 'markdown', yml: 'yaml', yaml: 'yaml', html: 'html', css: 'css', scss: 'scss', sh: 'shell', conf: 'ini', ini: 'ini', xml: 'xml', sql: 'sql' } as Record<string, string>)[extension ?? ''] ?? 'plaintext'; }
async function arrayBufferToBase64(buffer: ArrayBuffer): Promise<string> { const bytes = new Uint8Array(buffer); let binary = ''; const chunk = 0x8000; for (let index = 0; index < bytes.length; index += chunk) binary += String.fromCharCode(...bytes.subarray(index, index + chunk)); return btoa(binary); }

function ProjectsPage({ projects, warnings, loading, onRefresh, onAction }: { projects: Project[]; warnings: string[]; loading: boolean; onRefresh: () => void; onAction: (action: string, params: Record<string, unknown>) => void }) {
  return <div className="content-wrap"><div className="page-heading"><div><div className="eyebrow">PROCESS INVENTORY</div><h1>Projects & processes</h1><p>Detected PM2 apps, Docker containers and approved project systemd units.</p></div><button className="secondary-button" onClick={onRefresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} />{loading ? 'Scanning…' : 'Refresh inventory'}</button></div>
    {warnings.map((warning) => <div className="inventory-notice" key={warning}><CircleHelp size={15} />{warning}</div>)}
    {loading && projects.length === 0 ? <div className="empty-state"><LoaderCircle size={18} className="spin" />Scanning the VPS process managers…</div> : projects.length ? <div className="project-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} onAction={onAction} />)}</div> : <div className="panel-card empty-state"><Server size={20} />No PM2 apps, Docker containers or `hbn-` / `project-` services were detected.</div>}
    <p className="inventory-footnote">Project actions target the detected manager entry only. Removing a PM2 entry does not delete its files. Custom commands and Git deploys are not enabled in this phase.</p></div>;
}

function ProjectCard({ project, onAction }: { project: Project; onAction: (action: string, params: Record<string, unknown>) => void }) {
  const base = { id: project.id, kind: project.kind };
  const active = /online|running|active|\bup\b/i.test(project.status);
  const control = (operation: 'start' | 'stop' | 'restart' | 'reload') => onAction('project.control', { ...base, operation });
  return <article className="panel-card project-card"><div className="project-card-top"><span className="project-kind">{project.kind.toUpperCase()}</span><span className={`status-chip ${active ? 'healthy' : 'quiet'}`}><i />{project.status}</span></div><h2>{project.name}</h2><p className="project-id">{project.id}</p>{project.image && <p className="project-detail">Image <strong>{project.image}</strong></p>}<div className="project-stats"><MetricMini label="CPU" value={project.cpuPercent === null ? '—' : `${project.cpuPercent.toFixed(1)}%`} /><MetricMini label="Memory" value={project.memoryBytes === null ? '—' : bytes(project.memoryBytes)} /><MetricMini label="PID" value={project.pid ? String(project.pid) : '—'} /></div><div className="project-meta"><span>Uptime <strong>{project.uptimeSeconds === null ? '—' : duration(project.uptimeSeconds)}</strong></span><span>Restarts <strong>{project.restarts === null ? '—' : project.restarts}</strong></span><span>Ports <strong>{project.ports.length ? project.ports.join(', ') : '—'}</strong></span></div>{project.workingDirectory && <div className="project-path" title={project.workingDirectory}>{project.workingDirectory}</div>}<div className="project-actions">{!active && <button className="secondary-button" onClick={() => control('start')}>Start</button>}{active && <button className="secondary-button" onClick={() => control('stop')}>Stop</button>}<button className="secondary-button" onClick={() => control('restart')}>Restart</button>{project.kind !== 'docker' && <button className="secondary-button" onClick={() => control('reload')}>Reload</button>}{project.kind === 'pm2' && <button className="danger-button" onClick={() => onAction('project.delete', { id: project.id })}>Remove PM2 entry</button>}</div></article>;
}

function MetricMini({ label, value }: { label: string; value: string }) { return <div><span>{label}</span><strong>{value}</strong></div>; }

function PortsPage({ ports, loading, onRefresh }: { ports: Listener[]; loading: boolean; onRefresh: () => void }) {
  return <div className="content-wrap"><div className="page-heading"><div><div className="eyebrow">NETWORK SURFACE</div><h1>Listening ports</h1><p>Live listeners reported by the host networking stack.</p></div><button className="secondary-button" onClick={onRefresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} />{loading ? 'Scanning…' : 'Refresh ports'}</button></div><div className="panel-card inventory-table-card"><div className="inventory-table-head port-columns"><span>PORT</span><span>BIND ADDRESS</span><span>PROCESS</span><span>PROJECT</span><span>EXPOSURE</span></div>{ports.length ? ports.map((port) => <div className="inventory-table-row port-columns" key={port.id}><strong>{port.port}/{port.protocol}</strong><span>{port.address}</span><span>{port.process}{port.pid ? ` · ${port.pid}` : ''}</span><span>{port.projectName ?? '—'}</span><span><i className={`exposure-pill ${port.exposure}`}>{port.exposure}</i>{port.warning && <small className="port-warning"><AlertTriangle size={12} />Review public port</small>}</span></div>) : <div className="empty-state">{loading ? 'Reading network sockets…' : 'No listening sockets were returned.'}</div>}</div><p className="inventory-footnote">Wildcard-bound and globally addressed listeners are marked public. Public listeners other than SSH, HTTP and HTTPS are highlighted for review.</p></div>;
}

function FirewallPage({ firewall, loading, onRefresh, onAction }: { firewall: Firewall | null; loading: boolean; onRefresh: () => void; onAction: (action: string, params: Record<string, unknown>) => void }) {
  const [port, setPort] = useState(''); const [protocol, setProtocol] = useState<'tcp' | 'udp'>('tcp'); const [ruleAction, setRuleAction] = useState<'allow' | 'deny'>('allow'); const [source, setSource] = useState('Anywhere'); const [comment, setComment] = useState('');
  const submitRule = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); const value = Number(port); if (!Number.isInteger(value)) return; onAction('firewall.rule.add', { action: ruleAction, port: value, protocol, source: source.trim() || 'Anywhere', comment: comment.trim() }); setPort(''); setComment(''); };
  return <div className="content-wrap"><div className="page-heading"><div><div className="eyebrow">NETWORK SECURITY</div><h1>Firewall & fail2ban</h1><p>Review UFW rules and banned addresses. Changes require your VPS password and authenticator.</p></div><button className="secondary-button" onClick={onRefresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} />{loading ? 'Reading…' : 'Refresh status'}</button></div>
    <section className="firewall-status-row"><article className="panel-card firewall-status-card"><div className="card-kicker">UFW STATUS</div><strong className={`firewall-state ${firewall?.status ?? 'unknown'}`}>{firewall?.status ?? (loading ? 'Loading…' : 'Unknown')}</strong><span>{firewall?.available ? `${firewall.rules.length} numbered rules` : firewall?.message ?? 'Waiting for firewall status.'}</span></article><article className="panel-card firewall-status-card"><div className="card-kicker">FAIL2BAN</div><strong className={`firewall-state ${firewall?.fail2ban.available ? 'active' : 'unknown'}`}>{firewall?.fail2ban.available ? 'Available' : 'Unknown'}</strong><span>{firewall?.fail2ban.jails.length ?? 0} jail(s) readable to the panel account</span></article></section>
    {!firewall?.available && <div className="inventory-notice"><CircleHelp size={15} />The panel runs without passwordless sudo. This service account cannot read UFW status; rule changes remain available only when the OS permits them. A deployment-time read-only visibility setup is still required.</div>}
    <section className="panel-card firewall-form-card"><div className="card-heading"><div><div className="card-kicker">ADD RULE</div><h2>Configure one port</h2></div><span className="card-note">SSH {firewall?.sshPort ?? 22} · HTTPS {firewall?.panelHttpsPort ?? 443} protected</span></div><form className="firewall-form" onSubmit={submitRule}><Field label="Action"><select value={ruleAction} onChange={(event) => setRuleAction(event.target.value as 'allow' | 'deny')}><option value="allow">Allow</option><option value="deny">Deny</option></select></Field><Field label="Port"><input type="number" min="1" max="65535" value={port} onChange={(event) => setPort(event.target.value)} placeholder="e.g. 3000" required /></Field><Field label="Protocol"><select value={protocol} onChange={(event) => setProtocol(event.target.value as 'tcp' | 'udp')}><option value="tcp">TCP</option><option value="udp">UDP</option></select></Field><Field label="Source IPv4/IPv6 or CIDR"><input value={source} onChange={(event) => setSource(event.target.value)} placeholder="Anywhere or 203.0.113.0/24" required /></Field><Field label="Rule note"><input value={comment} onChange={(event) => setComment(event.target.value)} maxLength={48} pattern="[A-Za-z0-9][A-Za-z0-9 _.-]*" placeholder="Optional short label" required /></Field><button className="primary-button" type="submit" disabled={!port || !comment.trim()}>Add firewall rule</button></form></section>
    <section className="panel-card firewall-rules-card"><div className="card-heading"><div><div className="card-kicker">UFW RULES</div><h2>Current rules</h2></div></div>{firewall?.rules.length ? firewall.rules.map((rule) => <div className="firewall-rule-row" key={rule.fingerprint}><span className="rule-number">{rule.id}</span><span className={`rule-action ${rule.action.toLowerCase()}`}>{rule.action}</span><strong>{rule.summary}</strong>{rule.protected ? <span className="protected-tag"><LockKeyhole size={12} />Protected</span> : rule.deletable ? <button className="danger-button" onClick={() => onAction('firewall.rule.delete', { fingerprint: rule.fingerprint })}>Remove</button> : <span className="card-note">Not removable here</span>}</div>) : <div className="empty-state">{firewall?.available ? 'No UFW rules were found.' : 'Firewall rules are unavailable to this account.'}</div>}</section>
    <section className="panel-card fail2ban-card"><div className="card-heading"><div><div className="card-kicker">INTRUSION PROTECTION</div><h2>Banned addresses</h2></div></div>{firewall?.fail2ban.jails.length ? firewall.fail2ban.jails.map((jail) => <div className="jail-block" key={jail.name}><strong>{jail.name}</strong>{jail.bannedIps.length ? jail.bannedIps.map((ip) => <div className="banned-row" key={`${jail.name}-${ip}`}><code>{ip}</code><button className="secondary-button" onClick={() => onAction('fail2ban.unban', { jail: jail.name, ip })}>Unban</button></div>) : <span className="card-note">No banned addresses</span>}</div>) : <div className="empty-state">{firewall?.fail2ban.available ? 'No jails are configured.' : 'Fail2ban status is not readable by the panel service account.'}</div>}</section><p className="inventory-footnote">Rules that would block the configured SSH or panel HTTPS port cannot be added. Critical allow rules cannot be deleted. Rule removal is limited to unique, exact port rules to avoid deleting a different rule after the list changes.</p></div>;
}

function AuditPage({ events }: { events: AuditEvent[] }) {
  return <div className="content-wrap"><div className="page-heading"><div><div className="eyebrow">SECURITY</div><h1>Audit log</h1><p>Recent sign-ins, action approvals, and security outcomes.</p></div></div><section className="panel-card audit-page-card"><div className="audit-table-head"><span>EVENT</span><span>TARGET</span><span>RESULT</span><span>TIME</span></div>{events.length ? events.map((event) => <AuditRow event={event} key={event.id} detailed />) : <div className="empty-state"><History size={20} /><span>No audit events yet. Sign-in and protected action attempts will appear here.</span></div>}</section><p className="audit-privacy"><LockKeyhole size={14} /> Passwords, TOTP codes, session tokens, and recovery codes are never included in this log.</p></div>;
}

function AuditRow({ event, detailed = false }: { event: AuditEvent; detailed?: boolean }) {
  return <div className={`audit-row ${detailed ? 'audit-row-detailed' : ''}`}><div className="audit-event"><span className={`event-dot ${event.outcome}`} /><span><strong>{event.action.replaceAll('.', ' ')}</strong>{detailed && event.reason_code && <small>{event.reason_code.replaceAll('_', ' ')}</small>}</span></div><span className="audit-target">{event.target}{detailed && event.ip_address ? <small>{event.ip_address}</small> : null}</span><span className={`result-pill ${event.outcome}`}>{event.outcome === 'success' ? 'Success' : 'Failed'}</span><time dateTime={new Date(event.occurred_at).toISOString()}>{new Date(event.occurred_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></div>;
}

function DockerPage({ data, onRefresh, onAction, onStorage }: { data: DockerView | null; onRefresh: () => void; onAction: (action: string, parameters: Record<string, unknown>) => void; onStorage: () => void }) {
  if (!data) return <section className="page-section"><div className="empty-state"><LoaderCircle className="spin" size={18} />Loading Docker inventory…</div></section>;
  return <section className="page-section"><div className="page-heading"><div><div className="eyebrow">CONTAINER OPERATIONS</div><h1>Docker</h1><p>Review containers, images, volumes and Compose projects. Container controls ask for your VPS password; data removal remains in the preview-based Storage cleanup.</p></div><button className="secondary-button" onClick={onRefresh}><RefreshCw size={14} />Refresh</button></div>
    <div className="inventory-grid">{data.containers.map((item) => { const running = item.status.toLowerCase().startsWith('up'); return <article className="panel-card project-card" key={item.id}><div className="card-heading"><div><div className="card-kicker">CONTAINER · {item.id.slice(-12)}</div><h3>{item.name}</h3></div><span className={`status-pill ${running ? 'status-running' : 'status-stopped'}`}>{item.status}</span></div><p className="project-image">{item.image ?? 'Image not reported'}</p><div className="project-actions"><button className="secondary-button" onClick={() => onAction('project.control', { id: item.id, kind: 'docker', operation: running ? 'stop' : 'start' })}>{running ? 'Stop' : 'Start'}</button><button className="secondary-button" onClick={() => onAction('project.control', { id: item.id, kind: 'docker', operation: 'restart' })}>Restart</button></div></article>; })}{data.containers.length === 0 && <div className="empty-state">No Docker containers detected.</div>}</div>
    <div className="docker-columns"><section className="panel-card"><div className="card-heading"><div><div className="card-kicker">IMAGES</div><h2>{data.images.length} image(s)</h2></div></div>{data.images.length ? data.images.map((image) => <div className="docker-row" key={image.id}><div><strong>{image.repository}:{image.tag}</strong><small>{image.id.slice(0, 22)} · {image.size}</small></div>{image.dangling && <span className="status-pill status-warning">Unused</span>}</div>) : <div className="empty-state">No images reported by Docker.</div>}</section><section className="panel-card"><div className="card-heading"><div><div className="card-kicker">VOLUMES</div><h2>{data.volumes.length} volume(s)</h2></div></div>{data.volumes.length ? data.volumes.map((volume) => <div className="docker-row" key={volume.name}><div><strong>{volume.name}</strong><small>Driver: {volume.driver}</small></div></div>) : <div className="empty-state">No Docker volumes reported.</div>}<button className="secondary-button" onClick={onStorage}>Review unused-volume cleanup</button></section></div>
    <section className="panel-card compose-list"><div className="card-heading"><div><div className="card-kicker">COMPOSE</div><h2>{data.composeProjects.length} project(s)</h2></div></div>{data.composeProjects.length ? data.composeProjects.map((project) => <div className="docker-row" key={project.name}><div><strong>{project.name}</strong><small>{project.configFiles}</small></div><span className="status-pill">{project.status}</span></div>) : <div className="empty-state">No Compose projects reported. Docker Compose may not be installed or active.</div>}</section>
  </section>;
}

function NginxPage({ sites, form, setForm, testResult, onTest, onReload, onAdd, onSsl }: { sites: string[]; form: { domain: string; port: string; email: string }; setForm: (value: { domain: string; port: string; email: string }) => void; testResult: string; onTest: () => void; onReload: () => void; onAdd: () => void; onSsl: (domain: string) => void }) {
  return <section className="page-section"><div className="page-heading"><div><div className="eyebrow">REVERSE PROXY AND TLS</div><h1>Nginx & domains</h1><p>Add a fixed reverse proxy to a local application. Certificate issuance requires DNS to resolve to this VPS and ports 80 and 443 to be reachable.</p></div><button className="secondary-button" onClick={onTest}>Test configuration</button></div><div className="panel-card nginx-test"><div><div className="card-kicker">CONFIGURATION CHECK</div><strong>{testResult || 'Run a test to inspect the current Nginx configuration.'}</strong></div><button className="secondary-button" onClick={onReload}>Validate & reload</button></div><div className="panel-card nginx-form"><div className="card-heading"><div><div className="card-kicker">ADD SITE</div><h2>Create an HTTP reverse proxy</h2></div></div><div className="nginx-fields"><label>Domain<input autoComplete="off" placeholder="app.example.com" value={form.domain} onChange={(event) => setForm({ ...form, domain: event.target.value })} /></label><label>Local port<input inputMode="numeric" placeholder="3000" value={form.port} onChange={(event) => setForm({ ...form, port: event.target.value })} /></label><button className="primary-button" onClick={onAdd}>Create site</button></div><p>Only a fixed proxy template is written. The panel validates it before reloading and removes the new file if validation fails.</p></div><section className="panel-card"><div className="card-heading"><div><div className="card-kicker">SERVER NAMES</div><h2>{sites.length} domain(s)</h2></div></div><label className="email-field">Certificate email<input type="email" autoComplete="email" placeholder="admin@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>{sites.length ? sites.map((domain) => <div className="docker-row" key={domain}><div><strong>{domain}</strong><small>Detected from the active Nginx configuration</small></div><button className="secondary-button" onClick={() => onSsl(domain)}>Issue HTTPS certificate</button></div>) : <div className="empty-state">No configured public domains were found.</div>}</section></section>;
}

function CronPage({ content, setContent, onSave }: { content: string; setContent: (value: string) => void; onSave: () => void }) {
  return <section className="page-section"><div className="page-heading"><div><div className="eyebrow">SCHEDULED TASKS</div><h1>Cron jobs</h1><p>This editor manages the dedicated panel account’s crontab. Entries run with that account’s permissions. Keep commands and paths under your control.</p></div><button className="primary-button" onClick={onSave}>Validate & save</button></div><section className="panel-card cron-editor"><div className="card-heading"><div><div className="card-kicker">CRONTAB</div><h2>Schedule and command</h2></div><span className="card-note">Up to 200 lines</span></div><textarea aria-label="Crontab content" spellCheck={false} value={content} onChange={(event) => setContent(event.target.value)} placeholder="# minute hour day month weekday command\n0 2 * * * /usr/local/bin/your-job" /></section></section>;
}

function AptPage({ packages, selected, setSelected, onRefresh, onUpdate, onUpgrade }: { packages: string[]; selected: string[]; setSelected: (value: string[]) => void; onRefresh: () => void; onUpdate: () => void; onUpgrade: () => void }) {
  const toggle = (name: string) => setSelected(selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name]);
  return <section className="page-section"><div className="page-heading"><div><div className="eyebrow">SYSTEM PACKAGES</div><h1>System updates</h1><p>Refresh package metadata, review the available upgrade list, then select packages. Upgrades ask for your password and a fresh authenticator code.</p></div><div className="heading-actions"><button className="secondary-button" onClick={onRefresh}>Refresh preview</button><button className="primary-button" onClick={onUpdate}>Refresh package lists</button></div></div><section className="panel-card"><div className="card-heading"><div><div className="card-kicker">AVAILABLE UPGRADES</div><h2>{packages.length} package(s)</h2></div><button className="secondary-button" onClick={() => setSelected(selected.length === packages.length ? [] : packages)}>Select all</button></div>{packages.length ? <div className="package-list">{packages.map((name) => <label key={name}><input type="checkbox" checked={selected.includes(name)} onChange={() => toggle(name)} /><span>{name}</span></label>)}</div> : <div className="empty-state"><Package size={18} />No upgradeable packages in the current preview.</div>}<div className="card-footer"><span>{selected.length} selected · Upgrades can restart services.</span><button className="danger-button" disabled={!selected.length} onClick={onUpgrade}>Upgrade selected packages</button></div></section></section>;
}

function BackupPage({ data, roots, rootId, setRootId, path, setPath, time, setTime, onRefresh, onCreate, onSchedule, onRestore }: { data: BackupView | null; roots: StorageRoot[]; rootId: string; setRootId: (value: string) => void; path: string; setPath: (value: string) => void; time: string; setTime: (value: string) => void; onRefresh: () => void; onCreate: () => void; onSchedule: (enabled: boolean) => void; onRestore: (filename: string) => void }) {
  const scheduleEnabled = data?.schedule?.enabled ?? false;
  return <section className="page-section"><div className="page-heading"><div><div className="eyebrow">LOCAL RECOVERY</div><h1>Backups</h1><p>Create a compressed copy of a configured folder and consistent SQLite panel snapshot. Restores verify the signed archive and require password plus TOTP.</p></div><button className="secondary-button" onClick={onRefresh}><RefreshCw size={14} />Refresh</button></div><section className="panel-card backup-target"><div className="card-heading"><div><div className="card-kicker">SELECT FOLDER</div><h2>Choose backup contents</h2></div></div><div className="nginx-fields"><label>Allowed root<select value={rootId} onChange={(event) => setRootId(event.target.value)}>{roots.map((root) => <option key={root.id} value={root.id} disabled={!root.available}>{root.name}{root.available ? '' : ' · unavailable'}</option>)}</select></label><label>Folder path<input autoComplete="off" placeholder="Leave blank to back up the whole root" value={path} onChange={(event) => setPath(event.target.value)} /></label><button className="primary-button" disabled={!rootId} onClick={onCreate}>Create backup</button></div><p>The last seven backups are retained for each selected path. Archives are stored at <code>{data?.backupRoot ?? 'Loading…'}</code> with private permissions. S3 storage is not configured.</p></section><section className="panel-card schedule-card"><div><div className="card-kicker">PRE-APPROVED SCHEDULE</div><h2>{scheduleEnabled ? `Daily at ${data?.schedule?.time} (${data?.timezone ?? 'configured timezone'})` : 'No scheduled backups'}</h2><p>Scheduled runs can access only the selected folder above and the panel database. The approval is saved after password and TOTP confirmation; no password is stored.</p></div><div className="schedule-controls"><label>Daily time<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label><button className={scheduleEnabled ? 'danger-button' : 'primary-button'} onClick={() => onSchedule(!scheduleEnabled)}>{scheduleEnabled ? 'Disable schedule' : 'Approve daily backup'}</button></div></section><section className="panel-card backup-list"><div className="card-heading"><div><div className="card-kicker">RECOVERY POINTS</div><h2>{data?.backups.length ?? 0} backup(s)</h2></div></div>{data?.backups.length ? data.backups.map((backup) => <div className="backup-row" key={backup.filename}><div><strong>{backup.filename}</strong><small>{backup.rootId}:{backup.path || '/'} · {bytes(backup.sizeBytes)} · {new Date(backup.createdAt).toLocaleString()}</small></div><div><a className="secondary-button" href={`/api/backups/download?${new URLSearchParams({ filename: backup.filename })}`}>Download</a><button className="danger-button" onClick={() => onRestore(backup.filename)}>Restore folder</button></div></div>) : <div className="empty-state"><HardDrive size={18} />No backups have been created yet.</div>}</section><p className="inventory-footnote">Restoring overlays archived files onto the original folder. Files created later are preserved. The SQLite snapshot is included in the downloadable archive and is not swapped into the running panel automatically.</p></section>;
}

function ActionModal({ challenge, password, setPassword, totp, setTotp, busy, error, onClose, onSubmit }: { challenge: ActionChallenge; password: string; setPassword: (value: string) => void; totp: string; setTotp: (value: string) => void; busy: boolean; error: string; onClose: () => void; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}><section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="action-title"><button className="icon-button modal-close" aria-label="Close confirmation" onClick={onClose} disabled={busy}><X size={18} /></button><div className="modal-icon"><LockKeyhole size={20} /></div><div className="eyebrow">{challenge.action.destructive ? 'PASSWORD + AUTHENTICATOR REQUIRED' : 'PASSWORD REQUIRED FOR THIS ACTION'}</div><h2 id="action-title">{challenge.action.title}</h2><div className="action-summary"><span>Target</span><strong>{challenge.action.target}</strong></div><p>{challenge.action.description}</p><form onSubmit={onSubmit}>{challenge.action.destructive && <Field label="Current authenticator code"><input type="text" value={totp} onChange={(event) => setTotp(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={6} pattern="[0-9]{6}" placeholder="6-digit code" /></Field>}<Field label="VPS account password"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required autoFocus maxLength={256} /></Field><p className="field-hint">Verified for this request only. It is not saved or reused.</p>{error && <div className="form-error" role="alert"><AlertTriangle size={15} />{error}</div>}<div className="modal-actions"><button className="secondary-button" type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="primary-button" type="submit" disabled={busy || !password || (challenge.action.destructive && totp.length !== 6)}>{busy ? <><LoaderCircle size={16} className="spin" />Checking…</> : <><LockKeyhole size={16} />Confirm once</>}</button></div></form></section></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }
function ActionButton({ busy, children }: { busy: boolean; children: React.ReactNode }) { return <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? <><LoaderCircle size={17} className="spin" />Working…</> : children}</button>; }
function errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'The request failed. Try again.'; }
function percent(value: number, total: number): number { return total > 0 ? Math.max(0, Math.min(100, value / total * 100)) : 0; }
function tone(value: number): string { return value >= 90 ? 'critical' : value >= 75 ? 'warning' : 'good'; }
function bytes(value: number): string { if (!Number.isFinite(value) || value < 0) return '—'; const units = ['B', 'KB', 'MB', 'GB', 'TB']; let amount = value; let index = 0; while (amount >= 1024 && index < units.length - 1) { amount /= 1024; index++; } return `${amount.toFixed(index > 0 ? 1 : 0)} ${units[index]}`; }
function rate(value: number): string { return bytes(value); }
function duration(seconds: number): string { const days = Math.floor(seconds / 86_400); const hours = Math.floor((seconds % 86_400) / 3600); const minutes = Math.floor((seconds % 3600) / 60); return days ? `${days}d ${hours}h ${minutes}m` : `${hours}h ${minutes}m`; }
