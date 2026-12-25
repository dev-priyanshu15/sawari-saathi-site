// Small helper that connects the page markup to its Component class. No library needed.
class DCLogic {
  constructor(p) { this.props = p || {}; this.state = {}; }
  setState(u, cb) { const n = typeof u === 'function' ? u(this.state) : u; Object.assign(this.state, n || {}); this._draw && this._draw(); cb && cb(); }
}
function startPage(C) {
  const c = new C({}), get = (s, p) => p.trim().split('.').reduce((o, k) => (o == null ? o : o[k]), s);
  const fill = (t, s) => t.replace(/{{(.*?)}}/g, (_, p) => get(s, p) ?? '');
  const EV = { onclick: 'click', onchange: 'input', onpointermove: 'pointermove', onpointerleave: 'pointerleave' };
  function bind(node, out) {
    if (node.nodeType === 3) { const t = node.data; if (t.includes('{{')) out.push((s) => { const v = fill(t, s); if (node.data !== v) node.data = v; }); return; }
    if (node.nodeType !== 1 || node.tagName === 'SCRIPT') return;
    if (node.tagName === 'SC-FOR') {
      const list = node.getAttribute('list').slice(2, -2), as = node.getAttribute('as'), tpl = [...node.childNodes], rows = [];
      node.textContent = ''; node.style.display = 'contents';
      out.push((s) => get(s, list).forEach((item, i) => {
        if (!rows[i]) { rows[i] = []; tpl.forEach((n) => { const k = n.cloneNode(true); node.append(k); bind(k, rows[i]); }); }
        const sc = Object.assign({}, s, { [as]: item }); rows[i].forEach((f) => f(sc));
      })); return;
    }
    if (node.tagName === 'SC-IF') { const p = node.getAttribute('value').slice(2, -2); out.push((s) => { node.style.display = get(s, p) ? 'contents' : 'none'; }); }
    [...node.attributes].forEach((a) => {
      if (!a.name.startsWith('data-x-')) return;
      const n = a.name.slice(7), t = a.value; node.removeAttribute(a.name);
      if (EV[n]) { let f; node.addEventListener(EV[n], (e) => f && f(e)); out.push((s) => { f = get(s, t.slice(2, -2)); }); }
      else if (n === 'value') out.push((s) => { const v = fill(t, s); if (node.value !== v) node.value = v; });
      else out.push((s) => { const v = fill(t, s); if (node.getAttribute(n) !== v) node.setAttribute(n, v); });
    });
    [...node.childNodes].forEach((k) => bind(k, out));
  }
  const all = []; bind(document.getElementById('page'), all);
  c._draw = () => { const s = c.renderVals(); all.forEach((f) => f(s)); };
  c._draw(); c.componentDidMount && c.componentDidMount();
}
