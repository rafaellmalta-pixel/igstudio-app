/* IG Studio (app): mostra o painel. Os dados moram no Drive (texto); aqui fica só uma cópia para abrir rápido e sem internet. */
(function () {
  var VERSAO = '0.2.1';
  var raiz = document.getElementById('raiz');
  var LS = window.localStorage;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(v) { return v == null ? '—' : Number(v).toLocaleString('pt-BR'); }
  function p(v) { return v == null ? '—' : String(v).replace('.', ',') + '%'; }
  function ig(u) { return 'https://www.instagram.com/' + encodeURIComponent(u) + '/'; }
  function chips(lista, link) {
    return lista.map(function (x) {
      var u = Array.isArray(x) ? x[0] : x, k = Array.isArray(x) ? ' <b>' + esc(x[1]) + '</b>' : '';
      return link ? '<a class="chip" href="' + ig(u) + '" target="_blank" rel="noopener">@' + esc(u) + k + '</a>' : '<span class="chip">@' + esc(u) + k + '</span>';
    }).join('');
  }

  function aviso(html, ms) {
    var a = document.getElementById('aviso');
    a.innerHTML = html; a.hidden = false;
    if (ms) setTimeout(function () { a.hidden = true; }, ms);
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
        aviso('Pareado ✓ Agora é só instalar o app (menu ⋮ → Instalar).', 6000);
      } else { aviso('Esse link de pareamento não é válido. Peça um link novo.', 8000); }
    } catch (e) { aviso('Esse link de pareamento está incompleto. Copie o link inteiro de novo.', 8000); }
    history.replaceState(null, '', location.pathname + location.search);
  }
  function cfg() { try { return JSON.parse(LS.getItem('igs_cfg') || 'null'); } catch (e) { return null; } }

  // ---------------- nuvem ----------------
  function chamar(corpo) {
    var c = cfg();
    if (/^\.\/teste\//.test(c.u)) return fetch(c.u, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (pn) { return { ok: true, painel: pn, msg: 'Recebido ✓ (teste)' }; });
    corpo.token = c.k;
    return fetch(c.u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json(); });
  }

  function carregar() {
    var c = cfg();
    if (!c) { telaInicial(); return; }
    var cache = LS.getItem('igs_painel');
    if (cache) desenhar(JSON.parse(cache), true);
    chamar({ acao: 'painel' }).then(function (r) {
      if (!r.ok) { aviso('Não consegui buscar o painel (' + esc(r.erro) + ').', 5000); return; }
      if (r.painel) { LS.setItem('igs_painel', JSON.stringify(r.painel)); desenhar(r.painel, false); }
      else if (!cache) raiz.innerHTML = cabecalho(c.o, 'aguardando a primeira captura') + '<section class="card"><p>Ainda não há dados. Anote o primeiro post no Instagram (Firefox) e toque em <b>Enviar</b>.</p></section>';
    }, function () { if (cache) aviso('Sem internet: mostrando a última versão salva.', 4000); else raiz.innerHTML = '<p class="note">Sem internet e sem cópia salva ainda.</p>'; });
    receberCompartilhado();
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

  // ---------------- telas ----------------
  function cabecalho(o, sub) {
    return '<header><div class="avatar">' + esc((o || '?')[0].toUpperCase()) + '</div><div><h1>' + (o ? '@' + esc(o) : 'IG Studio') +
      '</h1><div class="sub">' + sub + '</div></div></header>';
  }

  function telaInicial() {
    raiz.innerHTML = cabecalho('', 'seu painel do Instagram') +
      '<section class="card"><h2>Primeiros passos</h2><ol class="passos">' +
      '<li>Abra no <b>Firefox</b> o link de pareamento que você recebeu.</li>' +
      '<li>No Firefox, menu ⋮ → <b>Instalar</b> (ou "Adicionar à tela inicial").</li>' +
      '<li>Pronto: o ícone IG Studio aparece na sua tela inicial.</li></ol></section>';
  }

  function desenhar(r, doCache) {
    var c = cfg() || {};
    var gerado = r.gerado_em ? new Date(r.gerado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    var maxc = Math.max.apply(null, r.posts.map(function (x) { return x.curtidas; }).concat([1]));
    var saldo = r.novos_seguidores ? r.novos_seguidores.length - r.deixaram_de_seguir.length : 0;
    var h = cabecalho(r.owner || c.o, 'Conta privada · atualizado ' + esc(gerado) + (doCache ? ' · <span class="off">cópia salva</span>' : ''));

    if (r.para_anotar && r.para_anotar.length) {
      h += '<section class="card destaque"><h2>Para anotar (' + r.para_anotar.length + ')</h2><div class="anotar">' +
        r.para_anotar.map(function (code) {
          return '<a class="btn" href="https://www.instagram.com/p/' + encodeURIComponent(code) + '/liked_by/" target="_blank" rel="noopener">Post ' + esc(code.slice(0, 6)) + ' →</a>';
        }).join('') + '</div><p class="note">Toque, role a lista até o fim e toque em <b>Enviar</b>. Abra no Firefox.</p></section>';
    }
    if (r.leitura && r.leitura.texto) {
      var linhas = r.leitura.texto.split('\n').filter(Boolean);
      var par = linhas.filter(function (l) { return !/^[•\-]/.test(l.trim()); });
      var dicas = linhas.filter(function (l) { return /^[•\-]/.test(l.trim()); });
      h += '<section class="card"><h2>Leitura da semana</h2>' + par.map(function (l) { return '<p class="leitura">' + esc(l) + '</p>'; }).join('') +
        (dicas.length ? '<ul class="tips">' + dicas.map(function (l) { return '<li>' + esc(l.replace(/^[•\-]\s*/, '')) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="note">Escrito pelo Claude com base só nos números abaixo.</p></section>';
    }
    h += '<div class="grid kpis">' +
      kpi('Seguidores', n(r.seguidores), r.novos_seguidores ? '+' + r.novos_seguidores.length + ' / −' + r.deixaram_de_seguir.length + (r.periodo_seguidores ? ' em 7 dias' : ' desde a exportação anterior') : (r.export_data ? 'exportação de ' + esc(r.export_data) : 'sem exportação ainda'), saldo > 0 ? 'up' : saldo < 0 ? 'down' : 'flat') +
      kpi('Curtidas por post', n(r.media_curtidas), 'média dos últimos ' + r.n_posts + ' posts', 'flat') +
      kpi('Seguidores que curtem', p(r.media_pct), 'média por post', 'flat') +
      kpi('Fãs fiéis', n(r.fieis.length), 'curtiram ≥ 75% dos posts', 'flat') +
      kpi('Nunca curtiram', n(r.nunca_curtiram.length), 'nos posts anotados', 'flat') +
      kpi('Não seguem de volta', n(r.nao_seguem_de_volta.length), 'você segue, eles não', 'flat') + '</div>';

    h += '<div class="grid two"><section class="card"><h2>Curtidas por post</h2>' +
      (r.posts.length ? '<div class="cols">' + r.posts.slice(-12).map(function (x, i, a) {
        return '<div class="col' + (i === a.length - 1 ? ' cur' : '') + '" data-tip="' + esc(x.data) + ': ' + x.curtidas + ' curtidas · ' + p(x.pct_seguidores) + ' dos seguidores">' +
          '<i style="height:' + Math.round(100 * x.curtidas / maxc) + '%"></i><span>' + esc(x.data) + '</span></div>';
      }).join('') + '</div><div class="note">Laranja = post mais recente. Toque nas barras para ver o número.</div>' : '<p class="note">Nenhum post anotado ainda.</p>') +
      '</section><section class="card"><h2>Quem mais curte</h2><div class="people">' + (chips(r.top_fas) || '<span class="note">Sem dados ainda.</span>') +
      '</div><p class="note">Número = em quantos dos ' + r.n_posts + ' posts anotados a pessoa curtiu.</p></section></div>';

    if (r.historico_seguidores) h += '<section class="card"><h2>Quem entrou e quem saiu</h2><div class="periodo">' +
      [['7', '7 dias'], ['30', '30 dias'], ['90', '3 meses'], ['tudo', 'Tudo'], ['datas', 'Escolher datas']].map(function (o) {
        return '<button type="button" data-p="' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div><div class="datas" hidden><label>de <input type="date" id="p-de"></label> <label>até <input type="date" id="p-ate"></label></div>' +
      '<div id="movimentos"></div></section>';

    h += '<section class="card"><h2>Posts anotados</h2><table><tr><th>Post</th><th>Data</th><th>Curtidas</th><th>% seguidores</th><th>De fora</th></tr>' +
      r.posts.slice().reverse().map(function (x) {
        return '<tr><td><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.post.slice(0, 8)) + '</a></td><td>' + esc(x.data) + '</td><td>' + x.curtidas + '</td><td>' + p(x.pct_seguidores) + '</td><td>' + x.de_fora + '</td></tr>';
      }).join('') + '</table><div class="note">"De fora" = curtidas de quem não segue você.</div></section>';

    h += '<section class="card"><h2>Listas</h2>' +
      det('Nunca curtiram', r.nunca_curtiram.slice(0, 500), false) +
      det('Não seguem de volta', r.nao_seguem_de_volta, true) +
      (r.deixaram_de_seguir && !r.historico_seguidores ? det('Deixaram de seguir', r.deixaram_de_seguir, true) : '') +
      (r.novos_seguidores && !r.historico_seguidores ? det('Novos seguidores', r.novos_seguidores, true) : '') +
      det('Curtem mas não seguem', r.curtem_sem_seguir, true) +
      det('Fãs fiéis', r.fieis, false) + '</section>';

    h += '<footer>Conta privada: visualizações, alcance, salvamentos e envios não existem para contas privadas. ' +
      '"Nunca curtiram" considera só os posts anotados. Seguidores vêm da exportação oficial do Instagram. ' +
      'Nada aqui acessa a sua conta. · v' + VERSAO + '</footer>';
    raiz.innerHTML = h;
    if (r.historico_seguidores) ligarPeriodo(r);
  }

  // Período de "quem entrou e quem saiu": vale para exportação diária, semanal ou mensal.
  function ligarPeriodo(r) {
    var hist = r.historico_seguidores, ultima = r.export_data;
    var primeira = hist.length ? hist[0].data : ultima;
    var sel = LS.getItem('igs_periodo') || '7';
    var de = raiz.querySelector('#p-de'), ate = raiz.querySelector('#p-ate'), box = raiz.querySelector('.datas');
    de.min = ate.min = primeira; de.max = ate.max = ultima;
    de.value = de.value || IGS_diasAntes(ultima, 30); ate.value = ate.value || ultima;
    function mostrar() {
      raiz.querySelectorAll('.periodo button').forEach(function (b) { b.className = b.getAttribute('data-p') === sel ? 'on' : ''; });
      box.hidden = sel !== 'datas';
      var m = sel === 'tudo' ? IGS_movimentos(hist, null, ultima)
        : sel === 'datas' ? IGS_movimentos(hist, de.value || null, ate.value || ultima)
        : IGS_movimentos(hist, IGS_diasAntes(ultima, +sel), ultima);
      var fmt = function (d) { return d ? d.split('-').reverse().join('/') : ''; };
      raiz.querySelector('#movimentos').innerHTML = !m.exportacoes
        ? '<p class="note">Nenhuma exportação nova nesse período.</p>'
        : '<p class="note">Comparando a exportação de ' + fmt(m.de) + ' com a de ' + fmt(m.ate) + ' (' + m.exportacoes + ' exportaç' + (m.exportacoes > 1 ? 'ões' : 'ão') + ').</p>' +
          det('Deixaram de seguir', m.saiu, true) + det('Começaram a seguir', m.entrou, true);
    }
    raiz.querySelectorAll('.periodo button').forEach(function (b) {
      b.onclick = function () { sel = b.getAttribute('data-p'); LS.setItem('igs_periodo', sel); mostrar(); };
    });
    de.onchange = ate.onchange = mostrar;
    mostrar();
  }
  function kpi(l, v, d, cls) { return '<div class="card kpi"><div class="lbl">' + l + '</div><div class="val">' + v + '</div><div class="d ' + cls + '">' + d + '</div></div>'; }
  function det(t, lista, link) { return '<details><summary>' + t + ' (' + lista.length + ')</summary><div class="people">' + (chips(lista, link) || '<span class="note">ninguém</span>') + '</div></details>'; }

  // ---------------- atualização com 1 toque ----------------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function oferecer(w) {
        var a = aviso('Nova versão do IG Studio disponível. <button id="atualizar">Atualizar</button>');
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
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (tinhaControle && !recarregou) { recarregou = true; location.reload(); } });
  }

  lerPareamento();
  carregar();
  window.addEventListener('hashchange', function () { if (/parear=/.test(location.hash)) { lerPareamento(); carregar(); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cfg()) carregar(); });
})();
