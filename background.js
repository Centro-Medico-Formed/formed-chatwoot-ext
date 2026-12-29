// Formed: inicio de sesión con Google de Chatwoot dentro de Reservo.
// Google no se deja embeber en un iframe (403), así que el botón abre una ventana emergente.
// Al terminar, Chatwoot redirige a /app/login?email=…&sso_auth_token=…; esa URL se entrega
// al iframe del panel de Reservo, que la abre y queda con la sesión iniciada.
const ES_RESERVO = /^https:\/\/([^/]+\.)?reservo\.cl\//;
const ESPERA_SSO_MS = 5 * 60 * 1000;

// Safari no informa openerTabId en la ventana emergente abierta desde el iframe. Por eso el iframe
// avisa qué pestaña de Reservo abrió la ventana de Google y se usa ese aviso por 5 minutos.
const guardarEspera = tabId => chrome.storage.session.set({ formedSso: { tabId, hasta: Date.now() + ESPERA_SSO_MS } });

const tomarEspera = async () => {
  const { formedSso } = await chrome.storage.session.get('formedSso');
  await chrome.storage.session.remove('formedSso');
  return formedSso && formedSso.hasta > Date.now() ? formedSso.tabId : null;
};

const pestanaReservo = async tabId => {
  if (!tabId) return null;
  try {
    const tab = await chrome.tabs.get(tabId);
    return ES_RESERVO.test(tab.url || '') ? tab : null;
  } catch {
    return null;
  }
};

const abrirPopupDeReservo = async sender => {
  const desdeOpener = await pestanaReservo(sender.tab?.openerTabId);
  const espera = await tomarEspera();
  return desdeOpener || pestanaReservo(espera);
};

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.tipo !== 'formed-sso-esperando' || !sender.tab) return false;
  guardarEspera(sender.tab.id);
  return false;
});

chrome.runtime.onMessage.addListener((msg, sender, responder) => {
  if (msg?.tipo !== 'formed-sso') return false;
  (async () => {
    const opener = await abrirPopupDeReservo(sender);
    if (!opener) {
      responder({ nuestro: false });
      return;
    }
    responder({ nuestro: true });
    chrome.tabs.sendMessage(opener.id, { tipo: 'formed-sso-listo', url: msg.url });
    chrome.tabs.remove(sender.tab.id);
  })();
  return true;
});

// Estado de la bandeja para el panel: el iframe no deja ver el código HTTP (502 sale en blanco).
chrome.runtime.onMessage.addListener((msg, _sender, responder) => {
  if (msg?.tipo !== 'formed-salud') return false;
  fetch('https://bandeja.formedchile.cl/api', { cache: 'no-store', redirect: 'follow' })
    .then(r => responder({ ok: r.ok, status: r.status }))
    .catch(() => responder({ ok: false, status: 0 }));
  return true;
});

// Las reglas se registran al instalar o recargar: declaradas en el manifest, Chrome las indexa dentro de la carpeta
// de la extensión y en algunos equipos eso impide cargarla («Internal error while parsing rules»).
chrome.runtime.onInstalled.addListener(async () => {
  const addRules = await (await fetch(chrome.runtime.getURL('reglas/embebido.json'))).json();
  const previas = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: previas.map(r => r.id), addRules });
});
