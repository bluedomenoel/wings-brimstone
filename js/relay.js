// Fallback connection for when two devices cannot reach each other directly (mobile data, office Wi-Fi).
// Messages travel through a public MQTT broker over a secure websocket. Only game commands are sent, nothing personal.
(function () {
'use strict';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], PRE = 'wingsbrimstone/', te = new TextEncoder(), td = new TextDecoder();
const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, head, body) { const n = head.length + (body ? body.length : 0), L = []; let x = n; do { let b = x % 128; x = Math.floor(x / 128); if (x) b |= 128; L.push(b); } while (x); const o = new Uint8Array(1 + L.length + n); o[0] = type; o.set(L, 1); o.set(head, 1 + L.length); if (body) o.set(body, 1 + L.length + head.length); return o; }

class Line {                                                            // one self-healing broker connection
  constructor(i, topic, got, up) { this.i = i; this.topic = topic; this.got = got; this.up = up; this.ready = false; this.dead = false; this.open(); this.tm = setInterval(() => this.beat(), 5000); }
  open() {
    if (this.dead) return; this.ready = false; let ws; try { ws = this.ws = new WebSocket(BROKERS[this.i], 'mqtt'); } catch (e) { return; } ws.binaryType = 'arraybuffer'; this.seen = Date.now(); let buf = new Uint8Array(0);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('wb' + Math.random().toString(36).slice(2, 14))]));
    ws.onmessage = e => {
      if (ws !== this.ws) return; this.seen = Date.now(); const a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b;
      for (;;) {
        if (buf.length < 2) return; let n = 0, m = 1, p = 1, c; do { if (p >= buf.length) return; c = buf[p++]; n += (c & 127) * m; m *= 128; } while (c & 128); if (buf.length < p + n) return;
        const t = buf[0] >> 4, d = buf.slice(p, p + n); buf = buf.slice(p + n);
        if (t === 2 && d[1] === 0) ws.send(packet(0x82, [0, 1, ...str(this.topic), 0])); else if (t === 9) { this.ready = true; if (this.up) this.up(); } else if (t === 3) { try { this.got(JSON.parse(td.decode(d.subarray(2 + (d[0] << 8) + d[1])))); } catch (x) { } }
      }
    };
    ws.onclose = () => { if (ws === this.ws) { this.ready = false; if (!this.dead) setTimeout(() => { if (ws === this.ws) this.open(); }, 1500); } };
  }
  beat() { if (Date.now() - this.seen > 13000) { const w = this.ws; this.open(); try { w && w.close(); } catch (e) { } } else if (this.ready) try { this.ws.send(new Uint8Array([0xC0, 0])); } catch (e) { } }
  pub(topic, m) { if (!this.ready || this.ws.readyState !== 1) return false; this.ws.send(packet(0x30, str(topic), te.encode(JSON.stringify(m)))); return true; }
  close() { this.dead = true; this.ready = false; clearInterval(this.tm); setTimeout(() => { try { this.ws.close(); } catch (e) { } }, 300); }
}
class Pipe {                                                            // looks like a PeerJS connection
  constructor() { this.h = {}; this.open = false; }
  on(k, f) { (this.h[k] || (this.h[k] = [])).push(f); } fire(k, a) { for (const f of this.h[k] || []) f(a); }
}
window.Relay = {
  count: BROKERS.length,
  // host: listen for guests on every broker; onConn gets a Pipe per guest
  host(code, onConn) {
    const lines = BROKERS.map((u, i) => { const G = new Map(), L = new Line(i, PRE + code + '/h', m => { if (!m || typeof m.g !== 'string' || m.g.length > 40) return; let p = G.get(m.g); if (!p) { if (G.size > 30) return; p = new Pipe(); p.open = true; p.step = 3; p.send = d => L.pub(PRE + code + '/g/' + m.g, d); p.close = () => { p.open = false; }; G.set(m.g, p); onConn(p); } if (p.open) p.fire('data', m.d); }); return L; });
    return { wake() { lines.forEach(l => l.beat()); }, close() { lines.forEach(l => l.close()); }, get ready() { return lines.filter(l => l.ready).length; } };
  },
  // guest: one Pipe to the host through broker i
  join(code, i) { const g = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), p = new Pipe(), L = new Line(i, PRE + code + '/g/' + g, m => p.fire('data', m), () => { p.open = true; p.fire('open'); }); p.send = d => L.pub(PRE + code + '/h', { g, d }); p.close = () => { p.open = false; L.close(); }; return p; },
};
})();
