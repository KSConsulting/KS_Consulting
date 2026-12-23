// KS Consulting — site behaviour: CTA wiring, scroll reveal, lead form.
(() => {
  // ─── EDITE AQUI ────────────────────────────────────────────────────────────
  const CONFIG = {
    whatsapp: '5511939388572',                  // DDI+DDD+numero, so digitos
    // Pagina de agendamentos do Google Calendar (o visitante reserva o horario).
    calendly: 'https://calendar.app.google/vKKCXnH49fx6Uycy7',
    mensagem: 'Olá! Vim pelo site da KS Consulting e quero agendar o diagnóstico cirúrgico.',
    mensagemAgenda: 'Olá! Quero marcar um horário para o diagnóstico cirúrgico da KS Consulting.',
  };
  // ───────────────────────────────────────────────────────────────────────────

  const waUrl = (text) =>
    `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text || CONFIG.mensagem)}`;

  document.querySelectorAll('[data-cta="whatsapp"]').forEach((el) => {
    el.href = waUrl();
    el.target = '_blank';
    el.rel = 'noopener';
  });
  document.querySelectorAll('[data-cta="calendly"]').forEach((el) => {
    el.href = CONFIG.calendly || waUrl(CONFIG.mensagemAgenda);
    el.target = '_blank';
    el.rel = 'noopener';
  });

  // Lead form → abre o WhatsApp com os dados preenchidos (sem backend).
  const form = document.getElementById('lead-form');
  if (form) {
    const msg = form.querySelector('.ks-form__msg');
    const valor = (campo) => campo.value.trim();
    // Devolve a mensagem de erro do campo, ou '' quando está certo.
    const erros = {
      nome: (v) => (v ? '' : 'Informe o seu nome.'),
      empresa: (v) => (v ? '' : 'Informe o nome da empresa.'),
      whatsapp: (v) => (/^\d{10,15}$/.test(v.replace(/[\s().+-]/g, '')) ? '' : 'Informe o número com DDD, como (11) 91234-5678.'),
    };
    const marcar = (campo, erro) => {
      campo.removeAttribute('aria-invalid');
      if (erro) campo.setAttribute('aria-invalid', 'true');
      document.getElementById(campo.id + '-erro').textContent = erro;
    };
    Object.keys(erros).forEach((k) => {
      const campo = form.elements[k];
      campo.addEventListener('input', () => {
        if (campo.hasAttribute('aria-invalid')) marcar(campo, erros[k](valor(campo)));
      });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      msg.textContent = '';
      let primeiro = null;
      Object.keys(erros).forEach((k) => {
        const campo = form.elements[k];
        const erro = erros[k](valor(campo));
        marcar(campo, erro);
        if (erro && !primeiro) primeiro = campo;
      });
      if (primeiro) { primeiro.focus(); return; }
      const f = form.elements;
      const url = waUrl(
        `Diagnóstico KS\n` +
        `Nome: ${valor(f.nome)}\n` +
        `Empresa: ${valor(f.empresa)}\n` +
        `WhatsApp: ${valor(f.whatsapp)}\n` +
        `Gargalo: ${valor(f.gargalo) || '-'}`);
      // Com noopener o navegador não informa se bloqueou a janela: o link fica sempre à mão.
      const link = document.createElement('a');
      link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Abrir o WhatsApp';
      msg.append('Falta um passo: toque em enviar na conversa do WhatsApp. Se ela não abriu, use este link: ', link);
      window.open(url, '_blank', 'noopener');
    });
  }

  // Scroll reveal: fade + slide-up 30px com stagger de 90ms.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        (en.target.__kids || []).forEach((k, i) => {
          k.style.transitionDelay = Math.min(i * 90, 540) + 'ms';
          k.classList.add('is-in');
        });
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });

    document.querySelectorAll('section, footer').forEach((sec) => {
      if (sec.getBoundingClientRect().top < innerHeight * 0.9) return;
      const kids = Array.from(sec.children)
        .flatMap((c) => {
          const inner = Array.from(c.children);
          return inner.length > 1 && inner.length < 8 ? inner : [c];
        })
        .filter((n) => n.nodeType === 1 && getComputedStyle(n).position !== 'absolute');
      kids.forEach((k) => k.classList.add('reveal'));
      sec.__kids = kids;
      io.observe(sec);
    });
  }

  // Vídeo de case: respeita o recorte (data-clip-start / data-clip-end).
  document.querySelectorAll('video[data-clip-start]').forEach((v) => {
    const start = parseFloat(v.dataset.clipStart || '0');
    const end = parseFloat(v.dataset.clipEnd || '0');
    const seekIn = () => { if (v.currentTime < start - 0.5) v.currentTime = start; };
    v.addEventListener('loadedmetadata', seekIn);
    v.addEventListener('play', seekIn);
    v.addEventListener('timeupdate', () => {
      if (end && v.currentTime >= end) { v.pause(); v.currentTime = start; }
    });
  });

  // Vídeo vertical (ImobFlow): sem áudio, toca mudo em loop só quando está na tela.
  // preload="none" no HTML evita baixar o arquivo antes de o visitante chegar à seção.
  const inview = document.querySelectorAll('video[data-inview-play]');
  if (!reduced && inview.length && 'IntersectionObserver' in window) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting) { v.muted = true; v.play().catch(() => {}); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.4 });
    inview.forEach((v) => vio.observe(v));
  }

  // Cases por área: um card aberto por vez; link direto com #cases-pesquisa etc.
  const areaCards = Array.from(document.querySelectorAll('.area-card'));
  const closeMore = (panel) => {
    panel.querySelectorAll('.more-btn').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
      btn.querySelector('[data-more]').textContent = 'Saiba mais';
    });
    panel.querySelectorAll('.area-more').forEach((m) => { m.hidden = true; });
  };
  // Ao abrir uma área, o "Saiba mais" já vem aberto (o visitante ainda pode recolher).
  const openMore = (panel) => {
    panel.querySelectorAll('.more-btn').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'true');
      btn.querySelector('[data-more]').textContent = 'Ver menos';
    });
    panel.querySelectorAll('.area-more').forEach((m) => { m.hidden = false; });
  };
  const openArea = (id) => {
    areaCards.forEach((card) => {
      const panel = document.getElementById(card.dataset.area);
      const isOpen = card.dataset.area === id;
      card.setAttribute('aria-expanded', String(isOpen));
      card.querySelector('[data-go]').textContent = isOpen ? 'Fechar' : 'Ver cases';
      if (!isOpen) {
        panel.querySelectorAll('video').forEach((v) => v.pause());
        closeMore(panel);
      } else if (panel.hidden) {
        openMore(panel);
      }
      panel.hidden = !isOpen;
    });
  };
  const fromHash = () => {
    const id = location.hash.slice(1);
    const card = areaCards.find((c) => c.dataset.area === id);
    if (!card) return;
    openArea(id);
    card.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  areaCards.forEach((card) => {
    card.addEventListener('click', () => {
      const wasOpen = card.getAttribute('aria-expanded') === 'true';
      openArea(wasOpen ? null : card.dataset.area);
      history.replaceState(null, '', wasOpen ? '#cases' : '#' + card.dataset.area);
      if (!wasOpen && matchMedia('(max-width:900px)').matches) card.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  });
  document.querySelectorAll('.more-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const more = document.getElementById(btn.getAttribute('aria-controls'));
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('[data-more]').textContent = open ? 'Ver menos' : 'Saiba mais';
      if (!open) more.querySelectorAll('video').forEach((v) => v.pause());
      more.hidden = !open;
    });
  });
  addEventListener('hashchange', fromHash);
  fromHash();
  // A altura da página muda quando fontes e imagens terminam de carregar: refaz a rolagem.
  // Depois do load o navegador ainda faz o próprio salto até o #id; a rolagem final vem depois dele.
  addEventListener('load', () => { (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(fromHash, 80)); });

  // Logo animado: reinicia a animação a cada 10s. SVG dentro de <img> não roda
  // script, então trocamos o src por um blob novo (mesmo conteúdo, sem rede).
  const LOGO_RESTART_MS = 10000;
  const logos = document.querySelectorAll('img.site-logo');
  if (!reduced && logos.length && window.fetch && window.URL && URL.createObjectURL) {
    fetch(logos[0].src)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((svg) => {
        let current = null;
        setInterval(() => {
          if (document.hidden) return;
          const next = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
          logos.forEach((img) => { img.src = next; });
          if (current) URL.revokeObjectURL(current);
          current = next;
        }, LOGO_RESTART_MS);
      })
      .catch(() => {});
  }

  // Menu no celular: abre no botão; fecha ao escolher um link, tocar fora ou com Esc.
  const menuBtn = document.querySelector('.hdr__menu');
  const menu = document.getElementById('menu');
  if (menuBtn && menu) {
    const abrir = (sim) => {
      menuBtn.setAttribute('aria-expanded', String(sim));
      menu.classList.toggle('is-open', sim);
    };
    const aberto = () => menu.classList.contains('is-open');
    menuBtn.addEventListener('click', () => abrir(!aberto()));
    document.addEventListener('click', (e) => {
      if (aberto() && !menuBtn.contains(e.target) && (e.target.closest('#menu a') || !menu.contains(e.target))) abrir(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aberto()) { abrir(false); menuBtn.focus(); }
    });
  }

  // Header flutuante: reforça o vidro depois que a página rola.
  const hdr = document.getElementById('hdr');
  if (hdr) {
    const onScroll = () => hdr.classList.toggle('is-scrolled', scrollY > 24);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Lucide icons (stroke 1.75 conforme o design system).
  const drawIcons = () => window.lucide && window.lucide.createIcons({ attrs: { 'stroke-width': 1.75 } });
  if (window.lucide) drawIcons(); else window.addEventListener('load', drawIcons);
})();
