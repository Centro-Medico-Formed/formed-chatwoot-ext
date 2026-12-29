// Formed: reemplaza «Agentes IA» del menú superior de Reservo por Chatwoot y lo abre embebido.
// Corre en document_start: el botón se oculta por CSS y se cambia apenas aparece en el DOM,
// así nunca se ve «Agentes IA».
(() => {
  const ETIQUETA_ORIGINAL = 'Agentes IA';
  const ETIQUETA = 'Chatwoot';
  const URL_BANDEJA = 'https://bandeja.formedchile.cl/';
  const MARCA = 'data-formed-chatwoot';
  const ALTO_NAV_RESPALDO = 106;
  const FONDO_ACTIVO = 'rgb(249, 250, 251)';
  const ESPERA_MAX_MS = 1500;
  const RUTA = '/chatwoot';

  const ICONO_SVG = tam =>
    `<svg class="formed-chatwoot-icono" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    `<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.6-.8L3 21l1.9-5.2A8.4 8.4 0 1 1 21 11.5z"/>` +
    `<path d="M8.5 10.5h7M8.5 13.5h4.5"/></svg>`;

  const raiz = document.documentElement;
  // reservo.cl/chatwoot?num=56912345678 abre el chat de ese teléfono. Se lee al cargar: la barra pasa luego a /chatwoot.
  const NUM = (new URLSearchParams(location.search).get('num') || '').replace(/\D/g, '');
  let item = null;
  let panel = null;
  let iframe = null;
  let abierto = false;
  let desactivados = [];
  let urlPrevia = '';

  const listo = () => raiz.classList.add('formed-listo');
  // Respaldo: si el botón no se encuentra, no se deja oculto.
  setTimeout(listo, ESPERA_MAX_MS);

  const texto = el => (el.textContent || '').replace(/\s+/g, ' ').trim();

  // Elemento de menú: por href, o por el texto «Agentes IA» en la barra superior.
  const buscarItem = () => {
    const porHref = document.querySelector('a[href*="/agendapro/agentes_ia"]');
    if (porHref) return porHref;
    const hojas = [...document.querySelectorAll('a, li, span, div, p, button')].filter(
      el => texto(el) === ETIQUETA_ORIGINAL && el.getBoundingClientRect().top < 200
    );
    const hoja = hojas.find(el => !hojas.some(o => o !== el && el.contains(o))) || hojas[0];
    if (!hoja) return null;
    return hoja.closest('a, li, button') || hoja.parentElement;
  };

  const contenedorNav = () => {
    let el = item;
    while (el && el !== document.body) {
      const r = el.getBoundingClientRect();
      if (r.width >= window.innerWidth * 0.9 && r.top <= 5 && r.bottom > 20) return el;
      el = el.parentElement;
    }
    return null;
  };

  const alturaNav = () => {
    const nav = contenedorNav();
    return nav ? Math.round(nav.getBoundingClientRect().bottom) : ALTO_NAV_RESPALDO;
  };

  const nodosTexto = el => {
    const out = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  };

  const transformar = el => {
    if (el.getAttribute(MARCA)) return;
    const viejo = el.querySelector('svg, img, i, [class*="icon"]');
    let tam = 28;
    if (viejo) {
      const r = viejo.getBoundingClientRect();
      if (r.width) tam = Math.round(Math.min(Math.max(r.width, 20), 36));
      viejo.insertAdjacentHTML('beforebegin', ICONO_SVG(tam));
      viejo.style.display = 'none';
    } else {
      el.insertAdjacentHTML('afterbegin', ICONO_SVG(tam));
    }
    for (const n of nodosTexto(el)) {
      if (n.nodeValue.includes(ETIQUETA_ORIGINAL)) {
        n.nodeValue = n.nodeValue.replace(ETIQUETA_ORIGINAL, ETIQUETA);
      }
    }
    el.setAttribute(MARCA, '1');
    if (el.tagName === 'A') el.setAttribute('href', '#chatwoot');
    listo();
    // Reservo ya está cargado: se deja Chatwoot listo en segundo plano.
    if (document.readyState === 'complete') precargar();
    else window.addEventListener('load', () => setTimeout(precargar, 300), { once: true });
  };

  let aviso = null;
  let saludTimer = null;
  let caida = false;
  const SALUD_MS = 15000;

  const crearPanel = () => {
    if (panel || !document.body) return;
    panel = document.createElement('div');
    panel.id = 'formed-chatwoot-panel';
    aviso = document.createElement('div');
    aviso.id = 'formed-chatwoot-error';
    aviso.innerHTML =
      '<strong>Chatwoot no está disponible en este momento</strong>' +
      '<span class="formed-detalle"></span>' +
      '<span>Lo sentimos por los inconvenientes. Reintentamos solos cada 15 segundos.</span>' +
      '<button type="button">Reintentar ahora</button>';
    aviso.querySelector('button').addEventListener('click', () => revisarSalud());
    panel.appendChild(aviso);
    document.body.appendChild(panel);
  };

  // Pregunta al service worker por /api de la bandeja: un 502 o una caída muestran el aviso,
  // y al volver se recarga el iframe.
  const revisarSalud = () =>
    new Promise(resolve => {
      try {
        chrome.runtime.sendMessage({ tipo: 'formed-salud' }, r => {
          const ok = !!r?.ok;
          if (aviso) {
            aviso.querySelector('.formed-detalle').textContent = r?.status
              ? `Error ${r.status} de Chatwoot.`
              : 'No hay conexión con Chatwoot.';
            aviso.classList.toggle('formed-visible', !ok);
          }
          if (ok && caida && iframe) iframe.src = URL_BANDEJA;
          caida = !ok;
          resolve(ok);
        });
      } catch {
        resolve(true);
      }
    });

  const vigilarSalud = on => {
    clearInterval(saludTimer);
    saludTimer = null;
    if (on) {
      revisarSalud();
      saludTimer = setInterval(revisarSalud, SALUD_MS);
    }
  };

  const precargar = () => {
    crearPanel();
    if (!panel || iframe) return;
    const pre = document.createElement('link');
    pre.rel = 'preconnect';
    pre.href = URL_BANDEJA;
    document.head.appendChild(pre);
    iframe = document.createElement('iframe');
    iframe.src = NUM ? `${URL_BANDEJA}#formed-num=${NUM}` : URL_BANDEJA;
    iframe.title = ETIQUETA;
    const origen = 'https://bandeja.formedchile.cl';
    iframe.allow =
      `microphone ${origen}; autoplay ${origen}; clipboard-write ${origen}; ` +
      `clipboard-read ${origen}; local-network-access ${origen}`;
    panel.appendChild(iframe);
  };

  // Elementos del menú que se ven «seleccionados» (fondo gris muy claro) además del nuestro.
  const seleccionadosPrevios = () => {
    const nav = contenedorNav();
    if (!nav) return [];
    return [...nav.querySelectorAll('*')].filter(el => {
      if (item.contains(el) || el.contains(item)) return false;
      const r = el.getBoundingClientRect();
      return (
        r.width > 30 &&
        r.width < 400 &&
        r.height > 30 &&
        getComputedStyle(el).backgroundColor === FONDO_ACTIVO
      );
    });
  };

  // El recuadro blanco de Reservo puede estar en el <a> o en un contenedor (li/div): se marca el
  // elemento de Chatwoot que ocupa el mismo lugar que el del botón seleccionado antes.
  const profundidad = (desde, hasta) => {
    let d = 0;
    for (let el = hasta; el && el !== desde; el = el.parentElement) d += 1;
    return d;
  };
  const elementoEquivalente = (previo, objetivo = item) => {
    if (!previo || !objetivo) return objetivo;
    if (previo.contains(objetivo)) return previo;
    let comun = previo.parentElement;
    while (comun && !comun.contains(objetivo)) comun = comun.parentElement;
    if (!comun) return objetivo;
    const ramaPrevia = [...comun.children].find(h => h.contains(previo));
    const ramaNueva = [...comun.children].find(h => h.contains(objetivo));
    if (!ramaPrevia || !ramaNueva) return objetivo;
    const d = profundidad(ramaPrevia, previo);
    let nivel = [ramaNueva];
    for (let i = 0; i < d; i += 1) nivel = nivel.flatMap(el => [...el.children]);
    const area = el => {
      const r = el.getBoundingClientRect();
      return r.width * r.height;
    };
    return nivel.sort((x, y) => area(y) - area(x))[0] || objetivo;
  };
  let recuadro = null;

  const marcarActivo = on => {
    if (on) {
      desactivados = seleccionadosPrevios();
      recuadro = elementoEquivalente(desactivados[0]);
      desactivados.forEach(el => el.classList.add('formed-desactivado'));
      recuadro.classList.add('formed-activo');
    } else {
      recuadro?.classList.remove('formed-activo');
      recuadro = null;
      desactivados.forEach(el => el.classList.remove('formed-desactivado'));
      desactivados = [];
    }
  };

  // La URL de la barra pasa a /chatwoot solo en el navegador (history.pushState): Reservo no se entera.
  // Si se recarga en esa URL, una regla de la extensión la lleva a Reservo y el panel se reabre solo.
  const abrir = ({ historial = true } = {}) => {
    precargar();
    if (!panel || abierto) return;
    panel.style.top = `${alturaNav()}px`;
    panel.classList.add('formed-abierto');
    raiz.classList.add('formed-chatwoot-abierto');
    marcarActivo(true);
    abierto = true;
    vigilarSalud(true);
    if (historial) {
      urlPrevia = location.href;
      history.pushState({ formed: true }, '', RUTA);
    }
  };

  const cerrar = ({ historial = true } = {}) => {
    if (!abierto) return;
    panel.classList.remove('formed-abierto');
    raiz.classList.remove('formed-chatwoot-abierto');
    marcarActivo(false);
    abierto = false;
    vigilarSalud(false);
    if (historial && location.pathname === RUTA) {
      history.pushState({}, '', urlPrevia || '/');
    }
  };

  const alClick = e => {
    if (!item) return;
    if (item.contains(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      abierto ? cerrar() : abrir();
      return;
    }
    if (!abierto || panel.contains(e.target)) return;
    // Otro botón del menú: se marca ese botón de inmediato y Chatwoot sigue tapando la página hasta que
    // cargue el módulo nuevo (así no se ve el módulo anterior seleccionado mientras carga).
    const nav = contenedorNav();
    const enlace = e.target.closest?.('a[href]');
    if (nav && enlace && nav.contains(enlace) && !enlace.getAttribute('href').startsWith('#')) {
      const referencia = desactivados[0] || recuadro;
      recuadro?.classList.remove('formed-activo');
      recuadro = elementoEquivalente(referencia, enlace);
      recuadro.classList.add('formed-activo');
      // Si Reservo cambia de módulo sin recargar la página, se cierra igual.
      setTimeout(() => cerrar({ historial: false }), 2500);
      return;
    }
    cerrar({ historial: false });
  };

  const iniciar = () => {
    if (item && document.contains(item) && item.getAttribute(MARCA)) {
      // Reservo re-pinta el menú: si el texto original vuelve, se reaplica.
      if (texto(item).includes(ETIQUETA_ORIGINAL)) {
        item.removeAttribute(MARCA);
        transformar(item);
      }
      return;
    }
    item = null;
    const el = buscarItem();
    if (!el) return;
    item = el;
    transformar(item);
    // La página de Agentes IA de Reservo (o /chatwoot, que la regla redirige ahí) abre Chatwoot directo.
    if (location.pathname.startsWith('/agendapro/agentes_ia')) {
      history.replaceState({ formed: true }, '', RUTA);
      urlPrevia = '/';
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => abrir({ historial: false }), { once: true });
      } else {
        abrir({ historial: false });
      }
    }
  };

  // Cerrar sesión en Reservo también cierra la de Chatwoot: un iframe oculto de bandeja borra la sesión
  // (ver bandeja.js). Se hace al pulsar «Cerrar sesión» y, por si acaso, al llegar a la página de login.
  const cerrarSesionChatwoot = () =>
    new Promise(resolve => {
      const tope = setTimeout(resolve, 3000);
      const listo = ev => {
        if (ev.origin !== 'https://bandeja.formedchile.cl' || ev.data?.tipo !== 'formed-sesion-cerrada') return;
        clearTimeout(tope);
        window.removeEventListener('message', listo);
        marco.remove();
        resolve();
      };
      window.addEventListener('message', listo);
      const marco = document.createElement('iframe');
      marco.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
      marco.src = 'https://bandeja.formedchile.cl/api#formed-cerrar-sesion';
      (document.body || document.documentElement).appendChild(marco);
      if (iframe) iframe.remove();
      iframe = null;
    });

  const esSalida = el => {
    const a = el?.closest?.('a, button');
    if (!a) return null;
    const href = a.getAttribute('href') || '';
    return /logout|salir|cerrar[_-]?sesion/i.test(href) || /cerrar sesi[oó]n/i.test(texto(a)) ? a : null;
  };

  document.addEventListener(
    'click',
    e => {
      const salida = esSalida(e.target);
      if (!salida || salida.dataset.formedSalida) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      salida.dataset.formedSalida = '1';
      cerrarSesionChatwoot().then(() => salida.click());
    },
    true
  );

  const enLogin = () => /login|signin|logout/i.test(location.pathname);
  if (enLogin()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', cerrarSesionChatwoot, { once: true });
    } else {
      cerrarSesionChatwoot();
    }
  }

  document.addEventListener('click', alClick, true);
  // Botones Atrás/Adelante del navegador
  window.addEventListener('popstate', () => {
    if (abierto && location.pathname !== RUTA) cerrar({ historial: false });
    else if (!abierto && location.pathname === RUTA) abrir({ historial: false });
  });
  window.addEventListener('resize', () => {
    if (abierto) panel.style.top = `${alturaNav()}px`;
  });

  // Al cargar cada módulo aparece un tooltip vacío (cuadrito negro) pegado al borde izquierdo, bajo el
  // menú. Se oculta cualquier elemento flotante pequeño que aparezca ahí en los primeros segundos y se
  // deja su HTML en la consola (prefijo «[Formed Chatwoot]») para identificarlo.
  const INICIO = Date.now();
  const VENTANA_TOOLTIP_MS = 8000;
  const esTooltipSuelto = el => {
    if (!(el instanceof HTMLElement) || el.id?.startsWith('formed-')) return false;
    if (item && (item.contains(el) || el.contains(item))) return false;
    const cs = getComputedStyle(el);
    if (cs.position !== 'absolute' && cs.position !== 'fixed') return false;
    const r = el.getBoundingClientRect();
    const navAbajo = alturaNav();
    return (
      r.width > 0 &&
      r.width < 160 &&
      r.height < 90 &&
      r.left < 40 &&
      r.top > navAbajo - 50 &&
      r.top < navAbajo + 50
    );
  };
  const revisarTooltips = (nodos, profundo = true) => {
    if (Date.now() - INICIO > VENTANA_TOOLTIP_MS) return;
    for (const n of nodos) {
      if (!(n instanceof HTMLElement)) continue;
      for (const el of profundo ? [n, ...n.querySelectorAll('*')] : [n]) {
        if (!esTooltipSuelto(el)) continue;
        // eslint-disable-next-line no-console
        console.info('[Formed Chatwoot] tooltip oculto:', el.outerHTML.slice(0, 600));
        el.style.setProperty('display', 'none', 'important');
        break;
      }
    }
  };

  // Además, un barrido cada 200 ms (el tooltip puede existir antes y solo hacerse visible).
  const barrido = setInterval(() => {
    if (Date.now() - INICIO > VENTANA_TOOLTIP_MS) {
      clearInterval(barrido);
      return;
    }
    if (!document.body) return;
    revisarTooltips([
      ...document.body.children,
      ...document.querySelectorAll('[role="tooltip"], .tooltip, .popover, [data-tippy-root]'),
    ], false);
  }, 200);

  // El cambio se hace en cuanto Reservo inserta el botón, antes del primer pintado.
  let agendado = false;
  new MutationObserver(cambios => {
    const nuevos = cambios.flatMap(c => [...c.addedNodes]);
    if (nuevos.length) requestAnimationFrame(() => revisarTooltips(nuevos));
    if (agendado) return;
    agendado = true;
    queueMicrotask(() => {
      agendado = false;
      iniciar();
    });
  }).observe(raiz, { childList: true, subtree: true, characterData: true });

  iniciar();
})();
