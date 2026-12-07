/* IG Studio (app): mostra o painel. Os dados moram no Drive (texto); aqui fica só uma cópia para abrir rápido e sem internet. */
(function () {
  var VERSAO = '0.3.1';
  var raiz = document.getElementById('raiz');
  var LS = window.localStorage;
  var MOVIMENTO = !window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var jaAnimou = false, ultimoGerado = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(v) { return v == null ? '—' : Number(v).toLocaleString('pt-BR'); }
  function p(v) { return v == null ? '—' : String(v).replace('.', ',') + '%'; }
  function ig(u) { return 'https://www.instagram.com/' + encodeURIComponent(u) + '/'; }
  function dataBR(d) { return d ? d.split('-').reverse().slice(0, 2).join('/') : ''; }
  function matiz(u) { var h = 2166136261; for (var i = 0; i < u.length; i++) { h ^= u.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h % 360; }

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
    camera: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".6" fill="currentColor"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    mais: '<path d="M12 5v14M5 12h14"/>'
  };
  function ico(nome, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ICON[nome] + '</svg>'; }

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
        LS.removeItem('igs_painel');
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
    if (cache && !ultimoGerado) desenhar(JSON.parse(cache), true);
    else if (!cache && !ultimoGerado) esperando(c.o, true);
    chamar({ acao: 'painel' }).then(function (r) {
      if (!r.ok) { aviso('Não consegui buscar o painel (' + esc(r.erro) + ').', 5000); return; }
      if (r.painel) {
        var novo = r.painel.gerado_em !== ultimoGerado;
        var tinha = !!ultimoGerado;
        LS.setItem('igs_painel', JSON.stringify(r.painel));
        if (novo || document.querySelector('.offline')) desenhar(r.painel, false);
        if (novo && tinha) aviso('Painel atualizado ✓', 3000);
      } else if (!cache) esperando(c.o, false);
    }, function () {
      if (cache) aviso('Sem internet: mostrando a última versão salva.', 4000);
      else raiz.innerHTML = '<div class="vazio"><p class="note">Sem internet e sem cópia salva ainda.</p></div>';
    });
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

  // ---------------- peças ----------------
  // Capa viva: degradê em movimento, foto dela (fica só no celular) e os números principais num vidro.
  function fotoSalva() { var f = LS.getItem('igs_foto'); return f && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(f) ? f : null; }
  function avatarGrande(o) {
    var f = fotoSalva();
    return f ? '<img class="avatar" src="' + f + '" alt="Sua foto">'
      : '<div class="avatar">' + esc((o || 'I')[0].toUpperCase()) + '<span class="cam">' + ico('mais') + '</span></div>';
  }
  function cabecalho(o, sub, vivo, stats) {
    var nome = o ? '@' + esc(o) : 'IG Studio';
    return '<div class="barra"><span>' + nome + '</span></div>' +
      '<header class="capa"><div class="mesh" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<label class="anel" aria-label="Trocar sua foto"><input type="file" accept="image/*" id="foto-in" hidden>' + avatarGrande(o) + '</label>' +
      '<h1>' + nome + '</h1><div class="sub">' + (vivo ? '<i class="vivo"></i>' : '') + sub + '</div>' +
      (stats ? '<div class="vidro">' + stats.map(function (x) {
        return '<div><b' + (x[2] > 0 ? ' data-conta="' + x[2] + '"' : '') + '>' + x[0] + '</b><span>' + x[1] + '</span></div>';
      }).join('') + '</div>' : '') + '</header>';
  }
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
        try { LS.setItem('igs_foto', cv.toDataURL('image/jpeg', 0.86)); } catch (e) { aviso('Não deu para salvar essa foto.', 4000); return; }
        var a = raiz.querySelector('.anel .avatar'); if (a) a.outerHTML = avatarGrande(o);
        aviso('Foto salva ✓ Ela fica só neste celular.', 3500);
      };
      img.src = url;
    };
  }
  function cartao(titulo, corpo, extra, acao) {
    var card = '<div class="card ' + (extra || '') + '">' + corpo + '</div>';
    return titulo ? '<section class="bloco"><h3><span>' + titulo + '</span>' + (acao ? '<small>' + acao + '</small>' : '') + '</h3>' + card + '</section>' : card;
  }
  function avatarMini(u) {
    return '<span class="av" style="--h:' + matiz(u) + '">' + esc(u.replace(/[^a-z0-9]/gi, '').charAt(0).toUpperCase() || '·') + '</span>';
  }
  function linhas(lista, opts) {
    opts = opts || {};
    if (!lista.length) return '<p class="note">' + (opts.vazio || 'Ninguém por aqui.') + '</p>';
    var max = opts.max || 40;
    function linha(x, i) {
      var u = Array.isArray(x) ? x[0] : x, k = Array.isArray(x) ? x[1] : null;
      var dentro = avatarMini(u) + '<span class="u">@' + esc(u) + '</span>' +
        (k != null ? '<span class="badge">' + esc(k) + '</span>' : '') + ico('chevron', 'chev');
      return '<a class="linha' + (i >= max ? ' extra' : '') + '" href="' + ig(u) + '" target="_blank" rel="noopener">' + dentro + '</a>';
    }
    return '<div class="lista">' + lista.map(linha).join('') + '</div>' +
      (lista.length > max ? '<button type="button" class="mais" data-mais>Ver todos (' + n(lista.length) + ')</button>' : '');
  }
  function grupo(titulo, lista, cor, opts) {
    return '<details class="grupo"><summary><span class="g-t">' + titulo + '</span><span class="g-n ' + (cor || '') + '">' + n(lista.length) + '</span>' +
      ico('chevron', 'chev') + '</summary><div class="g-c">' + linhas(lista, opts) + '</div></details>';
  }
  function tile(icone, cor, rotulo, valor, detalhe, alvo) {
    return '<div class="card tile"><span class="ic ' + cor + '">' + ico(icone) + '</span><div class="t-v"' +
      (alvo != null ? ' data-conta="' + alvo + '"' : '') + '>' + valor + '</div><div class="t-l">' + rotulo + '</div>' +
      (detalhe ? '<div class="t-d">' + detalhe + '</div>' : '') + '</div>';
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
    // curva suave (Catmull-Rom → Bézier)
    var d = 'M' + xy[0][0].toFixed(1) + ' ' + xy[0][1].toFixed(1);
    for (var i = 0; i < xy.length - 1; i++) {
      var p0 = xy[i - 1] || xy[i], p1 = xy[i], p2 = xy[i + 1], p3 = xy[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    var last = xy[xy.length - 1];
    return '<div class="spark" data-pts=\'' + esc(JSON.stringify(pts.map(function (h, i) { return [h.data, h.total, xy[i][0], xy[i][1]]; }))) + '\'>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-label="Total de seguidores por exportação">' +
      '<defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a7a" stop-opacity=".32"/>' +
      '<stop offset="1" stop-color="#7b3dff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffa45c"/><stop offset=".5" stop-color="#ff4f6d"/><stop offset="1" stop-color="#8b4dff"/></linearGradient></defs>' +
      '<path class="area" d="' + d + ' L' + last[0].toFixed(1) + ' ' + H + ' L' + pad + ' ' + H + ' Z" fill="url(#gs)"/>' +
      '<path class="linha-g" d="' + d + '" fill="none" stroke="url(#gl)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>' +
      '</svg><i class="ponto" style="left:' + (100 * last[0] / W) + '%;top:' + last[1].toFixed(1) + 'px"></i>' +
      '<div class="dica" hidden></div><div class="eixo"><span>' + dataBR(pts[0].data) + '</span><span>' + dataBR(pts[pts.length - 1].data) + '</span></div></div>';
  }

  // ---------------- telas ----------------
  function telaInicial() {
    raiz.innerHTML = '<div class="boas">' + '<div class="logo">' + ico('camera') + '</div>' +
      '<h1>IG Studio</h1><p class="lead">Seu painel do Instagram, com a conta privada.</p>' +
      cartao('', '<ol class="passos"><li><b>Abra no Firefox</b> o link de pareamento que você recebeu.</li>' +
        '<li>No Firefox, menu ⋮ → <b>Instalar</b> (ou "Adicionar à tela inicial").</li>' +
        '<li>Pronto: o ícone IG Studio aparece na sua tela inicial.</li></ol>') + '</div>';
    animar();
  }

  function esperando(o, carregando) {
    function passo(estado, icone, titulo, texto) {
      return '<div class="passo ' + estado + '"><span class="pi">' + ico(icone) + '</span><div><b>' + titulo + '</b><span>' + texto + '</span></div></div>';
    }
    raiz.innerHTML = cabecalho(o, carregando ? 'buscando seu painel…' : 'quase lá') +
      cartao('Seu painel está a caminho',
        passo('ok', 'check', 'App pareado', 'Tudo certo por aqui.') +
        passo('espera', 'relogio', 'Exportação dos seguidores', 'Quando o Instagram terminar e você compartilhar a pasta, o painel aparece sozinho.') +
        passo('depois', 'peca', 'Extensão de curtidas', 'Chega em breve, pela loja do Firefox.'), 'passos-card') +
      '<p class="note centro">Você pode fechar o app. Ele se atualiza sozinho.</p>';
    ligarFoto(o);
    animar();
  }

  function desenhar(r, doCache) {
    ultimoGerado = r.gerado_em || 'x';
    var c = cfg() || {};
    var gerado = r.gerado_em ? new Date(r.gerado_em) : null;
    var hoje = gerado && gerado.toDateString() === new Date().toDateString();
    var quando = gerado ? (hoje ? 'hoje às ' + gerado.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : gerado.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })) : '';
    var sub = 'Conta privada · atualizado ' + esc(quando) + (doCache ? ' · <span class="offline">cópia salva</span>' : '');
    var h = cabecalho(r.owner || c.o, sub, !doCache, [
      [n(r.seguidores), 'seguidores', r.seguidores], [n(r.media_curtidas), 'curtidas/post', r.media_curtidas], [n(r.fieis.length), 'fãs fiéis', r.fieis.length]]);

    if (r.para_anotar && r.para_anotar.length) {
      h += cartao('Para anotar',  '<div class="anotar">' + r.para_anotar.map(function (code) {
        return '<a class="pilula" href="https://www.instagram.com/p/' + encodeURIComponent(code) + '/liked_by/" target="_blank" rel="noopener">' +
          ico('coracao') + 'Post ' + esc(code.slice(0, 6)) + '</a>';
      }).join('') + '</div><p class="note">Toque, role a lista até o fim e toque em <b>Enviar</b>. Abra no Firefox.</p>', 'destaque', r.para_anotar.length + (r.para_anotar.length > 1 ? ' posts' : ' post'));
    }

    // herói: seguidores
    var entrou = r.novos_seguidores, saiu = r.deixaram_de_seguir;
    var pilulas = entrou ? '<span class="pill up">+' + n(entrou.length) + '</span><span class="pill down">−' + n(saiu.length) + '</span>' +
      '<span class="per">' + (r.periodo_seguidores ? 'nos últimos 7 dias' : 'desde a exportação anterior') + '</span>' : '';
    h += cartao('Seguidores', (pilulas ? '<div class="pills">' + pilulas + '</div>' : (r.export_data ? '' : '<p class="note">Sem exportação ainda.</p>')) +
      (r.historico_seguidores ? grafico(r.historico_seguidores) : ''), 'heroi', r.export_data ? 'exportação de ' + esc(dataBR(r.export_data)) : '');

    if (r.leitura && r.leitura.texto) {
      var ls = r.leitura.texto.split('\n').filter(Boolean);
      var par = ls.filter(function (l) { return !/^[•\-]/.test(l.trim()); });
      var dicas = ls.filter(function (l) { return /^[•\-]/.test(l.trim()); });
      h += cartao(ico('faisca', 'mini') + 'Leitura da semana', '<blockquote>' + par.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</blockquote>' +
        (dicas.length ? '<ol class="dicas">' + dicas.map(function (l) { return '<li>' + esc(l.replace(/^[•\-]\s*/, '')) + '</li>'; }).join('') + '</ol>' : '') +
        '<p class="note">Escrito pelo Claude, só com os números do painel.</p>', 'leitura');
    }

    h += '<div class="tiles">' +
      tile('gente', 'azul', 'Seguidores que curtem', p(r.media_pct), r.n_posts ? 'média de ' + r.n_posts + ' posts' : 'nenhum post anotado') +
      tile('seta', 'roxo', 'Não seguem de volta', n(r.nao_seguem_de_volta.length), 'você segue, eles não', r.nao_seguem_de_volta.length) +
      tile('coracao', 'rosa', 'Nunca curtiram', n(r.nunca_curtiram.length), 'nos posts anotados', r.nunca_curtiram.length) +
      tile('estrela', 'amarelo', 'Curtem sem seguir', n(r.curtem_sem_seguir.length), 'gente de fora', r.curtem_sem_seguir.length) + '</div>';

    if (r.historico_seguidores) {
      h += cartao('Quem entrou e quem saiu', '<div class="seg" role="tablist">' +
        [['1', '1 dia'], ['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['tudo', 'Tudo'], ['datas', 'Datas']].map(function (o) {
          return '<button type="button" role="tab" data-p="' + o[0] + '">' + o[1] + '</button>';
        }).join('') + '<i class="thumb"></i></div>' +
        '<div class="datas" hidden><label>De<input type="date" id="p-de"></label><label>Até<input type="date" id="p-ate"></label></div>' +
        '<div id="movimentos"></div>');
    }

    // curtidas por post
    var posts = r.posts.slice(-12);
    var maxc = Math.max.apply(null, posts.map(function (x) { return x.curtidas; }).concat([1]));
    h += cartao('Curtidas por post', posts.length ? '<div class="barras">' + posts.map(function (x, i) {
      return '<button type="button" class="b' + (i === posts.length - 1 ? ' cur' : '') + '" style="--v:' + (x.curtidas / maxc).toFixed(3) + ';--i:' + i + '" ' +
        'data-tip="' + esc(dataBR(x.data)) + ' · ' + x.curtidas + ' curtidas · ' + p(x.pct_seguidores) + ' dos seguidores"><em>' + x.curtidas + '</em><i></i><span>' + esc(dataBR(x.data)) + '</span></button>';
    }).join('') + '</div><div class="dica-b note">Toque numa barra para ver os detalhes. Destaque = post mais recente.</div>'
      : '<p class="note">Quando você anotar o primeiro post, as curtidas aparecem aqui.</p>');

    if (r.top_fas && r.top_fas.length) h += cartao('Quem mais curte', linhas(r.top_fas, { max: 8 }) + '<p class="note">Número = em quantos dos ' + r.n_posts + ' posts anotados a pessoa curtiu.</p>');

    if (r.posts.length) {
      h += cartao('Posts anotados', '<div class="lista">' + r.posts.slice().reverse().map(function (x) {
        return '<a class="linha post" href="' + esc(x.url) + '" target="_blank" rel="noopener"><span class="pdata">' + esc(dataBR(x.data)) + '</span>' +
          '<span class="u">' + x.curtidas + ' curtidas<small>' + p(x.pct_seguidores) + ' dos seguidores · ' + x.de_fora + ' de fora</small></span>' + ico('chevron', 'chev') + '</a>';
      }).join('') + '</div>');
    }

    h += cartao('Listas',
      (r.deixaram_de_seguir && !r.historico_seguidores ? grupo('Deixaram de seguir', r.deixaram_de_seguir, 'down') : '') +
      (r.novos_seguidores && !r.historico_seguidores ? grupo('Novos seguidores', r.novos_seguidores, 'up') : '') +
      grupo('Não seguem de volta', r.nao_seguem_de_volta) +
      grupo('Nunca curtiram', r.nunca_curtiram.slice(0, 500), '', { vazio: 'Anote posts para ver quem nunca curtiu.' }) +
      grupo('Curtem mas não seguem', r.curtem_sem_seguir) +
      grupo('Fãs fiéis', r.fieis), 'listas lista-card');

    h += '<footer>Conta privada: visualizações, alcance, salvamentos e envios não existem para contas privadas. ' +
      '"Nunca curtiram" considera só os posts anotados. Seguidores vêm da exportação oficial do Instagram. ' +
      'Nada aqui acessa a sua conta.<br>IG Studio v' + VERSAO + '</footer>';
    raiz.innerHTML = h;
    if (r.historico_seguidores) ligarPeriodo(r);
    ligarGrafico(); ligarBarras(); ligarMais(); ligarFoto(r.owner || c.o);
    animar();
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
        b.classList.add('sel'); if (dica) dica.textContent = b.getAttribute('data-tip');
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
      dica.hidden = false; dica.textContent = dataBR(best[0]) + ' · ' + n(best[1]) + ' seguidores';
      dica.style.left = Math.min(Math.max(100 * best[2] / 320, 18), 82) + '%';
    }
    box.addEventListener('pointerdown', mostrar); box.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'mouse') mostrar(e); });
  }

  // Período de "quem entrou e quem saiu": vale para exportação diária, semanal ou mensal.
  function ligarPeriodo(r) {
    var hist = r.historico_seguidores, ultima = r.export_data;
    var primeira = hist.length ? hist[0].data : ultima;
    var sel = LS.getItem('igs_periodo') || '7';
    var de = raiz.querySelector('#p-de'), ate = raiz.querySelector('#p-ate'), box = raiz.querySelector('.datas');
    var seg = raiz.querySelector('.seg'), thumb = seg.querySelector('.thumb');
    de.min = ate.min = primeira; de.max = ate.max = ultima;
    de.value = IGS_diasAntes(ultima, 30) < primeira ? primeira : IGS_diasAntes(ultima, 30); ate.value = ultima;
    function mover() {
      var b = seg.querySelector('[data-p="' + sel + '"]');
      seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)';
    }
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
          '<p class="note">' + (sel === 'datas' && de.value === ate.value ? 'Só o dia ' + dataBR(ate.value) : 'De ' + dataBR(sel === 'datas' && de.value ? de.value : m.de) + ' a ' + dataBR(m.ate)) + ' · ' + m.exportacoes + ' exportaç' + (m.exportacoes > 1 ? 'ões' : 'ão') + '.</p>';
      ligarMais();
    }
    seg.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () { sel = b.getAttribute('data-p'); LS.setItem('igs_periodo', sel); mostrar(); };
    });
    de.onchange = ate.onchange = mostrar;
    window.addEventListener('resize', mover);
    mostrar();
    requestAnimationFrame(function () { seg.classList.add('pronto'); });
  }

  // Entrada suave na primeira vez; números contam até o valor.
  function animar() {
    if (document.getElementById('intro') && !document.querySelector('#intro.sai')) { setTimeout(animar, 120); return; }
    var cards = raiz.querySelectorAll('.capa, .bloco, .tiles > .card, .boas > *, main > .card');
    if (!MOVIMENTO || jaAnimou) { raiz.classList.add('visto'); return; }
    jaAnimou = true;
    cards.forEach(function (el, i) { el.style.setProperty('--d', Math.min(i, 8) * 55 + 'ms'); el.classList.add('entra'); });
    raiz.querySelectorAll('[data-conta]').forEach(function (el) {
      var alvo = +el.getAttribute('data-conta'); if (!(alvo > 0)) return;
      var t0 = performance.now(), dur = 900;
      (function passo(t) {
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = n(Math.round(alvo * e));
        if (k < 1) requestAnimationFrame(passo);
      })(t0);
    });
    requestAnimationFrame(function () { raiz.classList.add('visto'); });
  }

  // Barra de cima aparece ao rolar (estilo iOS).
  function barraTopo() { document.body.classList.toggle('rolou', window.scrollY > 64); }
  window.addEventListener('scroll', barraTopo, { passive: true });
  setTimeout(barraTopo, 0);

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
  carregar();
  // Painel "ao vivo": busca de novo a cada 5 min com o app aberto, e sempre que ela volta para o app.
  setInterval(function () { if (!document.hidden && cfg()) carregar(); }, 5 * 60e3);
  window.addEventListener('hashchange', function () { if (/parear=/.test(location.hash)) { lerPareamento(); ultimoGerado = null; carregar(); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cfg()) carregar(); });
})();
