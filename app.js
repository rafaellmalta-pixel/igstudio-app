/* IG Studio (app): mostra o painel. Os dados moram no Drive (texto); aqui fica só uma cópia para abrir rápido e sem internet. */
(function () {
  var VERSAO = '0.12.0';
  // Contas secundárias só ganham as capturas (curtidas, comentários, stories) quando a extensão 0.8.0 estiver na loja.
  var EXT_MULTICONTA = 'sim' === 'sim';
  var raiz = document.getElementById('raiz');
  var LS = window.localStorage;
  var MOVIMENTO = !window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ultimoGerado = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(v) { return v == null ? '—' : Number(v).toLocaleString('pt-BR'); }
  function p(v) { return v == null ? '—' : String(v).replace('.', ',') + '%'; }
  function ig(u) { return 'https://www.instagram.com/' + encodeURIComponent(u) + '/'; }
  function dataBR(d) { return d ? d.split('-').reverse().slice(0, 2).join('/') : ''; }
  function matiz(u) { var h = 2166136261; for (var i = 0; i < u.length; i++) { h ^= u.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (255 + h % 130) % 360; } // só o arco da marca: violeta a coral

  // ---------------- ícones (traço, 24px) ----------------
  var ICON = {
    gente: '<path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M21 19v-1a4 4 0 0 0-3-3.9M15.5 4.2a3.5 3.5 0 0 1 0 6.6"/>',
    coracao: '<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.4 3.8 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.4 0 5.6 3.4 4.4 6.7C19.5 15.4 12 20 12 20z"/>',
    estrela: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
    seta: '<path d="M7 17L17 7M9 7h8v8"/>',
    faisca: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    relogio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    peca: '<path d="M10 3.5h4v3a2 2 0 1 0 4 0v-0h2.5V10h-3a2 2 0 1 0 0 4h3v6.5H14v-3a2 2 0 1 0-4 0v3H3.5V14h3a2 2 0 1 0 0-4h-3V3.5H10z"/>',
    imagem: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="8.7" cy="9.5" r="1.6"/><path d="M4 17l4.8-4.3 3.4 3 2.8-2.4 5 4.2"/>',
    rosto: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    pose: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="9.2" r="2.2"/><path d="M7.8 16.5a4.2 4.2 0 0 1 8.4 0"/>',
    fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    casa: '<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
    calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    grade: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    varinha: '<path d="M4 20L15 9M13 7l4 4"/><path d="M18 3v3M16.5 4.5h3M20 9v2M19 10h2M9 3v2M8 4h2"/>',
    menos: '<path d="M5 12h14"/>',
    lapis: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    baixar: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    enviar: '<path d="M12 15V4M7 8.5l5-5 5 5"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/>'
  };
  function ico(nome, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ICON[nome] + '</svg>'; }

  var avisoT;
  function aviso(html, ms) {
    var a = document.getElementById('aviso');
    a.innerHTML = (/ ✓/.test(html) ? ico('check') : '') + '<span>' + html.replace(' ✓ ', '. ').replace(' ✓', '') + '</span>'; a.hidden = false;
    clearTimeout(avisoT); // o tempo do aviso anterior não esconde este
    if (ms) avisoT = setTimeout(function () { a.hidden = true; }, ms);
    return a;
  }

  // ---------------- pareamento (link #parear=... que o dono manda uma vez) ----------------
  function urlNuvemOk(u) {
    return /^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/.test(u) ||
      (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^\.\/teste\//.test(u));
  }
  function lerPareamento() {
    var m = location.hash.match(/parear=([^&]+)/);
    if (!m) return;
    try {
      var d = JSON.parse(decodeURIComponent(m[1]));
      if (urlNuvemOk(d.u) && /^[A-Za-z0-9]{1,128}$/.test(d.k)) {
        LS.setItem('igs_cfg', JSON.stringify({ u: d.u, k: d.k, o: d.o || '' }));
        LS.removeItem('igs_painel'); LS.removeItem('igs_conta');
        aviso('Pareado ✓ Agora é só instalar o app (menu ⋮ → Instalar).', 6000);
      } else { aviso('Esse link de pareamento não é válido. Peça um link novo.', 8000); }
    } catch (e) { aviso('Esse link de pareamento está incompleto. Copie o link inteiro de novo.', 8000); }
    history.replaceState(null, '', location.pathname + location.search);
  }
  function cfg() { try { return JSON.parse(LS.getItem('igs_cfg') || 'null'); } catch (e) { return null; } }
  // ---------------- contas (a principal é a do pareamento; as outras vêm da nuvem) ----------------
  function principal() { var c = cfg(); return (c && c.o ? c.o : '').toLowerCase(); }
  function contas() { try { var l = JSON.parse(LS.getItem('igs_contas') || '[]'); return l.length ? l : [principal()]; } catch (e) { return [principal()]; } }
  function conta() { var c = LS.getItem('igs_conta'); return c && contas().indexOf(c) >= 0 ? c : principal(); }
  function ehPrincipal() { return conta() === principal(); }
  function lsk(nome) { return ehPrincipal() ? nome : nome + '_' + conta(); } // guarda separado por conta
  function travada() { return !ehPrincipal() && !EXT_MULTICONTA; }

  // ---------------- nuvem ----------------
  function chamar(corpo) {
    var c = cfg();
    if (/^\.\/teste\//.test(c.u) && corpo.acao === 'fotos_ler') return fetch('./teste/fotos.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { ok: true, fotos: {} }; });
    if (/^\.\/teste\//.test(c.u) && corpo.acao === 'editar_foto') return new Promise(function (ok) { // teste: devolve a(s) mesma(s) foto(s)
      var im = corpo.imagem || (JSON.parse(LS.getItem('igs_teste_rosto') || '[]')[0]) || corpo.ref;
      if (corpo.modo === 'imaginar' && !im) return ok({ ok: false, erro: 'sem_rosto', msg: 'Salve suas fotos em "Meu rosto" primeiro.' });
      var lista = []; for (var i = 0; i < (corpo.modo === 'ampliar' ? 1 : Math.min(4, corpo.n || 1)); i++) lista.push(i % 2 && corpo.ref ? corpo.ref : im);
      setTimeout(function () { ok({ ok: true, imagem: lista[0], imagens: lista, modo: corpo.modo, estilo: corpo.estilo, rotulo_ia: corpo.modo !== 'estilo' || corpo.estilo !== 'realista', restantes: 14 }); }, 1500);
    });
    if (/^\.\/teste\//.test(c.u) && corpo.acao === 'rosto_ler') return Promise.resolve({ ok: true, fotos: JSON.parse(LS.getItem('igs_teste_rosto') || '[]') });
    if (/^\.\/teste\//.test(c.u) && corpo.acao === 'rosto_salvar') { LS.setItem('igs_teste_rosto', JSON.stringify(corpo.fotos)); return Promise.resolve({ ok: true, n: corpo.fotos.length }); }
    if (/^\.\/teste\//.test(c.u) && corpo.acao === 'legenda') return new Promise(function (ok) {
      setTimeout(function () { ok({ ok: true, restantes: 19, alt: 'Mulher sorrindo na luz do fim de tarde.', opcoes: [
        { titulo: 'Curta', texto: 'Domingo pedindo calma.\n\nManda pra quem precisa desse respiro.\n\n#fimdetarde #domingo' },
        { titulo: 'Média', texto: 'Tem dia que a luz faz tudo sozinha.\n\nSalva pra lembrar de parar um pouco.\n\n#goldenhour #retrato' },
        { titulo: 'História', texto: 'Era pra ser só uma volta rápida.\nVirou a foto favorita do mês.\n\nQual foi a sua da semana?\n\n#diario' }] }); }, 1200);
    });
    if (/^\.\/teste\//.test(c.u)) return fetch(ehPrincipal() ? c.u : c.u.replace(/\.json$/, '-' + conta() + '.json'), { cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(function (pn) { return { ok: true, painel: pn, contas: [principal(), 'ad_pulchrum'], msg: 'Recebido ✓ (teste)' }; });
    corpo.token = c.k;
    if (!ehPrincipal()) corpo.conta = conta();
    return fetch(c.u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json(); });
  }

  function carregar() {
    var c = cfg();
    if (!c) { telaInicial(); return; }
    var cache = LS.getItem(lsk('igs_painel'));
    if (cache && !ultimoGerado) desenhar(JSON.parse(cache), true);
    else if (!cache && !ultimoGerado) esperando(conta(), true);
    var pedida = conta();
    chamar({ acao: 'painel' }).then(function (r) {
      if (pedida !== conta()) return; // ela trocou de conta enquanto buscava
      if (!r.ok && r.erro === 'conta') { LS.removeItem('igs_conta'); ultimoGerado = null; carregar(); return; }
      if (!r.ok) { statusCopia('Não consegui atualizar'); aviso('Não consegui buscar o painel (' + esc(r.erro) + ').', 5000); return; }
      var contasAntes = contas().join();
      if (r.contas && r.contas.length) LS.setItem('igs_contas', JSON.stringify(r.contas));
      if (r.painel) {
        var novo = r.painel.gerado_em !== ultimoGerado;
        var tinha = !!ultimoGerado;
        LS.setItem(lsk('igs_painel'), JSON.stringify(r.painel));
        if (novo || contas().join() !== contasAntes) desenhar(r.painel, false);
        else { var st = raiz.querySelector('#status'); if (st) st.textContent = 'Atualizado ' + quandoGerado(r.painel); } // mesmos dados: não fecha o que ela abriu
        if (novo && tinha) aviso('Painel atualizado ✓', 3000);
        sincronizarFotos();
      } else if (!cache) esperando(conta(), false);
    }, function () {
      if (cache || ultimoGerado) { if (pedida === conta()) { statusCopia('Sem internet'); if (aba !== 'resumo') aviso('Sem internet: mostrando a última versão salva.', 4000); } }
      else { raiz.innerHTML = capa(conta(), 'Sem internet', 'Conecte o celular para buscar seu painel pela primeira vez.') + '<button type="button" class="botao" id="de-novo">Tentar de novo</button>'; raiz.querySelector('#de-novo').onclick = carregar; ligarFoto(conta()); ligarTrocar(); }
    });
    receberCompartilhado();
  }

  function statusCopia(motivo) { // a busca falhou: diz isso na capa e de quando é o que está na tela
    var el = raiz.querySelector('#status'); if (!el || !R) return;
    el.innerHTML = '<span class="offline">' + motivo + '</span>, cópia de ' + esc(quandoGerado(R).replace(/^em /, ''));
  }
  function quandoGerado(r) {
    var g = r.gerado_em ? new Date(r.gerado_em) : null;
    return !g ? 'antes' : g.toDateString() === new Date().toDateString() ? 'hoje às ' + g.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : 'em ' + g.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
  }

  // Botão-favorito do Chrome (reserva): o arquivo compartilhado chega pelo service worker.
  function receberCompartilhado() {
    if (!('caches' in window)) return;
    caches.open('igs-recebidos').then(function (cache) {
      return cache.keys().then(function (reqs) {
        return Promise.all(reqs.map(function (rq) {
          return cache.match(rq).then(function (res) { return res.json(); }).then(function (dados) {
            return chamar({ acao: 'captura', dados: dados }).then(function (r) {
              if (r.ok) { cache.delete(rq); aviso(esc(r.msg), 4000); carregarDepois(); }
            });
          }).catch(function () {});
        }));
      });
    });
  }
  var t; function carregarDepois() { clearTimeout(t); t = setTimeout(carregar, 800); }

  // ---------------- peças ----------------
  var ABAS = [['resumo', 'Resumo', 'casa'], ['seguidores', 'Seguidores', 'gente'], ['posts', 'Posts', 'grade'], ['pessoas', 'Pessoas', 'coracao'], ['fotos', 'Fotos', 'varinha']];
  var aba = LS.getItem('igs_aba') || 'resumo', R = null;
  function toque() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }

  // ---------------- fotos de perfil (vêm da extensão; ficam guardadas no celular) ----------------
  var FOTOS = {}, fotosDesde = null, RE_FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/;
  function foto(u) { var f = FOTOS[u]; return f && RE_FOTO.test(f) ? f : null; }
  function carregarFotosSalvas() {
    if (!('caches' in window)) return Promise.resolve();
    return caches.open('igs-fotos').then(function (c) { return c.match('fotos'); })
      .then(function (r) { return r ? r.json() : null; })
      .then(function (d) { if (d) { FOTOS = d.fotos || {}; fotosDesde = d.agora || null; aplicarFotos(); } }).catch(function () {});
  }
  function sincronizarFotos() {
    chamar({ acao: 'fotos_ler', desde: fotosDesde }).then(function (r) {
      if (!r || !r.ok || !r.fotos) return;
      var ks = Object.keys(r.fotos);
      ks.forEach(function (u) { FOTOS[u] = r.fotos[u]; });
      fotosDesde = r.agora || fotosDesde;
      if ('caches' in window) caches.open('igs-fotos').then(function (c) { return c.put('fotos', new Response(JSON.stringify({ fotos: FOTOS, agora: fotosDesde }))); });
      if (ks.length) aplicarFotos();
    }).catch(function () {});
  }
  function aplicarFotos() {
    raiz.querySelectorAll('span.av[data-av]').forEach(function (el) {
      var f = foto(el.getAttribute('data-av'));
      if (f) el.outerHTML = '<img class="' + el.className + '" data-av="' + esc(el.getAttribute('data-av')) + '" src="' + f + '" alt="">';
    });
    var a = raiz.querySelector('.anel .avatar');
    if (a && foto(chaveDona()) && a.getAttribute('src') !== foto(chaveDona())) a.outerHTML = avatarGrande(R && R.owner);
  }
  function chaveDona() { return ehPrincipal() ? '__dona' : '__dona_' + conta(); }
  function fotoSalva() { var f = foto(chaveDona()) || LS.getItem(lsk('igs_foto')) || (ehPrincipal() ? null : foto(conta())); return f && RE_FOTO.test(f) ? f : null; }
  function avatarGrande(o) {
    var f = fotoSalva();
    return f ? '<img class="avatar" src="' + f + '" alt="Sua foto">'
      : '<div class="avatar">' + esc((o || 'I')[0].toUpperCase()) + '<span class="cam">' + ico('mais') + '</span></div>';
  }
  // Capa: o único momento ousado do app. Foto dela, status e uma frase que resume a semana.
  function capa(o, status, frase) {
    var nome = o ? '@' + esc(o) : 'IG Studio';
    var partes = frase ? frase.split(/\.\s+/) : []; // a 1ª frase é a manchete; o resto, a linha de apoio
    var manchete = partes.length > 1 ? partes.shift() + '.' : partes.shift();
    return '<header class="capa">' + lente() + '<div class="quem"><div>' +
      (contas().length > 1 ? '<button type="button" class="trocar" id="trocar" aria-label="Trocar de conta"><b>' + nome + '</b>' + ico('chevron', 'baixo') + '</button>'
        : '<b>' + nome + '</b>') + '<span id="status">' + status + '</span></div>' +
      '<label class="anel" aria-label="Trocar sua foto"><input type="file" accept="image/*" id="foto-in" hidden>' + avatarGrande(o) + '</label></div>' +
      (manchete ? '<p class="frase">' + manchete + '</p>' : '') + (partes.length ? '<p class="frase2">' + partes.join('. ') + '</p>' : '') + '</header>';
  }
  // As 8 lâminas do diafragma do logo. Cada uma vai da borda da abertura até fora da capa; a cor segue o ângulo
  // (coral atrás do nome, carmim na frase, violeta embaixo), sempre escura o bastante para o texto branco.
  function lente() {
    var N = 8, r = 66, R0 = 900, g = Math.PI * 2 / N, giro = 0.37, defs = '', h = '';
    var cores = ['#a81f55', '#c4452f', '#dd6b3c', '#b3264f', '#7a1f6e', '#45178a', '#32126b', '#561c94'];
    function f(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    function v(k) { return [r * Math.cos(k * g + giro), r * Math.sin(k * g + giro)]; }
    function fora(k) { // onde a reta v(k) -> v(k+1) sai do círculo
      var a = v(k), b = v(k + 1), dx = b[0] - a[0], dy = b[1] - a[1], m = Math.sqrt(dx * dx + dy * dy); dx /= m; dy /= m;
      var pd = a[0] * dx + a[1] * dy, t = -pd + Math.sqrt(pd * pd + R0 * R0 - r * r);
      return [a[0] + dx * t, a[1] + dy * t, dx, dy];
    }
    for (var k = 0; k < N; k++) {
      var a = v(k + 1), p = fora(k), q = fora(k + 1), nx = -p[3], ny = p[2]; // normal: para dentro da lâmina
      defs += '<linearGradient id="lm' + k + '" gradientUnits="userSpaceOnUse" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + (a[0] + nx * 300).toFixed(1) + '" y2="' + (a[1] + ny * 300).toFixed(1) + '">' +
        '<stop offset="0" stop-color="#1c0630" stop-opacity=".62"/><stop offset=".28" stop-color="#1c0630" stop-opacity=".2"/><stop offset="1" stop-color="#1c0630" stop-opacity="0"/></linearGradient>';
      var d = 'M' + f(a) + 'L' + f(p) + 'A' + R0 + ' ' + R0 + ' 0 0 1 ' + f(q) + 'Z';
      h += '<path d="' + d + '" fill="' + cores[k] + '" stroke="' + cores[k] + '"/><path d="' + d + '" fill="url(#lm' + k + ')"/>' +
        '<path d="M' + f(a) + 'L' + f(p) + '" stroke="#fff" stroke-opacity=".13"/>';
    }
    return '<svg class="lente" viewBox="-900 -900 1800 1800" aria-hidden="true"><defs>' + defs + '</defs>' + h + '</svg>';
  }
  function titulo(t, sub) { return '<header class="titulo"><h1>' + t + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</header>'; }
  function ligarFoto(o) {
    var inp = raiz.querySelector('#foto-in');
    if (!inp) return;
    inp.onchange = function () {
      var arq = inp.files && inp.files[0];
      if (!arq) return;
      var img = new Image(), url = URL.createObjectURL(arq);
      img.onload = function () {
        var lado = Math.min(img.width, img.height), cv = document.createElement('canvas');
        cv.width = cv.height = 320;
        cv.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 320, 320);
        URL.revokeObjectURL(url);
        try { LS.setItem(lsk('igs_foto'), cv.toDataURL('image/jpeg', 0.86)); } catch (e) { aviso('Não deu para salvar essa foto.', 4000); return; }
        var a = raiz.querySelector('.anel .avatar'); if (a) a.outerHTML = avatarGrande(o);
        aviso('Foto salva ✓ Ela fica só neste celular.', 3500);
      };
      img.src = url;
    };
  }
  function cartao(titulo, corpo, extra, acao) {
    var card = '<div class="card ' + (extra || '') + '">' + corpo + '</div>';
    return titulo ? '<section class="bloco"><h2><span>' + titulo + '</span>' + (acao ? '<small>' + acao + '</small>' : '') + '</h2>' + card + '</section>' : card;
  }
  function avatarMini(u, cls) {
    var f = foto(u);
    if (f) return '<img class="av ' + (cls || '') + '" data-av="' + esc(u) + '" src="' + f + '" alt="">';
    return '<span class="av ' + (cls || '') + '" data-av="' + esc(u) + '" style="--h:' + matiz(u) + '">' + esc(u.replace(/[^a-z0-9]/gi, '').charAt(0).toUpperCase() || '·') + '</span>';
  }
  // Cada pessoa é um botão que abre a ficha dela.
  function linhas(lista, opts) {
    opts = opts || {};
    if (!lista.length) return '<p class="note">' + (opts.vazio || 'Ninguém por aqui.') + '</p>';
    var max = opts.max || 40;
    function linha(x, i) {
      var u = Array.isArray(x) ? x[0] : x, k = Array.isArray(x) ? x[1] : null;
      return '<button type="button" class="linha' + (i >= max ? ' extra' : '') + '" data-u="' + esc(u) + '">' + avatarMini(u) +
        '<span class="u">@' + esc(u) + (opts.sub && k != null ? '<small>' + esc(k) + '</small>' : '') + '</span>' + (k != null && !opts.sub ? '<span class="badge">' + esc(opts.fmt ? opts.fmt(k) : k) + '</span>' : '') + ico('chevron', 'chev') + '</button>';
    }
    return '<div class="lista">' + lista.map(linha).join('') + '</div>' +
      (lista.length > max ? '<button type="button" class="mais" data-mais>Ver todos (' + n(lista.length) + ')</button>' : '');
  }
  function grupo(titulo, lista, cor, opts) {
    return '<details class="grupo"><summary><span class="g-t">' + titulo + '</span><span class="g-n ' + (cor || '') + '">' + n(lista.length) + '</span>' +
      ico('chevron', 'chev') + '</summary><div class="g-c">' + linhas(lista, opts) + '</div></details>';
  }

  // Linha do total de seguidores ao longo das exportações (toque para ver o valor).
  function grafico(hist) {
    var pts = hist.slice(-120);
    if (pts.length < 2) return '<p class="note">O gráfico aparece a partir da segunda exportação.</p>';
    var W = 320, H = 92, pad = 6;
    var vals = pts.map(function (h) { return h.total; });
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    var folga = Math.max(10, mx * 0.06) - (mx - mn); // não exagera variações pequenas
    if (folga > 0) { mx += folga / 2; mn -= folga / 2; }
    var xy = pts.map(function (h, i) {
      return [pad + i * (W - 2 * pad) / (pts.length - 1), pad + (H - 2 * pad) * (1 - (h.total - mn) / (mx - mn))];
    });
    var d = 'M' + xy[0][0].toFixed(1) + ' ' + xy[0][1].toFixed(1);
    for (var i = 0; i < xy.length - 1; i++) {
      var p0 = xy[i - 1] || xy[i], p1 = xy[i], p2 = xy[i + 1], p3 = xy[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    var last = xy[xy.length - 1];
    return '<div class="spark" data-pts=\'' + esc(JSON.stringify(pts.map(function (h, i) { return [h.data, h.total, xy[i][0], xy[i][1]]; }))) + '\'>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Total de seguidores por exportação">' +
      '<defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".2"/>' +
      '<stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="area" d="' + d + ' L' + last[0].toFixed(1) + ' ' + H + ' L' + pad + ' ' + H + ' Z" fill="url(#gs)"/>' +
      '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>' +
      '</svg><i class="ponto" style="left:' + (100 * last[0] / W) + '%;top:' + last[1].toFixed(1) + 'px"></i>' +
      '<div class="dica" hidden></div><div class="eixo"><span>' + n(pts[0].total) + ' em ' + dataBR(pts[0].data) + '</span><span>' + n(pts[pts.length - 1].total) + ' em ' + dataBR(pts[pts.length - 1].data) + '</span></div></div>';
  }

  // ---------------- idade da exportação (o total de seguidores é o do dia dela, não o de agora) ----------------
  function idadeExport(r) { return r.export_data ? Math.max(0, Math.round((Date.parse(hojeISO()) - Date.parse(r.export_data)) / 864e5)) : 0; }
  // Atrasada = passou do dobro do intervalo de costume (diária, semanal ou mensal), com 3 dias de folga mínima.
  // Com uma exportação só não dá para saber o costume: espera 7 dias.
  function exportAtrasada(r) {
    if (!r.export_data) return false;
    var h = (r.historico_seguidores || []).filter(function (x) { return x.de; }).slice(-5);
    var vaos = h.map(function (x) { return (Date.parse(x.data) - Date.parse(x.de)) / 864e5; }).sort(function (a, b) { return a - b; });
    var limite = vaos.length ? Math.max(3, 2 * vaos[Math.floor(vaos.length / 2)]) : 7;
    return idadeExport(r) > limite;
  }
  function haDias(d) { return d === 0 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias'; }
  function diaMes(d) { var p = d.split('-'); return +p[2] + ' de ' + MESES[+p[1] - 1]; }
  function avisoExport(r) {
    if (!exportAtrasada(r)) return '';
    return '<div class="atraso">' + ico('relogio') + '<div><b>Sem exportação nova há ' + idadeExport(r) + ' dias</b>' +
      '<p>O total de hoje pode ser outro. No Google Drive, pesquise <b>meta</b> e compartilhe a pasta mais recente, como Leitor, com o mesmo e-mail das outras. ' +
      'Se não houver pasta nova, veja se o Drive está cheio.</p></div></div>';
  }

  // A frase da capa: o que mudou, em português comum, só com números do painel.
  function frase(r) {
    var f = [];
    if (r.periodo_seguidores && r.novos_seguidores) {
      var e = r.novos_seguidores.length, s = r.deixaram_de_seguir.length;
      var velha = exportAtrasada(r), ate = velha ? diaMes(r.export_data) : '';
      f.push(!e && !s ? 'Seus seguidores ficaram estáveis ' + (velha ? 'na semana até ' + ate + '.' : 'nos últimos 7 dias.')
        : (velha ? 'Na semana até ' + ate + ', ' : 'Nos últimos 7 dias, ') + (e ? n(e) + (e > 1 ? ' pessoas começaram' : ' pessoa começou') + ' a seguir você' : 'ninguém novo começou a seguir você') +
          (s ? ' e ' + n(s) + ' deixa' + (s > 1 ? 'ram' : 'ou') + '.' : ' e ninguém deixou.'));
    } else if (r.export_data) f.push(exportAtrasada(r) ? 'Você tinha ' + n(r.seguidores) + ' seguidores em ' + diaMes(r.export_data) + '.' : 'Você tem ' + n(r.seguidores) + ' seguidores.');
    if (travada()) { /* curtidas desta conta só com a extensão nova */ }
    else if (r.n_posts >= 2) {
      var u = r.posts[r.posts.length - 1], m = r.media_curtidas;
      var rk = r.ultimo_rank;
      if (rk && rk.de >= 3 && rk.posicao <= 3) f.push('Seu último post teve ' + n(u.curtidas) + ' curtidas: ' + (rk.posicao === 1 ? 'o melhor' : 'o ' + rk.posicao + 'º melhor') + ' dos últimos 30 dias.');
      else f.push('Seu último post teve ' + n(u.curtidas) + ' curtidas, ' +
        (u.curtidas > m * 1.1 ? 'acima da' : u.curtidas < m * 0.9 ? 'abaixo da' : 'perto da') + ' sua média de ' + n(Math.round(m)) + '.');
    } else if (r.n_posts === 1) f.push('Seu primeiro post anotado teve ' + n(r.posts[0].curtidas) + ' curtidas.');
    return f.join(' ').replace(/(\d) /g, '$1\u00a0') || 'Seu painel começa quando a primeira exportação chegar.';
  }

  // ---------------- telas ----------------
  function telaInicial() {
    document.getElementById('abas').hidden = true;
    raiz.innerHTML = '<div class="boas"><img class="logo" src="logo-256.png" alt="">' +
      '<h1>IG Studio</h1><p class="lead">Seu painel do Instagram, com a conta privada.</p>' +
      cartao('', '<ol class="passos"><li><b>Abra no Firefox</b> o link de pareamento que você recebeu.</li>' +
        '<li>No Firefox, menu ⋮ → <b>Instalar</b> (ou "Adicionar à tela inicial").</li>' +
        '<li>Pronto: o ícone IG Studio aparece na sua tela inicial.</li></ol>') + '</div>';
  }

  function esperando(o, carregando) {
    document.getElementById('abas').hidden = true;
    function passo(estado, icone, titulo, texto) {
      return '<div class="passo ' + estado + '"><span class="pi">' + ico(icone) + '</span><div><b>' + titulo + '</b><span>' + texto + '</span></div></div>';
    }
    if (carregando) {
      raiz.innerHTML = capa(o, 'Buscando seu painel…', '') + '<div class="card"><i class="osso alto"></i><i class="osso graf"></i></div>' +
        '<div class="card"><i class="osso"></i><i class="osso"></i><i class="osso curto"></i></div>';
      ligarFoto(o); ligarTrocar(); return;
    }
    raiz.innerHTML = capa(o, 'Quase lá', 'Seu painel aparece aqui assim que a primeira exportação chegar.') +
      cartao('O que falta',
        passo('ok', 'check', 'App pareado', 'Tudo certo por aqui.') +
        passo('espera', 'relogio', 'Exportação dos seguidores', 'Quando o Instagram terminar e você compartilhar a pasta, o painel aparece sozinho.') +
        passo('depois', 'peca', 'Extensão de curtidas', 'É o IG Studio, na loja de extensões do Firefox.'), 'passos-card') +
      '<p class="note centro">Você pode fechar o app. Ele se atualiza sozinho.</p>';
    ligarFoto(o); ligarTrocar();
  }

  function paraAnotar(r) {
    if (travada() || !r.para_anotar || !r.para_anotar.length) return '';
    return cartao('Para anotar', '<div class="anotar">' + r.para_anotar.map(function (code) {
      return '<a class="pilula" href="https://www.instagram.com/p/' + encodeURIComponent(code) + '/?igs=1' + (ehPrincipal() ? '' : '&c=' + encodeURIComponent(conta())) + '" target="_blank" rel="noopener">' +
        ico('coracao') + 'Post ' + esc(code.slice(0, 6)) + '</a>';
    }).join('') + '</div><p class="note">Abra no Firefox, toque nas curtidas do post, role a lista até o fim e toque em <b>Enviar</b>.</p>', 'destaque',
      r.para_anotar.length + (r.para_anotar.length > 1 ? ' posts' : ' post'));
  }

  function cartaoTrava(oque) {
    return cartao('', '<div class="trava">' + ico('relogio') + '<div><b>' + oque + ' de @' + esc(conta()) + ' chegam na próxima atualização</b>' +
      '<p class="note">Os seguidores desta conta já aparecem. Curtidas, comentários e stories dependem da extensão nova, que está na loja da Mozilla. ' +
      'Até lá, anote no Firefox só os posts de @' + esc(principal()) + '.</p></div></div>');
  }
  function escolherConta() {
    var dlg = document.getElementById('ficha'), atual = conta();
    dlg.innerHTML = '<h2 class="cal-t">Suas contas</h2><div class="lista">' + contas().map(function (c) {
      return '<button type="button" class="linha" data-c="' + esc(c) + '">' + avatarMini(c) + '<span class="u">@' + esc(c) +
        (c === principal() ? '<small>principal</small>' : '') + '</span>' + (c === atual ? ico('check', 'chev marcado') : ico('chevron', 'chev')) + '</button>';
    }).join('') + '</div><button type="button" class="botao sec" data-fechar>Fechar</button>';
    dlg.querySelectorAll('[data-c]').forEach(function (b) {
      b.onclick = function () {
        var c = b.getAttribute('data-c'); fecharFicha();
        if (c === atual) return;
        LS.setItem('igs_conta', c); toque();
        ultimoGerado = null; R = null; window.scrollTo(0, 0);
        carregar();
      };
    });
    dlg.querySelector('[data-fechar]').onclick = function () { fecharFicha(); };
    dlg.onclick = function (e) { if (e.target === dlg) fecharFicha(); };
    toque();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function ligarTrocar() { var b = raiz.querySelector('#trocar'); if (b) b.onclick = escolherConta; }

  // ---------------- metas (ficam no celular) ----------------
  function metas() { try { return JSON.parse(LS.getItem(lsk('igs_metas')) || 'null') || { posts: 3, seg: null }; } catch (e) { return { posts: 3, seg: null }; } }
  function hojeISO() { var d = new Date(); return iso(d.getFullYear(), d.getMonth(), d.getDate()); }
  function segundaDe(d) { // segunda-feira da semana de d (YYYY-MM-DD)
    var x = new Date(d + 'T12:00:00Z'), dw = (x.getUTCDay() + 6) % 7;
    return new Date(x.getTime() - dw * 864e5).toISOString().slice(0, 10);
  }
  function semanas(datas, alvo) {
    var porSem = {}; (datas || []).forEach(function (d) { var s = segundaDe(d); porSem[s] = (porSem[s] || 0) + 1; });
    var atual = segundaDe(hojeISO()), nesta = porSem[atual] || 0, seq = 0;
    var s = nesta >= alvo ? atual : IGS_diasAntes(atual, 7);
    for (var i = 0; i < 17 && (porSem[s] || 0) >= alvo; i++) { seq++; s = IGS_diasAntes(s, 7); }
    return { nesta: nesta, seguidas: seq };
  }
  function ritmoSeguidores(hist) { // seguidores por dia, nos últimos ~30 dias
    if (!hist || hist.length < 2) return null;
    var fim = hist[hist.length - 1], lim = IGS_diasAntes(fim.data, 30), ini = hist[0];
    for (var i = hist.length - 1; i >= 0; i--) if (hist[i].data <= lim) { ini = hist[i]; break; }
    var dias = (new Date(fim.data) - new Date(ini.data)) / 864e5;
    return dias >= 3 ? (fim.total - ini.total) / dias : null;
  }
  function cartaoMetas(r) {
    var m = metas(), sem = semanas(r.posts_datas, m.posts), h = '';
    var pontos = ''; for (var i = 0; i < Math.max(m.posts, sem.nesta); i++) pontos += '<i class="' + (i < sem.nesta ? 'sim' : '') + '"></i>';
    h += '<div class="meta"><div class="meta-t"><span>Posts nesta semana</span><b>' + sem.nesta + ' de ' + m.posts + '</b></div>' +
      '<div class="meta-p" role="img" aria-label="' + sem.nesta + ' de ' + m.posts + ' posts">' + pontos + '</div>' +
      '<p class="note">' + (sem.nesta >= m.posts ? 'Meta da semana batida. ' : 'Falta' + (m.posts - sem.nesta > 1 ? 'm ' : ' ') + (m.posts - sem.nesta) + ' até domingo. ') +
      (sem.seguidas > 1 ? sem.seguidas + ' semanas seguidas batendo a meta.' : sem.seguidas === 1 ? '1 semana batendo a meta.' : '') + '</p></div>';
    if (m.seg && r.seguidores != null) {
      var falta = m.seg - r.seguidores, rit = ritmoSeguidores(r.historico_seguidores);
      var pct = Math.max(0, Math.min(100, 100 * r.seguidores / m.seg));
      h += '<div class="meta"><div class="meta-t"><span>Meta de seguidores</span><b>' + n(r.seguidores) + ' de ' + n(m.seg) + '</b></div>' +
        '<div class="meta-barra"><i style="width:' + pct.toFixed(1) + '%"></i></div><p class="note">' +
        (falta <= 0 ? 'Meta batida. Hora de escolher a próxima.' : 'Faltam ' + n(falta) + '. ' +
          (rit * 7 >= 1 ? 'No ritmo atual (' + (rit >= 1 ? '+' + n(Math.round(rit)) + ' por dia' : '+' + n(Math.round(rit * 7)) + ' por semana') + '), chega em ' + prazo(falta / rit) + '.'
            : 'No ritmo dos últimos 30 dias ainda não dá para prever quando.')) + '</p></div>';
    }
    return cartao('Metas', h, 'metas', '<button type="button" class="link" id="metas-ed">' + ico('lapis') + 'Editar</button>');
  }
  function prazo(dias) {
    if (dias < 10) return 'uns ' + Math.max(1, Math.round(dias)) + ' dias';
    if (dias < 70) return 'umas ' + Math.round(dias / 7) + ' semanas';
    if (dias < 730) return 'uns ' + Math.round(dias / 30) + ' meses';
    return 'mais de 2 anos';
  }
  function editarMetas(r) {
    var m = metas(), dlg = document.getElementById('ficha');
    var seg = m.seg || Math.ceil(((r.seguidores || 0) + 50) / 50) * 50;
    function passo(id, rot, v, sub) {
      return '<div class="passo-n"><div><b>' + rot + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' +
        '<button type="button" data-d="-1" data-c="' + id + '" aria-label="Menos">' + ico('menos') + '</button>' +
        '<output id="' + id + '">' + n(v) + '</output>' +
        '<button type="button" data-d="1" data-c="' + id + '" aria-label="Mais">' + ico('mais') + '</button></div>';
    }
    dlg.innerHTML = '<h2 class="cal-t">Suas metas</h2>' + passo('mp', 'Posts por semana', m.posts, 'de segunda a domingo') +
      '<label class="chave"><input type="checkbox" id="ms-on"' + (m.seg ? ' checked' : '') + '><span>Meta de seguidores</span></label>' +
      '<div id="ms-box"' + (m.seg ? '' : ' hidden') + '>' + passo('ms', 'Chegar a', seg, 'hoje: ' + n(r.seguidores)) + '</div>' +
      '<button type="button" class="botao" id="metas-ok">Salvar</button><button type="button" class="botao sec" data-fechar>Cancelar</button>';
    var v = { mp: m.posts, ms: seg };
    dlg.querySelectorAll('[data-c]').forEach(function (b) {
      b.onclick = function () {
        var c = b.getAttribute('data-c'), d = +b.getAttribute('data-d');
        v[c] = c === 'mp' ? Math.max(1, Math.min(14, v[c] + d)) : Math.max(50, Math.round(v[c] / 50) * 50 + d * 50);
        dlg.querySelector('#' + c).textContent = n(v[c]); toque();
      };
    });
    var on = dlg.querySelector('#ms-on');
    on.onchange = function () { dlg.querySelector('#ms-box').hidden = !on.checked; };
    dlg.querySelector('#metas-ok').onclick = function () {
      LS.setItem(lsk('igs_metas'), JSON.stringify({ posts: v.mp, seg: on.checked ? v.ms : null }));
      var el = raiz.querySelector('.bloco .metas'); if (el) el.closest('.bloco').outerHTML = cartaoMetas(r);
      ligarMetas(r); fecharFicha(); aviso('Metas salvas ✓', 2500);
    };
    dlg.querySelector('[data-fechar]').onclick = function () { fecharFicha(); };
    dlg.onclick = function (e) { if (e.target === dlg) fecharFicha(); };
    toque();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function ligarMetas(r) { var b = raiz.querySelector('#metas-ed'); if (b) b.onclick = function () { editarMetas(r); }; }

  // ---------------- horário, formato, comentários, stories ----------------
  var NOME_FORMATO = { foto: 'Foto', carrossel: 'Carrossel', reels: 'Reels', video: 'Vídeo' };
  function barrinhas(itens, rotulo) {
    var mx = Math.max.apply(null, itens.map(function (x) { return x.media; }).concat([1]));
    return '<div class="hbarras">' + itens.map(function (x, i) {
      return '<div class="hb' + (i === 0 ? ' top' : '') + '"><span class="hb-n">' + esc(rotulo(x)) + '</span><span class="hb-b"><i style="width:' +
        (100 * x.media / mx).toFixed(1) + '%"></i></span><span class="hb-v">' + n(Math.round(x.media)) + '<small>' + x.n + (x.n > 1 ? ' posts' : ' post') + '</small></span></div>';
    }).join('') + '</div>';
  }
  function cartaoHorario(r) {
    var h = r.horario;
    if (!h) return '';
    if (!h.pronto) return cartao('Melhor dia e horário', '<p class="vazio-t">Faltam ' + (6 - h.n) + ' post' + (6 - h.n > 1 ? 's' : '') + ' com data.</p>' +
      '<p class="note">Precisa de 6 posts com dia e hora para comparar; agora tem ' + h.n + '. A data é anotada sozinha quando você abre um post pelo botão "Para anotar".</p>');
    var c = h.melhor ? '<p class="destaque-t">' + esc(h.melhor.nome.charAt(0).toUpperCase() + h.melhor.nome.slice(1)) + '</p>' +
      '<p class="note sub">' + (h.melhor.vs_media > 0 ? '+' + String(h.melhor.vs_media).replace('.', ',') + '% de curtidas em relação à sua média' : 'Perto da sua média') + ', em ' + h.melhor.n + ' posts.</p>'
      : '<p class="note sub">Ainda não tem 2 posts no mesmo dia e período para apontar um melhor.</p>';
    return cartao('Melhor dia e horário', c + '<h3 class="mini">Por período</h3>' + barrinhas(h.por_periodo, function (x) { return x.nome.charAt(0).toUpperCase() + x.nome.slice(1); }) +
      '<h3 class="mini">Por dia</h3>' + barrinhas(h.por_dia, function (x) { return x.nome.charAt(0).toUpperCase() + x.nome.slice(1, 3); }) +
      '<p class="note">Média de curtidas, no horário de Brasília. É tendência, não regra: poucos posts mudam muito a conta.</p>');
  }
  function cartaoFormatos(r) {
    var f = r.formatos || [];
    if (!f.length) return '';
    return cartao('Formato que mais rende', (f.length > 1 ? '<p class="destaque-t">' + NOME_FORMATO[f[0].formato] + '</p><p class="note sub">' +
      n(Math.round(100 * (f[0].media / f[1].media - 1))) + '% mais curtidas que ' + NOME_FORMATO[f[1].formato].toLowerCase() + ', em média.</p>'
      : '<p class="note sub">Só tem ' + NOME_FORMATO[f[0].formato].toLowerCase() + ' anotado até agora. Quando tiver outro formato, dá para comparar.</p>') +
      barrinhas(f, function (x) { return NOME_FORMATO[x.formato] || x.formato; }));
  }
  function cartaoComentarios(r) {
    if (!r.n_posts) return '';
    if (!r.n_posts_comentarios) return cartao('Quem comenta', '<p class="note">Para ver quem comenta: no Firefox, abra os comentários de um post seu, role até o fim e toque em <b>Enviar</b>.</p>');
    return cartao('Quem comenta', linhas(r.quem_comenta, { max: 8, fmt: function (k) { return k + ' de ' + r.n_posts_comentarios; } }) +
      '<p class="note">Em ' + r.n_posts_comentarios + ' post' + (r.n_posts_comentarios > 1 ? 's' : '') + ' com comentários anotados.</p>', 'lista-card');
  }
  function cartaoStories(r) {
    var st = r.stories || [];
    if (!st.length) return cartao('Stories', '<p class="note">Para ver quem assiste: no Firefox, abra seu story, toque em <b>Visto por</b>, role a lista até o fim e toque em <b>Enviar</b>. Faça isso antes do story sumir (24 h).</p>');
    var media = st.reduce(function (a, s) { return a + s.n; }, 0) / st.length;
    return cartao('Stories', '<div class="metricas"><div><b>' + st.length + '</b><span>stories anotados em 12 semanas</span></div>' +
      '<div><b>' + n(Math.round(media)) + '</b><span>pessoas viram, em média</span></div></div>' +
      '<h3 class="mini">Quem mais vê</h3>' + linhas(r.top_stories, { max: 8, fmt: function (k) { return k + ' de ' + st.length; } }) +
      grupo('Veem mas não curtem', r.veem_mas_nao_curtem || [], '', { vazio: 'Aparece com 2 ou mais stories anotados.' }) +
      grupo('Pararam de ver', r.pararam_de_ver || [], 'down', { fmt: function (k) { return 'viu ' + k; }, vazio: 'Ninguém parou de ver seus 3 últimos stories.' }), 'lista-card');
  }

  function cartaoAmigos(r) {
    var l = r.melhores_amigos || [];
    if (!l.length) return '';
    function motivo(x) {
      var m = [];
      if (x[2]) m.push(x[2] + (x[2] > 1 ? ' curtidas' : ' curtida'));
      if (x[3]) m.push(x[3] + (x[3] > 1 ? ' comentários' : ' comentário'));
      if (x[4]) m.push(x[4] + ' stories');
      return m.join(', ');
    }
    return cartao('Sugestão de Melhores amigos', linhas(l.map(function (x) { return [x[0], motivo(x)]; }), { max: 10, sub: true }) +
      '<p class="note">Quem segue você e mais interage. Para adicionar: no Instagram, seu perfil → ☰ → <b>Melhores amigos</b>. O app não mexe na sua lista.</p>', 'lista-card');
  }

  // ---------------- edição de foto (Gemini, pela nuvem) ----------------
  var ESTILOS = [['realista', 'Realista', 'Retoque leve, pele com textura, cor natural'], ['retrato_natural', 'Retrato natural', 'Luz suave de janela, sem cara de filtro'],
    ['janela', 'Janela', 'Luz lateral de janela, sombras macias'], ['golden_hour', 'Golden hour', 'Luz quente de fim de tarde'], ['dramatico', 'Dramático', 'Contraste forte, fundo escuro, clima de pintura']];
  var MODOS = [['estilo', 'Estilo', 'varinha', 'Edite uma foto sua no estilo que escolher'],
    ['referencia', 'Copiar pose', 'pose', 'Sua foto na pose e no ângulo de uma referência'],
    ['ajustar', 'Ajustar', 'lapis', 'Peça uma mudança: tirar algo, trocar a cor, arrumar um detalhe ou trazer algo de outra foto'],
    ['imaginar', 'Imaginar', 'faisca', 'Descreva uma foto e ela sai com o seu rosto']];
  var BOTAO_MODO = { estilo: 'Editar foto', referencia: 'Copiar pose', ajustar: 'Ajustar foto', imaginar: 'Criar foto' };
  var PROPORCOES = ['1:1', '4:5', '3:4', '2:3', '9:16', '5:4', '4:3', '3:2', '16:9'];
  function proporcao(w, h) {
    var r = w / h, m = '4:5', b = 9;
    PROPORCOES.forEach(function (p) { var a = p.split(':'), d = Math.abs(Math.log(r / (a[0] / a[1]))); if (d < b) { b = d; m = p; } });
    return m;
  }
  function chipsGrupo(nome, rotulo, opcoes, atual) {
    return '<div class="chips" role="radiogroup" aria-label="' + rotulo + '" data-g="' + nome + '">' + opcoes.map(function (o) {
      return '<button type="button" role="radio" data-v="' + o[0] + '" aria-checked="' + (o[0] === atual) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function escolherFoto(id, titulo, sub) {
    return '<label class="escolher" id="' + id + '"><input type="file" accept="image/*" hidden>' +
      '<span class="f-vazio">' + ico('imagem') + '<b>' + titulo + '</b><small>' + sub + '</small></span><img class="f-prev" alt="' + titulo + '" hidden></label>';
  }
  function telaFotos() {
    var est = LS.getItem('igs_estilo') || 'realista', modo = LS.getItem('igs_modo_foto') || 'estilo';
    var desc = ''; MODOS.forEach(function (m) { if (m[0] === modo) desc = m[3]; });
    return titulo('Fotos', 'Edite, copie uma pose ou crie uma foto com IA') +
      cartao('', '<div class="modos" role="radiogroup" aria-label="Modo">' + MODOS.map(function (m) {
          return '<button type="button" role="radio" data-modo="' + m[0] + '" aria-checked="' + (m[0] === modo) + '">' + ico(m[2]) + '<span>' + m[1] + '</span></button>';
        }).join('') + '</div><p class="note" id="f-mdesc">' + desc + '.</p>' +
        '<div data-m="estilo referencia ajustar">' + escolherFoto('f-escolher', 'Sua foto', 'da galeria ou da câmera') + '</div>' +
        '<div data-m="ajustar"><h3 class="mini">Outras fotos <small>(opcional, até 10)</small></h3>' +
          '<p class="note sub">Para trazer algo delas para a sua foto. A sua foto é a <b>foto 1</b>; estas viram foto 2, 3… Ex.: "coloca a colcha da foto 2".</p>' +
          '<div class="extras" id="x-lista"></div>' +
          '<label class="botao sec" id="x-escolher"><input type="file" accept="image/*" multiple hidden id="x-in">' + ico('mais') + 'Adicionar fotos</label></div>' +
        '<div data-m="referencia"><h3 class="mini">Referência</h3>' + escolherFoto('f-ref', 'Foto de referência', 'com a pose ou o ângulo que você quer') +
          '<h3 class="mini">Roupa</h3>' + chipsGrupo('roupa', 'Roupa', [['minha', 'A minha'], ['ref', 'Da referência']], LS.getItem('igs_f_roupa') || 'minha') +
          '<h3 class="mini">Fundo</h3>' + chipsGrupo('fundo', 'Fundo', [['meu', 'O meu'], ['ref', 'Da referência']], LS.getItem('igs_f_fundo') || 'meu') +
          '<h3 class="mini">Luz</h3>' + chipsGrupo('luz', 'Luz', [['minha', 'A minha'], ['ref', 'Da referência']], LS.getItem('igs_f_luz') || 'ref') + '</div>' +
        '<div data-m="estilo"><h3 class="mini">Estilo</h3><div class="chips" role="radiogroup" aria-label="Estilo">' + ESTILOS.map(function (e) {
          return '<button type="button" role="radio" data-e="' + e[0] + '" aria-checked="' + (e[0] === est) + '">' + e[1] + '</button>';
        }).join('') + '</div><p class="note" id="f-desc"></p></div>' +
        '<div data-m="imaginar"><h3 class="mini">Descreva a foto</h3><textarea id="f-im" rows="3" maxlength="500" placeholder="Ex.: tomando café numa varanda em Paris, vestido branco, luz da manhã"></textarea>' +
          '<h3 class="mini">Formato</h3>' + chipsGrupo('formato', 'Formato', [['4:5', 'Post 4:5'], ['9:16', 'Story 9:16'], ['1:1', 'Quadrada']], LS.getItem('igs_f_formato') || '4:5') +
          '<p class="note" id="f-sem-rosto" hidden>Para criar com o seu rosto, salve 2 ou 3 fotos suas em <b>Meu rosto</b>, logo abaixo.</p></div>' +
        '<div data-m="estilo referencia ajustar"><h3 class="mini" id="f-extra-t">Pedido extra <small>(opcional)</small></h3>' +
          '<textarea id="f-extra" rows="2" maxlength="300" placeholder="Ex.: tirar o fio do fundo, deixar o céu mais azul"></textarea></div>' +
        '<h3 class="mini">Quantas versões</h3>' + chipsGrupo('n', 'Quantas versões', [['1', '1'], ['2', '2'], ['4', '4']], LS.getItem('igs_f_n') || '1') +
        '<button type="button" class="botao" id="f-ir" disabled>' + ico('varinha') + 'Editar foto</button>', 'fotos-card') +
      '<div id="f-res"></div>' +
      cartao('Meu rosto', '<p class="note sub">2 ou 3 fotos suas, de frente e com boa luz. O Copiar pose, o Ajustar e o Imaginar usam para manter o seu rosto igual.</p>' +
        '<div class="rostos" id="r-lista"></div>' +
        '<label class="botao sec" id="r-escolher"><input type="file" accept="image/*" multiple hidden id="r-in">' + ico('rosto') + 'Escolher fotos</label>' +
        '<p class="note">Ficam guardadas só na nuvem particular do IG Studio, nunca são postadas.</p>', 'fotos-card') +
      cartao('Legenda', '<p class="note sub">Usa a foto escolhida acima (se tiver) e o que você contar.</p>' +
        '<textarea id="l-tema" rows="2" maxlength="400" placeholder="Sobre o que é o post? Ex.: passeio no parque, look do dia"></textarea>' +
        '<button type="button" class="botao" id="l-ir">' + ico('lapis') + 'Sugerir legendas</button><div id="l-res"></div>', 'fotos-card') +
      '<p class="note centro">Seu rosto e seu corpo ficam iguais em todos os modos. Foto feita aqui é com IA: ao postar, ligue o Rótulo de IA. Nada é postado sozinho.</p>';
  }
  // reduz para caber no envio; devolve { d: dataURL, w, h }
  function prepararFoto(arq, lado, limite) {
    lado = lado || 1600; limite = limite || 1800000;
    return new Promise(function (ok, erro) {
      var img = new Image(), url = URL.createObjectURL(arq);
      img.onload = function () {
        var k = Math.min(1, lado / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        var q = 0.9, d = cv.toDataURL('image/jpeg', q);
        while (d.length > limite && q > 0.45) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
        ok({ d: d, w: cv.width, h: cv.height });
      };
      img.onerror = function () { URL.revokeObjectURL(url); erro(); };
      img.src = url;
    });
  }
  function dataURLparaArquivo(d, nome) {
    var p = d.split(','), mime = p[0].match(/:(.*?);/)[1], b = atob(p[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new File([u], nome, { type: mime });
  }
  function ligarLegenda(foto) {
    var ir = raiz.querySelector('#l-ir'), out = raiz.querySelector('#l-res'); if (!ir) return;
    ir.onclick = function () {
      var tema = raiz.querySelector('#l-tema').value.trim(), img = foto();
      if (!tema && !img) { aviso('Conte sobre o que é o post ou escolha uma foto.', 3500); return; }
      ir.disabled = true; ir.classList.add('carregando'); ir.lastChild.textContent = 'Escrevendo…'; toque();
      chamar({ acao: 'legenda', tema: tema, imagem: img || undefined }).then(function (r) {
        if (!r || !r.ok) { out.innerHTML = '<p class="note">' + esc(r && r.erro === 'sem_chave' ? 'A legenda ainda não foi ligada. Avise o Rafael.' : (r && r.msg) || 'Tente de novo daqui a pouco.') + '</p>'; return; }
        out.innerHTML = r.opcoes.map(function (o, i) {
          return '<div class="legenda"><h3 class="mini">' + esc(o.titulo) + '</h3><p>' + esc(o.texto).replace(/\n/g, '<br>') + '</p>' +
            '<button type="button" class="link" data-copiar="' + i + '">Copiar</button></div>';
        }).join('') + (r.alt ? '<div class="legenda"><h3 class="mini">Texto alternativo</h3><p>' + esc(r.alt) + '</p><button type="button" class="link" data-copiar="alt">Copiar</button></div>' : '') +
          '<p class="note">Sugestões: ajuste do seu jeito antes de postar.' + (r.restantes != null ? ' Restam ' + r.restantes + ' hoje.' : '') + '</p>';
        out.querySelectorAll('[data-copiar]').forEach(function (b) {
          b.onclick = function () {
            var k = b.getAttribute('data-copiar'), t = k === 'alt' ? r.alt : r.opcoes[+k].texto;
            (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso('Copiado ✓', 2000); }, function () { aviso('Não deu para copiar.', 2500); });
          };
        });
      }, function () { out.innerHTML = '<p class="note">Sem internet agora.</p>'; })
        .then(function () { ir.disabled = false; ir.classList.remove('carregando'); ir.lastChild.textContent = 'Sugerir legendas'; });
    };
  }
  function ligarFotos() {
    var card = raiz.querySelector('.fotos-card'); if (!card || !raiz.querySelector('#f-ir')) return;
    var ir = raiz.querySelector('#f-ir'), res = raiz.querySelector('#f-res'), desc = raiz.querySelector('#f-desc');
    var modo = LS.getItem('igs_modo_foto') || 'estilo', est = LS.getItem('igs_estilo') || 'realista';
    var escolhida = null, ref = null, rostos = [];
    var opc = { roupa: LS.getItem('igs_f_roupa') || 'minha', fundo: LS.getItem('igs_f_fundo') || 'meu', luz: LS.getItem('igs_f_luz') || 'ref',
      formato: LS.getItem('igs_f_formato') || '4:5', n: LS.getItem('igs_f_n') || '1' };
    ligarLegenda(function () { return escolhida && escolhida.d; });

    function pronto() {
      if (modo === 'imaginar') return raiz.querySelector('#f-im').value.trim().length >= 5;
      if (!escolhida) return false;
      if (modo === 'referencia') return !!ref;
      if (modo === 'ajustar') return raiz.querySelector('#f-extra').value.trim().length >= 3;
      return true;
    }
    function rotuloBotao() {
      var n = +opc.n;
      ir.lastChild.textContent = BOTAO_MODO[modo] + (n > 1 ? ' (' + n + ' versões)' : '');
      ir.disabled = !pronto();
    }
    function mostrarModo() {
      card.querySelectorAll('[data-m]').forEach(function (el) { el.hidden = el.getAttribute('data-m').split(' ').indexOf(modo) < 0; });
      MODOS.forEach(function (m) { if (m[0] === modo) raiz.querySelector('#f-mdesc').textContent = m[3] + '.'; });
      var t = raiz.querySelector('#f-extra-t'), ex = raiz.querySelector('#f-extra');
      if (modo === 'ajustar') { t.innerHTML = 'O que mudar?'; ex.placeholder = 'Ex.: tirar a garrafa da mesa, trocar a colcha pela da foto 2'; }
      else { t.innerHTML = 'Pedido extra <small>(opcional)</small>'; ex.placeholder = 'Ex.: tirar o fio do fundo, deixar o céu mais azul'; }
      raiz.querySelector('#f-sem-rosto').hidden = modo !== 'imaginar' || rostos.length > 0;
      rotuloBotao();
    }
    function descrever() { ESTILOS.forEach(function (e) { if (e[0] === est) desc.textContent = e[2] + '.'; }); }
    descrever();
    card.querySelectorAll('[data-modo]').forEach(function (b) {
      b.onclick = function () {
        modo = b.getAttribute('data-modo'); LS.setItem('igs_modo_foto', modo); toque();
        card.querySelectorAll('[data-modo]').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        mostrarModo();
      };
    });
    card.querySelectorAll('[data-e]').forEach(function (b) {
      b.onclick = function () {
        est = b.getAttribute('data-e'); LS.setItem('igs_estilo', est); toque(); descrever();
        card.querySelectorAll('[data-e]').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      };
    });
    card.querySelectorAll('[data-g]').forEach(function (g) {
      var nome = g.getAttribute('data-g');
      g.querySelectorAll('[data-v]').forEach(function (b) {
        b.onclick = function () {
          opc[nome] = b.getAttribute('data-v'); LS.setItem('igs_f_' + nome, opc[nome]); toque();
          g.querySelectorAll('[data-v]').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
          rotuloBotao();
        };
      });
    });
    raiz.querySelector('#f-extra').oninput = rotuloBotao;
    raiz.querySelector('#f-im').oninput = rotuloBotao;
    function ligarEscolha(id, lado, limite, fim) {
      var lb = raiz.querySelector('#' + id), inp = lb.querySelector('input'), prev = lb.querySelector('.f-prev'), vazio = lb.querySelector('.f-vazio');
      inp.onchange = function () {
        var arq = inp.files && inp.files[0]; if (!arq) return;
        prepararFoto(arq, lado, limite).then(function (f) {
          prev.src = f.d; prev.hidden = false; vazio.hidden = true; fim(f); rotuloBotao();
        }, function () { aviso('Não consegui abrir essa foto.', 4000); });
      };
    }
    // com duas fotos no envio, cada uma vai menor
    ligarEscolha('f-escolher', 1600, 1700000, function (f) { escolhida = f; res.innerHTML = ''; });
    ligarEscolha('f-ref', 1280, 900000, function (f) { ref = f; });

    // ----- outras fotos (Ajustar): foto 2, 3… até 10 -----
    var extras = [], xlista = raiz.querySelector('#x-lista'), xin = raiz.querySelector('#x-in'), xbot = raiz.querySelector('#x-escolher');
    function desenharExtras() {
      xlista.innerHTML = extras.map(function (f, i) {
        return '<figure><img src="' + f + '" alt="Foto ' + (i + 2) + '"><figcaption>Foto ' + (i + 2) + '</figcaption>' +
          '<button type="button" data-x="' + i + '" aria-label="Tirar a foto ' + (i + 2) + '">' + ico('fechar') + '</button></figure>';
      }).join('');
      xlista.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { extras.splice(+b.getAttribute('data-x'), 1); toque(); desenharExtras(); }; });
      xbot.hidden = extras.length >= 10;
    }
    xin.onchange = function () {
      var todos = Array.prototype.slice.call(xin.files || []), arqs = todos.slice(0, 10 - extras.length); xin.value = ''; if (!arqs.length) return;
      Promise.all(arqs.map(function (a) { return prepararFoto(a, 1024, 450000); })).then(function (fs) {
        fs.forEach(function (f) { extras.push(f.d); }); desenharExtras();
        if (todos.length > arqs.length) aviso('Cabem até 10 fotos.', 2500);
      }, function () { aviso('Não consegui abrir essas fotos.', 4000); });
    };
    desenharExtras();

    // ----- Meu rosto -----
    var lista = raiz.querySelector('#r-lista'), rin = raiz.querySelector('#r-in');
    function desenharRostos() {
      lista.innerHTML = rostos.length ? rostos.map(function (f, i) { return '<img src="' + f + '" alt="Foto ' + (i + 1) + ' do seu rosto">'; }).join('') +
        '<button type="button" class="link" id="r-apagar">Apagar</button>' : '<p class="note">Nenhuma foto salva ainda.</p>';
      var ap = lista.querySelector('#r-apagar');
      if (ap) ap.onclick = function () { salvarRostos([]); };
      raiz.querySelector('#f-sem-rosto').hidden = modo !== 'imaginar' || rostos.length > 0;
    }
    function salvarRostos(fs) {
      chamar({ acao: 'rosto_salvar', fotos: fs }).then(function (r) {
        if (r && r.ok) { rostos = fs; desenharRostos(); aviso(fs.length ? 'Rosto salvo ✓' : 'Fotos apagadas', 2500); }
        else aviso((r && r.msg) || 'Não deu para salvar agora.', 3500);
      }, function () { aviso('Sem internet agora.', 3000); });
    }
    rin.onchange = function () {
      var arqs = Array.prototype.slice.call(rin.files || [], 0, 3); if (!arqs.length) return;
      Promise.all(arqs.map(function (a) { return prepararFoto(a, 640, 300000); })).then(function (fs) {
        salvarRostos(fs.map(function (f) { return f.d; }));
      }, function () { aviso('Não consegui abrir essas fotos.', 4000); });
      rin.value = '';
    };
    chamar({ acao: 'rosto_ler' }).then(function (r) { if (r && r.ok) { rostos = r.fotos || []; desenharRostos(); } }, function () { desenharRostos(); });
    desenharRostos();
    mostrarModo();

    // ----- gerar -----
    function resultado(r, base) {
      var imgs = r.imagens || [r.imagem];
      res.innerHTML = imgs.map(function (im, i) {
        return cartao(imgs.length > 1 ? 'Versão ' + (i + 1) : 'Resultado', (base ? '<div class="seg duas" role="tablist"><button type="button" role="tab" data-v="depois" aria-selected="true">Depois</button>' +
          '<button type="button" role="tab" data-v="antes" aria-selected="false">Antes</button></div>' : '') +
          '<img class="f-res" src="' + im + '" alt="Foto gerada ' + (i + 1) + '">' +
          '<div class="f-acoes"><button type="button" class="botao" data-comp>' + ico('enviar') + 'Compartilhar</button>' +
          '<a class="botao sec" data-baixar href="' + im + '" download="ig-studio-' + modo + '-' + Date.now() + '-' + (i + 1) + '.jpg">' + ico('baixar') + 'Salvar</a></div>' +
          '<button type="button" class="link" data-4k>' + ico('mais') + 'Aumentar para 4K</button>', 'f-item');
      }).join('') + cartao('', (r.rotulo_ia ? '<p class="note">Foto feita com IA: ao postar, ligue <b>Rótulo de IA</b> em Configurações avançadas.</p>' : '') +
        (r.aviso ? '<p class="note">' + esc(r.aviso) + '</p>' : '') +
        '<p class="note">' + (r.restantes != null ? 'Restam ' + r.restantes + ' edições hoje. ' : '') + 'Não gostou? Mude as opções e gere de novo.</p>');
      res.querySelectorAll('.f-item').forEach(function (el, i) {
        var img = el.querySelector('.f-res'), atual = imgs[i];
        el.querySelectorAll('[data-v]').forEach(function (b) {
          b.onclick = function () {
            img.src = b.getAttribute('data-v') === 'antes' ? base : atual; toque();
            el.querySelectorAll('[data-v]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
          };
        });
        var comp = el.querySelector('[data-comp]'), baixar = el.querySelector('[data-baixar]');
        function arquivo() { return dataURLparaArquivo(atual, baixar.getAttribute('download')); }
        var pode = false; try { pode = !!(navigator.canShare && navigator.canShare({ files: [arquivo()] })); } catch (e) {}
        if (!pode) comp.remove(); else comp.onclick = function () { navigator.share({ files: [arquivo()] }).catch(function () {}); };
        var b4 = el.querySelector('[data-4k]');
        b4.onclick = function () {
          b4.disabled = true; b4.lastChild.textContent = 'Aumentando… (uns 30 segundos)'; toque();
          chamar({ acao: 'editar_foto', modo: 'ampliar', imagem: atual }).then(function (q) {
            if (!q || !q.ok) { aviso((q && q.msg) || 'Não deu para aumentar agora.', 4000); b4.disabled = false; b4.lastChild.textContent = 'Aumentar para 4K'; return; }
            atual = q.imagem; img.src = atual; baixar.href = atual; baixar.setAttribute('download', baixar.getAttribute('download').replace(/\.jpg$/, '-4k.jpg'));
            b4.outerHTML = '<p class="note">4K pronta.' + (q.restantes != null ? ' Restam ' + q.restantes + ' edições hoje.' : '') + '</p>';
          }, function () { aviso('Sem internet agora.', 3000); b4.disabled = false; b4.lastChild.textContent = 'Aumentar para 4K'; });
        };
      });
      res.scrollIntoView({ behavior: MOVIMENTO ? 'smooth' : 'auto', block: 'start' });
    }
    ir.onclick = function () {
      if (!pronto()) return;
      var corpo = { acao: 'editar_foto', modo: modo, n: +opc.n, extra: raiz.querySelector('#f-extra').value };
      if (modo === 'estilo') corpo.estilo = est;
      if (modo !== 'imaginar') { corpo.imagem = escolhida.d; corpo.formato = proporcao(escolhida.w, escolhida.h); }
      if (modo === 'ajustar' && extras.length) corpo.extras = extras.slice();
      if (modo === 'referencia') { corpo.ref = ref.d; corpo.formato = proporcao(ref.w, ref.h); corpo.roupa = opc.roupa; corpo.fundo = opc.fundo; corpo.luz = opc.luz; }
      if (modo === 'imaginar') { corpo.descricao = raiz.querySelector('#f-im').value; corpo.formato = opc.formato; delete corpo.extra; }
      var base = modo === 'imaginar' ? null : escolhida.d;
      ir.disabled = true; ir.classList.add('carregando'); ir.lastChild.textContent = 'Gerando… (uns ' + (+opc.n > 1 ? 40 : 25) + ' segundos)'; toque();
      chamar(corpo).then(function (r) {
        if (!r || !r.ok) {
          res.innerHTML = cartao('', '<p class="vazio-t">' + (r && r.erro === 'sem_chave' ? 'A edição ainda não foi ligada' : 'Não deu certo') + '</p><p class="note">' +
            esc(r && r.erro === 'sem_chave' ? 'Falta uma configuração na nuvem. Avise o Rafael.' : (r && r.msg) || 'Tente de novo daqui a pouco.') + '</p>');
          return;
        }
        resultado(r, base);
      }, function () {
        res.innerHTML = cartao('', '<p class="note">Sem internet agora. Tente de novo quando conectar.</p>');
      }).then(function () { ir.classList.remove('carregando'); rotuloBotao(); });
    };
  }

  function desenhar(r, doCache) {
    ultimoGerado = r.gerado_em || 'x'; R = r;
    var c = cfg() || {}, o = r.owner || conta() || c.o;
    var status = doCache ? '<span class="buscando">Atualizando…</span>' : r.gerado_em ? 'Atualizado ' + esc(quandoGerado(r)) : 'Atualizado';
    var hist = r.historico_seguidores;

    // ----- Resumo -----
    var t1 = capa(o, status, esc(frase(r))) + paraAnotar(r);
    t1 += cartao('Seguidores', '<div class="total"><b>' + n(r.seguidores) + '</b>' +
      (r.novos_seguidores ? '<span class="pill up">+' + n(r.novos_seguidores.length) + '</span><span class="pill down">−' + n(r.deixaram_de_seguir.length) + '</span>' + (r.periodo_seguidores ? '<small>' + (exportAtrasada(r) ? 'na semana até ' + dataBR(r.export_data) : 'em ' + r.periodo_seguidores.dias + ' dias') + '</small>' : '') : '') + '</div>' +
      (r.export_data ? '<p class="note de-quando">Total de ' + diaMes(r.export_data) + ', ' + haDias(idadeExport(r)) + '.</p>' : '') + avisoExport(r) +
      (hist ? grafico(hist) : (r.export_data ? '' : '<p class="note">Sem exportação ainda.</p>')), 'heroi');
    if (r.leitura && r.leitura.texto) {
      var ls = r.leitura.texto.split('\n').filter(Boolean);
      var par = ls.filter(function (l) { return !/^[•\-]/.test(l.trim()); });
      var dicas = ls.filter(function (l) { return /^[•\-]/.test(l.trim()); });
      t1 += cartao('Leitura da semana', par.map(function (l) { return '<p class="ler">' + esc(l) + '</p>'; }).join('') +
        (dicas.length ? '<ul class="dicas">' + dicas.map(function (l) { return '<li>' + ico('faisca') + '<span>' + esc(l.trim().replace(/^[•\-]\s*/, '')) + '</span></li>'; }).join('') + '</ul>' : '') +
        '<p class="note">Escrito pelo Claude, só com os números do painel.</p>', 'leitura');
    }
    if (!travada()) t1 += cartaoMetas(r);

    // ----- Seguidores -----
    var t2 = titulo('Seguidores', r.export_data ? n(r.seguidores) + ' em ' + diaMes(r.export_data) + ', ' + haDias(idadeExport(r)) : 'Sem exportação ainda') + avisoExport(r);
    if (hist) {
      t2 += cartao('Quem entrou e quem saiu', '<div class="seg" role="tablist" aria-label="Período">' +
        [['1', '1 dia'], ['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['tudo', 'Tudo'], ['datas', 'Datas']].map(function (x) {
          return '<button type="button" role="tab" data-p="' + x[0] + '">' + x[1] + '</button>';
        }).join('') + '<i class="thumb"></i></div>' +
        '<div class="datas" hidden><button type="button" class="campo-data" id="p-de"><small>De</small><b></b>' + ico('calendario') + '</button>' +
        '<button type="button" class="campo-data" id="p-ate"><small>Até</small><b></b>' + ico('calendario') + '</button></div>' +
        '<div id="movimentos"></div>');
    }
    t2 += cartao('Listas',
      (r.deixaram_de_seguir && !hist ? grupo('Deixaram de seguir', r.deixaram_de_seguir, 'down') : '') +
      (r.novos_seguidores && !hist ? grupo('Novos seguidores', r.novos_seguidores, 'up') : '') +
      grupo('Não seguem de volta', r.nao_seguem_de_volta, '', { vazio: 'Todo mundo que você segue segue você de volta.' }) +
      (hist ? grupo('Vão e voltam', IGS_vaiVem(hist), '', { fmt: function (k) { return k + ' mudanças'; }, vazio: 'Ninguém entrou e saiu mais de uma vez até agora.' }) : ''), 'lista-card');

    // ----- Posts -----
    var posts = r.posts.slice(-12);
    var maxc = Math.max.apply(null, posts.map(function (x) { return x.curtidas; }).concat([1]));
    var t3 = travada() ? titulo('Posts', '@' + esc(conta())) + cartaoTrava('As curtidas dos posts') : titulo('Posts', r.n_posts ? r.n_posts + (r.n_posts > 1 ? ' posts anotados' : ' post anotado') + ', média de ' + n(r.media_curtidas) + ' curtidas' : 'Nenhum post anotado ainda') + paraAnotar(r);
    if (!travada()) t3 += cartao('Curtidas por post', posts.length ? '<div class="barras' + (posts.length > 7 ? ' muitas' : '') + (posts.length > 9 ? ' densas' : '') + '">' +
      (posts.length > 1 ? '<i class="media-l" style="--m:' + Math.min(1, r.media_curtidas / maxc).toFixed(3) + '"></i>' : '') + posts.map(function (x, i) {
      return '<button type="button" class="b' + (i === posts.length - 1 ? ' cur' : '') + '" style="--v:' + (x.curtidas / maxc).toFixed(3) + '" ' +
        'data-tip="' + esc(dataBR(x.data)) + ': ' + x.curtidas + ' curtidas, ' + p(x.pct_seguidores) + ' dos seguidores"><em>' + x.curtidas + '</em><i></i><span>' + esc(dataBR(x.data)) + '</span></button>';
    }).join('') + '</div><p class="dica-b note">Em destaque, o post mais recente.' + (posts.length > 1 ? ' A linha tracejada é a sua média.' : '') + ' Toque numa barra para ver os detalhes.</p>'
      : '<p class="note">Quando você anotar o primeiro post, as curtidas aparecem aqui.</p>');
    if (r.posts.length && !travada()) {
      t3 += cartao('Todos os posts', '<div class="lista">' + r.posts.slice().reverse().map(function (x) {
        return '<a class="linha post" href="' + esc(x.url) + '" target="_blank" rel="noopener"><span class="pdata">' + esc(dataBR(x.data)) + '</span>' +
          '<span class="u">' + x.curtidas + ' curtidas<small>' + p(x.pct_seguidores) + ' dos seguidores, ' + x.de_fora + ' de fora</small></span>' + ico('chevron', 'chev') + '</a>';
      }).join('') + '</div>', 'lista-card');
    }
    if (!travada()) t3 += cartaoHorario(r) + cartaoFormatos(r) + cartao('', '<div class="metricas"><div><b>' + p(r.media_pct) + '</b><span>dos seguidores curtem, em média</span></div>' +
      '<div><b>' + n(r.curtem_sem_seguir.length) + '</b><span>curtem sem seguir você</span></div></div>');

    // ----- Pessoas -----
    var t4 = titulo('Pessoas', 'Toque em alguém para ver a ficha') +
      '<label class="busca">' + ico('lupa') + '<input type="search" id="busca" placeholder="Buscar pelo @" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"></label>' +
      '<div id="achados"></div>';
    if (travada()) t4 += cartaoTrava('Curtidas, comentários e stories') + cartao('Listas', grupo('Não seguem de volta', r.nao_seguem_de_volta), 'lista-card');
    else {
    if (r.top_fas && r.top_fas.length) t4 += cartao('Quem mais curte', linhas(r.top_fas, { max: 8, fmt: function (k) { return k + ' de ' + r.n_posts; } }), 'lista-card');
    t4 += cartaoComentarios(r) + cartaoStories(r) + cartaoAmigos(r);
    var sumidos = IGS_fasSumidos(r.n_posts, r.curtiu || {}, 3);
    if (sumidos.length) t4 += cartao('Fãs sumidos', linhas(sumidos, { max: 8, fmt: function (k) { return 'curtiu ' + k; } }) +
      '<p class="note">Curtiam antes e não curtiram nenhum dos seus 3 últimos posts.</p>', 'lista-card');
    t4 += cartao('Listas',
      grupo('Fãs fiéis', r.fieis, '', { vazio: 'Aparece quando alguém curte 3 de cada 4 posts anotados.' }) +
      grupo('Nunca curtiram', r.nunca_curtiram.slice(0, 500), '', { vazio: 'Anote posts para ver quem nunca curtiu.' }) +
      grupo('Curtem mas não seguem', r.curtem_sem_seguir) +
      grupo('Não seguem de volta', r.nao_seguem_de_volta), 'lista-card');
    }
    t4 += '<footer>Conta privada: visualizações, alcance, salvamentos e envios não existem para contas privadas. ' +
      '"Nunca curtiram" considera só os posts anotados. Seguidores vêm da exportação oficial do Instagram. ' +
      'Nada aqui acessa a sua conta.<br>IG Studio ' + VERSAO + '</footer>';

    var telas = { resumo: t1, seguidores: t2, posts: t3, pessoas: t4, fotos: telaFotos() };
    var velhaFotos = raiz.querySelector('.tela[data-aba="fotos"]'); // não perde a foto em edição quando o painel atualiza
    raiz.innerHTML = ABAS.map(function (a) { return '<div class="tela" data-aba="' + a[0] + '"' + (a[0] === aba ? '' : ' hidden') + '>' + telas[a[0]] + '</div>'; }).join('');
    if (velhaFotos) { var nova = raiz.querySelector('.tela[data-aba="fotos"]'); velhaFotos.hidden = nova.hidden; nova.parentNode.replaceChild(velhaFotos, nova); }
    desenharAbas(r);
    if (hist) ligarPeriodo(r);
    ligarGrafico(); ligarBarras(); ligarMais(); ligarPessoas(); ligarFoto(o); ligarBusca(r); ligarMetas(r); ligarTrocar(); if (!velhaFotos) ligarFotos();
  }

  // ---------------- abas (embaixo, como nos apps do celular) ----------------
  function desenharAbas(r) {
    var nav = document.getElementById('abas');
    nav.innerHTML = ABAS.map(function (a) {
      var ponto = a[0] === 'posts' && !travada() && r.para_anotar && r.para_anotar.length ? '<i class="ponto-aba" aria-label="posts para anotar"></i>' : '';
      return '<button type="button" data-aba="' + a[0] + '"' + (a[0] === aba ? ' aria-current="page"' : '') + '>' + ico(a[2]) + ponto + '<span>' + a[1] + '</span></button>';
    }).join('');
    nav.hidden = false;
    nav.querySelectorAll('button').forEach(function (b) { b.onclick = function () { irPara(b.getAttribute('data-aba')); }; });
  }
  function irPara(nova) {
    if (nova === aba) { window.scrollTo({ top: 0, behavior: MOVIMENTO ? 'smooth' : 'auto' }); return; }
    aba = nova; LS.setItem('igs_aba', aba); toque();
    raiz.querySelectorAll('.tela').forEach(function (t) {
      var ativa = t.getAttribute('data-aba') === aba;
      t.hidden = !ativa;
      if (ativa && MOVIMENTO) { t.classList.remove('troca'); void t.offsetWidth; t.classList.add('troca'); }
    });
    document.querySelectorAll('#abas button').forEach(function (b) {
      if (b.getAttribute('data-aba') === aba) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0); barraTopo();
    var seg = raiz.querySelector('.tela:not([hidden]) .seg'); if (seg && seg._mover) seg._mover();
  }

  // ---------------- busca de pessoa ----------------
  function ligarBusca(r) {
    var inp = raiz.querySelector('#busca'), out = raiz.querySelector('#achados');
    if (!inp) return;
    var todos = {};
    [Object.keys(r.curtiu || {}), r.nunca_curtiram, r.nao_seguem_de_volta, r.curtem_sem_seguir].forEach(function (l) { l.forEach(function (u) { todos[u] = 1; }); });
    (r.historico_seguidores || []).forEach(function (h) { h.entrou.concat(h.saiu).forEach(function (u) { todos[u] = 1; }); });
    var lista = Object.keys(todos).sort(), t;
    inp.oninput = function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var q = inp.value.trim().toLowerCase().replace(/^@/, '');
        if (!q) { out.innerHTML = ''; return; }
        var achou = lista.filter(function (u) { return u.indexOf(q) >= 0; })
          .sort(function (a, b) { return (b.indexOf(q) === 0) - (a.indexOf(q) === 0) || a.length - b.length; });
        out.innerHTML = '<div class="card lista-card achados">' + (achou.length ? linhas(achou, { max: 20 })
          : '<p class="note sem">Ninguém com "' + esc(q) + '" nas suas listas.</p>') + '</div>';
        ligarPessoas(); ligarMais();
      }, 120);
    };
  }

  // ---------------- calendário (folha de baixo, no visual do app) ----------------
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function dataLonga(d) { var p = d.split('-'); return +p[2] + ' ' + MESES[+p[1] - 1].slice(0, 3) + ' ' + p[0]; }
  function iso(a, m, d) { return a + '-' + (m < 9 ? '0' : '') + (m + 1) + '-' + (d < 10 ? '0' : '') + d; }
  function calendario(titulo, atual, min, max, marcas, escolher) {
    var dlg = document.getElementById('cal');
    var p = atual.split('-'), ano = +p[0], mes = +p[1] - 1;
    function desenhar() {
      var primeiroDia = new Date(Date.UTC(ano, mes, 1)).getUTCDay(), dias = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
      var antes = iso(ano, mes, 1) <= min, depois = iso(ano, mes, dias) >= max;
      var h = '<h2 class="cal-t">' + titulo + '</h2><div class="cal-mes"><b>' + MESES[mes].charAt(0).toUpperCase() + MESES[mes].slice(1) + ' de ' + ano + '</b>' +
        '<button type="button" data-mv="-1" aria-label="Mês anterior"' + (antes ? ' disabled' : '') + '>' + ico('chevron', 'esq') + '</button>' +
        '<button type="button" data-mv="1" aria-label="Próximo mês"' + (depois ? ' disabled' : '') + '>' + ico('chevron') + '</button></div>' +
        '<div class="cal-grade" role="grid">' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (x) { return '<span class="cal-sem">' + x + '</span>'; }).join('');
      for (var i = 0; i < primeiroDia; i++) h += '<span></span>';
      for (var d = 1; d <= dias; d++) {
        var v = iso(ano, mes, d), fora = v < min || v > max;
        h += '<button type="button" class="cal-dia' + (v === atual ? ' sel' : '') + (marcas[v] ? ' tem' : '') + '" data-d="' + v + '"' +
          (fora ? ' disabled' : '') + ' aria-label="' + d + ' de ' + MESES[mes] + '">' + d + '</button>';
      }
      h += '</div><p class="note cal-nota"><i class="cal-ponto"></i>dia com exportação</p>' +
        '<button type="button" class="botao sec" data-fechar>Cancelar</button>';
      dlg.innerHTML = h;
      dlg.querySelectorAll('[data-mv]').forEach(function (b) {
        b.onclick = function () { mes += +b.getAttribute('data-mv'); if (mes < 0) { mes = 11; ano--; } if (mes > 11) { mes = 0; ano++; } toque(); desenhar(); };
      });
      dlg.querySelectorAll('.cal-dia:not([disabled])').forEach(function (b) {
        b.onclick = function () { toque(); escolher(b.getAttribute('data-d')); fechar(dlg); };
      });
      dlg.querySelector('[data-fechar]').onclick = function () { fechar(dlg); };
    }
    desenhar();
    dlg.onclick = function (e) { if (e.target === dlg) fechar(dlg); };
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function fechar(dlg) {
    if (!MOVIMENTO) { dlg.close(); return; }
    dlg.classList.add('saindo');
    setTimeout(function () { dlg.classList.remove('saindo'); if (dlg.open) dlg.close(); }, 180);
  }

  // ---------------- ficha da pessoa ----------------
  function ultimaMudanca(u) {
    var h = (R.historico_seguidores || []), entrou = null, saiu = null;
    h.forEach(function (x) { if (x.entrou && x.entrou.indexOf(u) >= 0) entrou = x.data; if (x.saiu && x.saiu.indexOf(u) >= 0) saiu = x.data; });
    return { entrou: entrou, saiu: saiu };
  }
  function abrirFicha(u) {
    var r = R, dlg = document.getElementById('ficha');
    var curtiu = (r.curtiu && r.curtiu[u]) || [];
    var naoSegue = r.nao_seguem_de_volta.indexOf(u) >= 0;
    var segue = naoSegue || r.curtem_sem_seguir.indexOf(u) >= 0 ? false
      : (r.nunca_curtiram.indexOf(u) >= 0 || curtiu.length ? true : null);
    var mud = ultimaMudanca(u);
    if (segue === null && mud.saiu && (!mud.entrou || mud.saiu >= mud.entrou)) segue = false;
    if (segue === null && mud.entrou && (!mud.saiu || mud.entrou > mud.saiu)) segue = true;
    var fatos = [];
    if (segue !== null) fatos.push(['Segue você', segue ? 'Sim' : 'Não']);
    if (naoSegue) fatos.push(['Você segue', 'Sim, mas não segue de volta']);
    if (mud.entrou && (!mud.saiu || mud.entrou > mud.saiu)) fatos.push(['Começou a seguir', 'em ' + dataBR(mud.entrou)]);
    if (mud.saiu && (!mud.entrou || mud.saiu >= mud.entrou)) fatos.push(['Deixou de seguir', 'em ' + dataBR(mud.saiu)]);
    if (r.n_posts) fatos.push(['Curtidas', curtiu.length + ' de ' + r.n_posts + ' posts anotados']);
    if (r.n_posts_comentarios) fatos.push(['Comentou', (r.comentou && r.comentou[u] || 0) + ' de ' + r.n_posts_comentarios + ' posts']);
    if (r.stories && r.stories.length) fatos.push(['Stories', 'viu ' + ((r.viu && r.viu[u] || []).length) + ' de ' + r.stories.length]);
    if (IGS_fasSumidos(r.n_posts, (function () { var o = {}; o[u] = curtiu; return o; })(), 3).length) fatos.push(['Fã sumido', 'Parou de curtir os 3 últimos posts']);
    var bolinhas = r.n_posts ? '<div class="pontos" role="img" aria-label="Curtiu ' + curtiu.length + ' de ' + r.n_posts + ' posts">' + r.posts.map(function (x, i) {
      return '<i class="' + (curtiu.indexOf(i) >= 0 ? 'sim' : '') + '" title="' + esc(dataBR(x.data)) + '"></i>';
    }).join('') + '</div><div class="eixo"><span>' + esc(dataBR(r.posts[0].data)) + '</span><span>' + esc(dataBR(r.posts[r.posts.length - 1].data)) + '</span></div>' : '';
    dlg.innerHTML = '<div class="f-topo">' + avatarMini(u, 'grande') + '<h2>@' + esc(u) + '</h2></div>' +
      '<dl class="fatos">' + fatos.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' + bolinhas +
      '<a class="botao" href="' + ig(u) + '" target="_blank" rel="noopener">Abrir perfil no Instagram</a>' +
      '<button type="button" class="botao sec" data-fechar>Fechar</button>';
    dlg.querySelector('[data-fechar]').onclick = function () { fecharFicha(); };
    dlg.onclick = function (e) { if (e.target === dlg) fecharFicha(); };
    toque();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function fecharFicha() {
    var dlg = document.getElementById('ficha');
    if (!MOVIMENTO) { dlg.close(); return; }
    dlg.classList.add('saindo');
    setTimeout(function () { dlg.classList.remove('saindo'); if (dlg.open) dlg.close(); }, 180);
  }
  function ligarPessoas() {
    raiz.querySelectorAll('button.linha[data-u]').forEach(function (b) { b.onclick = function () { abrirFicha(b.getAttribute('data-u')); }; });
  }

  // ---------------- interações ----------------
  function ligarMais() {
    raiz.querySelectorAll('[data-mais]').forEach(function (b) {
      b.onclick = function () { b.previousElementSibling.classList.add('todos'); b.remove(); };
    });
  }
  function ligarBarras() {
    var dica = raiz.querySelector('.dica-b');
    raiz.querySelectorAll('.barras .b').forEach(function (b) {
      b.onclick = function () {
        raiz.querySelectorAll('.barras .b.sel').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel'); b.parentNode.classList.add('tocou'); toque(); if (dica) dica.textContent = b.getAttribute('data-tip');
      };
    });
  }
  function ligarGrafico() {
    var box = raiz.querySelector('.spark');
    if (!box) return;
    var pts = JSON.parse(box.getAttribute('data-pts')), dica = box.querySelector('.dica'), ponto = box.querySelector('.ponto');
    function mostrar(ev) {
      var r = box.getBoundingClientRect(), x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width * 320;
      var best = pts[0];
      pts.forEach(function (q) { if (Math.abs(q[2] - x) < Math.abs(best[2] - x)) best = q; });
      ponto.style.left = (100 * best[2] / 320) + '%'; ponto.style.top = best[3] + 'px';
      dica.hidden = false; dica.textContent = dataBR(best[0]) + ': ' + n(best[1]) + ' seguidores';
      dica.style.top = Math.max(-18, best[3] - 42) + 'px'; // logo acima do ponto, sem cobrir o total
      dica.style.left = Math.min(Math.max(100 * best[2] / 320, 18), 82) + '%';
    }
    box.addEventListener('pointerleave', function (e) { // mouse saiu: volta para o valor atual
      if (e.pointerType !== 'mouse') return;
      var u = pts[pts.length - 1]; dica.hidden = true; ponto.style.left = (100 * u[2] / 320) + '%'; ponto.style.top = u[3] + 'px';
    });
    box.addEventListener('pointerdown', mostrar); box.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'mouse') mostrar(e); });
  }

  // Período de "quem entrou e quem saiu": vale para exportação diária, semanal ou mensal.
  function ligarPeriodo(r) {
    var hist = r.historico_seguidores, ultima = r.export_data;
    var primeira = hist.length ? hist[0].data : ultima;
    var sel = LS.getItem('igs_periodo') || '7';
    var bDe = raiz.querySelector('#p-de'), bAte = raiz.querySelector('#p-ate'), box = raiz.querySelector('.datas');
    var seg = raiz.querySelector('.seg'), thumb = seg.querySelector('.thumb');
    var de = { value: IGS_diasAntes(ultima, 30) < primeira ? primeira : IGS_diasAntes(ultima, 30) }, ate = { value: ultima };
    var comExport = {}; hist.forEach(function (h) { comExport[h.data] = 1; });
    function escreverDatas() { bDe.querySelector('b').textContent = dataLonga(de.value); bAte.querySelector('b').textContent = dataLonga(ate.value); }
    bDe.onclick = function () {
      calendario('Começo do período', de.value, primeira, ate.value, comExport, function (d) { de.value = d; escreverDatas(); mostrar(); });
    };
    bAte.onclick = function () {
      calendario('Fim do período', ate.value, de.value, ultima, comExport, function (d) { ate.value = d; escreverDatas(); mostrar(); });
    };
    escreverDatas();
    function mover() {
      var b = seg.querySelector('[data-p="' + sel + '"]');
      seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      if (!b.offsetWidth) return; // aba escondida: mede quando ela aparecer
      thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)';
      requestAnimationFrame(function () { seg.classList.add('pronto'); });
    }
    seg._mover = mover;
    function mostrar() {
      mover();
      box.hidden = sel !== 'datas';
      var m = sel === 'tudo' ? IGS_movimentos(hist, null, ultima)
        : sel === 'datas' ? IGS_movimentos(hist, de.value ? IGS_diasAntes(de.value, 1) : null, ate.value || ultima)
        : IGS_movimentos(hist, IGS_diasAntes(ultima, +sel), ultima);
      raiz.querySelector('#movimentos').innerHTML = !m.exportacoes
        ? '<p class="note">Nenhuma exportação nova nesse período.</p>'
        : '<div class="resumo"><div><b class="up">+' + n(m.entrou.length) + '</b><span>começaram a seguir</span></div>' +
          '<div><b class="down">−' + n(m.saiu.length) + '</b><span>deixaram de seguir</span></div></div>' +
          grupo('Deixaram de seguir', m.saiu, 'down') + grupo('Começaram a seguir', m.entrou, 'up') +
          (r.n_posts && !travada() ? grupo('Novos que já curtiram', m.entrou.filter(function (u) { return r.curtiu && r.curtiu[u]; }), 'up', { vazio: 'Ninguém novo curtiu ainda.' }) : '') +
          '<p class="note">' + (sel === 'datas' && de.value === ate.value ? 'Só o dia ' + dataBR(ate.value) : 'De ' + dataBR(sel === 'datas' && de.value ? de.value : m.de) + ' a ' + dataBR(m.ate)) +
          ', ' + m.exportacoes + ' exportaç' + (m.exportacoes > 1 ? 'ões' : 'ão') + '.</p>';
      ligarMais(); ligarPessoas();
    }
    seg.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () { sel = b.getAttribute('data-p'); LS.setItem('igs_periodo', sel); toque(); mostrar(); };
    });
    window.addEventListener('resize', mover);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mover); // a largura muda quando a fonte chega
    mostrar();
  }

  // Barra de cima aparece ao rolar, com o nome da aba.
  function barraTopo() {
    var b = document.getElementById('barra');
    var nomes = { resumo: R && R.owner ? '@' + R.owner : 'Resumo', seguidores: 'Seguidores', posts: 'Posts', pessoas: 'Pessoas', fotos: 'Fotos' };
    if (b) b.textContent = nomes[aba] || '';
    document.body.classList.toggle('rolou', window.scrollY > 72);
  }
  window.addEventListener('scroll', barraTopo, { passive: true });
  setTimeout(barraTopo, 0);

  // ---------------- atualização com 1 toque ----------------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function oferecer(w) {
        var a = aviso('Nova versão do IG Studio disponível.');
        a.insertAdjacentHTML('beforeend', '<button type="button" id="atualizar">Atualizar</button>');
        a.querySelector('#atualizar').onclick = function () { w.postMessage('atualizar'); };
      }
      if (reg.waiting && navigator.serviceWorker.controller) oferecer(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) oferecer(w); });
      });
      setInterval(function () { reg.update(); }, 30 * 60e3);
    });
    var recarregou = false, tinhaControle = !!navigator.serviceWorker.controller; // 1a visita: não recarrega (não perde o aviso)
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (tinhaControle && !recarregou) { recarregou = true; sessionStorage.setItem('igs_atualizou', '1'); location.reload(); } });
  }

  // abertura: some depois da animação (e logo, se o app foi recarregado por uma atualização)
  (function () {
    var intro = document.getElementById('intro');
    if (!intro) return;
    var rapido = sessionStorage.getItem('igs_atualizou') || !MOVIMENTO;
    sessionStorage.removeItem('igs_atualizou');
    setTimeout(function () { intro.classList.add('sai'); setTimeout(function () { intro.remove(); }, 600); }, rapido ? 0 : 1500);
  })();

  lerPareamento();
  carregarFotosSalvas().then(carregar);
  // Painel "ao vivo": busca de novo a cada 5 min com o app aberto, e sempre que ela volta para o app.
  setInterval(function () { if (!document.hidden && cfg()) carregar(); }, 5 * 60e3);
  window.addEventListener('hashchange', function () { if (/parear=/.test(location.hash)) { lerPareamento(); ultimoGerado = null; carregar(); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cfg()) carregar(); });
})();
