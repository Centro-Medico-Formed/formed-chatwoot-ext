// Formed: corre dentro de bandeja.formedchile.cl (iframe de Reservo y ventana emergente de Google).
(() => {
  const enIframe = window.self !== window.top;
  const GOOGLE = 'https://accounts.google.com/o/oauth2/auth';

  // Cerrar sesión de Chatwoot (lo pide content.js al cerrar sesión en Reservo). Corre en un iframe oculto
  // de bandeja dentro de Reservo, así usa la misma cookie de sesión (particionada) que el panel.
  if (enIframe && location.hash === '#formed-cerrar-sesion') {
    const avisar = () => window.parent.postMessage({ tipo: 'formed-sesion-cerrada' }, '*');
    const borrar = () => {
      for (const extra of ['; SameSite=None; Secure; Partitioned', '; SameSite=None; Secure', '']) {
        document.cookie = `cw_d_session_info=; Max-Age=0; path=/${extra}`;
      }
    };
    let h = null;
    try {
      const c = document.cookie.split('; ').find(x => x.startsWith('cw_d_session_info='));
      if (c) h = JSON.parse(decodeURIComponent(c.split('=').slice(1).join('=')));
    } catch {
      h = null;
    }
    if (!h) {
      avisar();
      return;
    }
    fetch('/auth/sign_out', {
      method: 'DELETE',
      headers: { 'access-token': h['access-token'], client: h.client, uid: h.uid },
    })
      .catch(() => {})
      .finally(() => {
        borrar();
        avisar();
      });
    return;
  }

  // Enlace reservo.cl/chatwoot?num=…: abre /app/numero/:telefono de la bandeja (mismo comportamiento que el enlace
  // directo). El número se guarda hasta que haya sesión (el login recarga el iframe y pierde el #).
  const abrirChatPorNumero = () => {
    const pedido = location.hash.match(/^#formed-num=(\d+)$/);
    if (pedido) sessionStorage.setItem('formed-num', pedido[1]);
    const num = sessionStorage.getItem('formed-num');
    if (!num) return;
    const limite = Date.now() + 5 * 60 * 1000;

    const intentar = () => {
      if (!document.cookie.includes('cw_d_session_info=')) {
        if (Date.now() < limite) setTimeout(intentar, 700);
        return;
      }
      sessionStorage.removeItem('formed-num');
      location.replace(`/app/numero/${num}`);
    };
    intentar();
  };

  if (enIframe) {
    abrirChatPorNumero();
    // Dentro de Reservo, Chatwoot no debe mostrar scroll horizontal propio.
    const estilo = document.createElement('style');
    estilo.textContent = 'html, body { overflow-x: hidden !important; }';
    (document.head || document.documentElement).appendChild(estilo);
    // Botón «Iniciar sesión con Google»: se abre en ventana emergente, no dentro del iframe.
    document.addEventListener(
      'click',
      e => {
        const a = e.target.closest?.(`a[href^="${GOOGLE}"]`);
        if (!a) return;
        e.preventDefault();
        e.stopPropagation();
        const w = 520;
        const h = 640;
        const left = Math.round(screenX + (outerWidth - w) / 2);
        const top = Math.round(screenY + (outerHeight - h) / 2);
        // Safari no dice qué pestaña abrió la ventana: se avisa antes de abrirla.
        chrome.runtime.sendMessage({ tipo: 'formed-sso-esperando' });
        window.open(a.href, 'formed-google', `popup=yes,width=${w},height=${h},left=${left},top=${top}`);
      },
      true
    );
    // La ventana avisa con la URL de sesión: se abre aquí.
    chrome.runtime.onMessage.addListener(msg => {
      if (msg?.tipo === 'formed-sso-listo' && msg.url) location.replace(msg.url);
    });
    return;
  }

  // Ventana emergente (pestaña propia) que vuelve de Google con el token de sesión.
  const params = new URLSearchParams(location.search);
  if (location.pathname.startsWith('/app/login') && params.get('sso_auth_token')) {
    // Segunda pasada (tras recargar por no ser nuestra): no se interviene.
    if (sessionStorage.getItem('formed-sso-visto') === location.href) return;
    sessionStorage.setItem('formed-sso-visto', location.href);
    // Se detiene la carga para que Chatwoot no gaste el token (es de un solo uso).
    window.stop();
    chrome.runtime.sendMessage({ tipo: 'formed-sso', url: location.href }, resp => {
      // Si no es una ventana de Reservo, es un login normal: se recarga y sigue su curso.
      if (!resp?.nuestro) location.reload();
    });
  }
})();
