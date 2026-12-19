import { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

export default function TerminalPanel({ ticket, onClosed }: { ticket: string; onClosed: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const terminal = new Terminal({ cursorBlink: true, convertEol: true, fontSize: 13, scrollback: 2000, theme: { background: '#080b0e', foreground: '#d7e0e8', cursor: '#9ccc65' } });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(host);
    fit.fit();
    const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${scheme}//${location.host}/api/stream/terminal`);
    socket.addEventListener('open', () => {
      socket.send(JSON.stringify({ type: 'authorize', ticket }));
      socket.send(JSON.stringify({ type: 'resize', cols: terminal.cols, rows: terminal.rows }));
    });
    socket.addEventListener('message', (event) => {
      try {
        const frame = JSON.parse(String(event.data)) as { type: string; data?: string };
        if (frame.type === 'output' && frame.data) terminal.write(frame.data);
      } catch { /* Ignore malformed terminal frames. */ }
    });
    socket.addEventListener('close', onClosed, { once: true });
    const input = terminal.onData((data) => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'input', data })); });
    const resize = new ResizeObserver(() => {
      fit.fit();
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'resize', cols: terminal.cols, rows: terminal.rows }));
    });
    resize.observe(host);
    const close = () => socket.close(1000, 'user_closed');
    return () => { resize.disconnect(); input.dispose(); close(); terminal.dispose(); };
  }, [ticket, onClosed]);

  return <section className="terminal-panel panel-card"><div className="terminal-toolbar"><div><span className="server-pulse" /><strong>Authenticated terminal</strong><small>Idle timeout: 5 minutes · Commands are not logged</small></div><button className="danger-button" onClick={onClosed}>Close session</button></div><div className="terminal-host" ref={hostRef} /></section>;
}
