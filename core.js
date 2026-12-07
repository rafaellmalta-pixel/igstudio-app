/* IG Studio: núcleo de cálculo (o mesmo arquivo roda no Apps Script, no app e no Node para testes).
 * Espelha analytics/privado.py + export_followers.py. Sem import/export: o Apps Script não tem módulos.
 * Nada aqui fala com o Instagram.
 */
var IGS_VERSAO_DADOS = 1;

function IGS_validCapture(d) {
  return !!d && typeof d === 'object' && d.tipo === 'igstudio_curtidas' && Array.isArray(d.contas) &&
    typeof d.post === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(d.post) && typeof d.capturado_em === 'string' &&
    d.contas.length <= 50000;
}

/* base = tudo o que fica guardado (texto JSON no Drive). As capturas brutas não são guardadas à parte. */
function IGS_emptyBase() {
  return { versao: IGS_VERSAO_DADOS, capturas: {}, posts_conhecidos: {}, export: null, export_anterior: null };
}

/* Junta uma captura nova na base: por post, fica a mais recente (empate: a com mais contas). */
function IGS_mergeCapture(base, d) {
  if (!IGS_validCapture(d)) return false;
  var contas = [];
  var seen = {};
  for (var i = 0; i < d.contas.length; i++) {
    var u = String(d.contas[i]).toLowerCase();
    if (/^[a-z0-9._]{1,30}$/.test(u) && !seen[u]) { seen[u] = 1; contas.push(u); }
  }
  contas.sort();
  var cap = { post: d.post, url: d.url || null, capturado_em: d.capturado_em,
              curtidas_texto: d.curtidas_texto || null, contas: contas, n: contas.length };
  var cur = base.capturas[d.post];
  if (!cur || cap.capturado_em > cur.capturado_em || (cap.capturado_em === cur.capturado_em && cap.n > cur.n)) {
    base.capturas[d.post] = cap;
  }
  if (base.posts_conhecidos[d.post] === undefined) base.posts_conhecidos[d.post] = cap.capturado_em;
  return true;
}

/* Posts vistos no perfil dela (o botão no perfil anota os códigos da grade). */
function IGS_mergePosts(base, codes, when) {
  var n = 0;
  for (var i = 0; i < codes.length; i++) {
    var c = codes[i];
    if (/^[A-Za-z0-9_-]{1,40}$/.test(c) && base.posts_conhecidos[c] === undefined) {
      base.posts_conhecidos[c] = when; n++;
    }
  }
  return n;
}

function IGS_parseDate(s) { return new Date(String(s).replace(/(\.\d{3})\d+/, '$1')); }

/* = privado.load_captures: uma por post, remove a dona e posts antigos, ordena por data. */
function IGS_selectCaptures(caps, owner, weeks, now) {
  var best = {};
  for (var i = 0; i < caps.length; i++) {
    var d = caps[i];
    if (!d || !d.post) continue;
    var cur = best[d.post];
    if (!cur || d.capturado_em > cur.capturado_em || (d.capturado_em === cur.capturado_em && d.n > cur.n)) best[d.post] = d;
  }
  var limit = (now || new Date()).getTime() - (weeks || 12) * 7 * 864e5;
  var me = (owner || '').toLowerCase();
  var out = [];
  Object.keys(best).forEach(function (k) {
    var d = best[k];
    var when = IGS_parseDate(d.capturado_em);
    if (when.getTime() < limit) return;
    var set = {};
    d.contas.forEach(function (u) { u = String(u).toLowerCase(); if (u !== me) set[u] = 1; });
    var users = Object.keys(set).sort();
    out.push({ post: d.post, url: d.url, capturado_em: d.capturado_em, curtidas_texto: d.curtidas_texto || null,
               contas: users, n: users.length, quando: when });
  });
  out.sort(function (a, b) { return a.quando - b.quando; });
  return out;
}

/* ---------- export oficial do Instagram (JSON) ---------- */
function IGS_usernames(data) {
  var items = [];
  if (data && !Array.isArray(data) && typeof data === 'object') {
    Object.keys(data).forEach(function (k) {
      if (k.indexOf('relationships_') === 0 && Array.isArray(data[k])) items = items.concat(data[k]);
    });
  } else { items = data || []; }
  var out = {};
  items.forEach(function (it) {
    var sld = (it && it.string_list_data) || [];
    var name = null;
    if (sld.length && sld[0].value) name = sld[0].value;
    else if (it && it.title) name = it.title;
    else if (sld.length && sld[0].href) name = sld[0].href.replace(/\/+$/, '').split('/').pop();
    if (name) out[String(name).trim().replace(/^@+/, '').toLowerCase()] = 1;
  });
  return out;
}

function IGS_classifyExportFile(name) {
  var base = String(name).replace(/\\/g, '/').split('/').pop().toLowerCase();
  if (base.indexOf('followers_') === 0 && /\.json$/.test(base)) return 'followers';
  if (base === 'following.json') return 'following';
  return null;
}

/* entries = [{name, text}] (arquivos de dentro do zip). Devolve {followers:[...], following:[...]} ou null. */
function IGS_parseExport(entries) {
  var fo = {}, fi = {}, hasFo = false, hasFi = false;
  entries.forEach(function (e) {
    var kind = IGS_classifyExportFile(e.name);
    if (!kind) return;
    var set = IGS_usernames(JSON.parse(e.text));
    var dst = kind === 'followers' ? fo : fi;
    Object.keys(set).forEach(function (u) { dst[u] = 1; });
    if (kind === 'followers') hasFo = true; else hasFi = true;
  });
  if (!hasFo || !hasFi) return null;
  return { followers: Object.keys(fo).sort(), following: Object.keys(fi).sort() };
}

/* ---------- histórico de seguidores (qualquer frequência de exportação) ----------
   A cada exportação nova guarda só quem entrou, quem saiu e o total. Assim dá para comparar qualquer período
   (7 dias, 30 dias, datas escolhidas), seja a exportação diária, semanal ou mensal. */
function IGS_registrarExport(base, ex) {
  if (base.export && ex.data < base.export.data) return false; // mais antiga que a atual: ignora
  var hist = base.historico_seguidores = base.historico_seguidores || [];
  if (base.export) {
    var antes = {}, agora = {};
    base.export.followers.forEach(function (u) { antes[u] = 1; });
    ex.followers.forEach(function (u) { agora[u] = 1; });
    hist.push({ data: ex.data, de: base.export.data, total: ex.followers.length,
      entrou: ex.followers.filter(function (u) { return !antes[u]; }),
      saiu: base.export.followers.filter(function (u) { return !agora[u]; }) });
    base.export_anterior = { data: base.export.data }; // as listas antigas já viraram histórico
  } else {
    hist.push({ data: ex.data, de: null, total: ex.followers.length, entrou: [], saiu: [] });
  }
  base.export = ex;
  return true;
}

/* Saldo de quem entrou/saiu nas exportações com data em (desde, ate]. Quem entrou e saiu no período não aparece. */
function IGS_movimentos(hist, desde, ate) {
  var saldo = {}, ordem = [], de = null, fim = null, n = 0;
  (hist || []).forEach(function (h) {
    if (!h.de || (desde && h.data <= desde) || (ate && h.data > ate)) return;
    if (de === null) de = h.de;
    fim = h.data; n++;
    h.entrou.forEach(function (u) { if (!(u in saldo)) { saldo[u] = 0; ordem.push(u); } saldo[u]++; });
    h.saiu.forEach(function (u) { if (!(u in saldo)) { saldo[u] = 0; ordem.push(u); } saldo[u]--; });
  });
  return { de: de, ate: fim, exportacoes: n,
    entrou: ordem.filter(function (u) { return saldo[u] > 0; }).sort(),
    saiu: ordem.filter(function (u) { return saldo[u] < 0; }).sort() };
}

function IGS_diasAntes(data, dias) {
  var d = new Date(data + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

/* ---------- fotos de perfil (miniaturas JPEG que a extensão gera do que já apareceu na tela dela) ---------- */
// fotos = { usuario: { f: "data:image/jpeg;base64,...", em: "ISO" } }; "__dona" é a foto dela (maior).
function IGS_fotoValida(u, f) {
  if (typeof f !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(f)) return false;
  return f.length >= 200 && f.length <= (u === '__dona' ? 80000 : 12000);
}
function IGS_mergeFotos(fotos, novas, agora, max) {
  var n = 0;
  Object.keys(novas || {}).slice(0, 400).forEach(function (u0) {
    var u = String(u0).toLowerCase(), f = novas[u0];
    if (!/^([a-z0-9._]{1,30}|__dona)$/.test(u) || !IGS_fotoValida(u, f)) return;
    if (fotos[u] && fotos[u].f === f) return;
    fotos[u] = { f: f, em: agora }; n++;
  });
  var ks = Object.keys(fotos);
  if (ks.length > (max || 8000)) {
    ks.filter(function (k) { return k !== '__dona'; }).sort(function (a, b) { return fotos[a].em < fotos[b].em ? -1 : 1; })
      .slice(0, ks.length - (max || 8000)).forEach(function (k) { delete fotos[k]; });
  }
  return n;
}
function IGS_fotosDesde(fotos, desde) {
  var out = {};
  Object.keys(fotos).forEach(function (u) { if (!desde || fotos[u].em > desde) out[u] = fotos[u].f; });
  return out;
}

/* ---------- listas extras do app ---------- */
// Fãs sumidos: curtiram 2+ posts antes e nenhum dos últimos `ultimos` posts (posts em ordem do mais antigo ao mais novo).
function IGS_fasSumidos(nPosts, curtiu, ultimos) {
  ultimos = ultimos || 3;
  if (nPosts < ultimos + 2) return [];
  var corte = nPosts - ultimos, out = [];
  Object.keys(curtiu || {}).forEach(function (u) {
    var antes = 0, depois = 0;
    curtiu[u].forEach(function (i) { if (i < corte) antes++; else depois++; });
    if (antes >= 2 && !depois) out.push([u, antes]);
  });
  return out.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
}
// Vai e vem: quem já deixou de seguir e voltou (ou o contrário), contando as mudanças no histórico.
function IGS_vaiVem(hist) {
  var m = {};
  (hist || []).forEach(function (h) {
    if (!h.de) return;
    h.entrou.forEach(function (u) { m[u] = (m[u] || 0) + 1; });
    h.saiu.forEach(function (u) { m[u] = (m[u] || 0) + 1; });
  });
  return Object.keys(m).filter(function (u) { return m[u] >= 3 || (m[u] >= 2 && (hist || []).some(function (h) { return h.de && h.saiu.indexOf(u) >= 0; })); })
    .map(function (u) { return [u, m[u]]; })
    .sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
}

/* ---------- cálculo (= privado.compute) ---------- */
function IGS_round1(x) {
  // round() do Python: meio exato vai para o par.
  var y = x * 10, f = Math.floor(y), diff = y - f;
  var r = diff > 0.5 ? f + 1 : diff < 0.5 ? f : (f % 2 === 0 ? f : f + 1);
  return r / 10;
}

function IGS_ddmmBRT(date) {
  var d = new Date(date.getTime() - 3 * 3600e3);
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return p(d.getUTCDate()) + '/' + p(d.getUTCMonth() + 1);
}

function IGS_compute(caps, followers, following, oldFollowers) {
  var fset = {};
  (followers || []).forEach(function (u) { fset[String(u).toLowerCase()] = 1; });
  var nF = Object.keys(fset).length;
  var order = [], count = {};
  caps.forEach(function (c) { c.contas.forEach(function (u) { if (!count[u]) { count[u] = 0; order.push(u); } count[u]++; }); });
  var ranked = order.slice().sort(function (a, b) { return count[b] - count[a]; }); // estável = most_common
  var posts = caps.map(function (c) {
    var inF = 0, out = 0;
    c.contas.forEach(function (u) { if (fset[u]) inF++; else out++; });
    return { post: c.post, url: 'https://www.instagram.com/p/' + c.post + '/', data: IGS_ddmmBRT(c.quando),
             curtidas: c.n, pct_seguidores: nF ? IGS_round1(100 * inF / nF) : null, de_fora: out };
  });
  var n = caps.length;
  var fieis = ranked.filter(function (u) { return fset[u] && n && count[u] / n >= 0.75; }).map(function (u) { return [u, count[u]]; });
  var nunca = Object.keys(fset).filter(function (u) { return !count[u]; }).sort();
  var fiSet = {};
  (following || []).forEach(function (u) { fiSet[String(u).toLowerCase()] = 1; });
  var naoSeguem = Object.keys(fiSet).filter(function (u) { return !fset[u]; }).sort();
  var sum = 0, sumPct = 0;
  posts.forEach(function (p) { sum += p.curtidas; sumPct += p.pct_seguidores || 0; });
  var out = {
    posts: posts, n_posts: n,
    media_curtidas: n ? IGS_round1(sum / n) : null,
    media_pct: n && nF ? IGS_round1(sumPct / n) : null,
    top_fas: ranked.slice(0, 20).filter(function (u) { return fset[u]; }).slice(0, 15).map(function (u) { return [u, count[u]]; }),
    fieis: fieis, nunca_curtiram: nunca,
    curtem_sem_seguir: order.filter(function (u) { return !fset[u]; }).sort().slice(0, 200),
    seguidores: nF, nao_seguem_de_volta: naoSeguem
  };
  if (oldFollowers) {
    var old = {};
    oldFollowers.forEach(function (u) { old[String(u).toLowerCase()] = 1; });
    out.deixaram_de_seguir = Object.keys(old).filter(function (u) { return !fset[u]; }).sort();
    out.novos_seguidores = Object.keys(fset).filter(function (u) { return !old[u]; }).sort();
  }
  return out;
}

/* Posts que ela ainda precisa anotar: vistos no perfil, sem captura, há pelo menos 2 dias (curtidas já assentaram). */
function IGS_postsParaAnotar(base, now) {
  var t = (now || new Date()).getTime();
  return Object.keys(base.posts_conhecidos).filter(function (c) {
    return !base.capturas[c] && t - IGS_parseDate(base.posts_conhecidos[c]).getTime() >= 2 * 864e5;
  }).sort();
}

/* Painel completo a partir da base guardada. */
function IGS_painel(base, owner, now) {
  var caps = IGS_selectCaptures(Object.keys(base.capturas).map(function (k) { return base.capturas[k]; }), owner, 12, now);
  var ex = base.export, old = base.export_anterior;
  var r = IGS_compute(caps, ex ? ex.followers : [], ex ? ex.following : [], ex && old ? old.followers : null);
  var hist = base.historico_seguidores;
  if (ex && hist && hist.some(function (h) { return h.de; })) {
    // padrão do painel/aviso/Claude: os 7 dias até a exportação mais recente
    var m = IGS_movimentos(hist, IGS_diasAntes(ex.data, 7), ex.data);
    r.novos_seguidores = m.entrou; r.deixaram_de_seguir = m.saiu;
    r.periodo_seguidores = { de: m.de, ate: m.ate, dias: 7 };
    r.historico_seguidores = hist;
  }
  // ficha de cada pessoa no app: em quais posts (índice em r.posts) ela curtiu
  r.curtiu = {};
  caps.forEach(function (c, i) { c.contas.forEach(function (u) { (r.curtiu[u] = r.curtiu[u] || []).push(i); }); });
  r.owner = owner || '';
  r.export_data = ex ? ex.data : null;
  r.para_anotar = IGS_postsParaAnotar(base, now);
  r.gerado_em = (now || new Date()).toISOString();
  return r;
}

/* Resumo enxuto para o Claude: números e listas curtas, nunca o histórico inteiro. */
function IGS_resumoParaIA(p) {
  return {
    seguidores: p.seguidores, posts_capturados: p.n_posts, media_curtidas: p.media_curtidas,
    media_pct_seguidores_que_curtem: p.media_pct,
    posts: p.posts.slice(-8).map(function (x) { return { data: x.data, curtidas: x.curtidas, pct_seguidores: x.pct_seguidores, de_fora: x.de_fora }; }),
    fas_fieis: p.fieis.length, nunca_curtiram: p.nunca_curtiram.length,
    nao_seguem_de_volta: p.nao_seguem_de_volta.length,
    novos_seguidores: p.novos_seguidores ? p.novos_seguidores.length : null,
    deixaram_de_seguir: p.deixaram_de_seguir ? p.deixaram_de_seguir.length : null,
    curtem_sem_seguir: p.curtem_sem_seguir.length
  };
}

if (typeof module !== 'undefined') {
  module.exports = { IGS_validCapture: IGS_validCapture, IGS_emptyBase: IGS_emptyBase, IGS_mergeCapture: IGS_mergeCapture,
    IGS_mergePosts: IGS_mergePosts, IGS_selectCaptures: IGS_selectCaptures, IGS_parseExport: IGS_parseExport,
    IGS_compute: IGS_compute, IGS_painel: IGS_painel, IGS_postsParaAnotar: IGS_postsParaAnotar,
    IGS_resumoParaIA: IGS_resumoParaIA, IGS_round1: IGS_round1,
    IGS_registrarExport: IGS_registrarExport, IGS_movimentos: IGS_movimentos, IGS_diasAntes: IGS_diasAntes,
    IGS_fotoValida: IGS_fotoValida, IGS_mergeFotos: IGS_mergeFotos, IGS_fotosDesde: IGS_fotosDesde,
    IGS_fasSumidos: IGS_fasSumidos, IGS_vaiVem: IGS_vaiVem };
}
