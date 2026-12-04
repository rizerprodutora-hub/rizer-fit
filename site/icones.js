/* Ícones próprios do Rizer Fit (traço único, cantos redondos). Herdam a cor do texto.
   Uso: Fit.emo('gota') no JS, ou <span data-ic="gota"></span> no HTML.
   Os códigos antigos de emoji (ex.: '1f4a7') continuam valendo como apelido. */
(() => {
  const P = {
    plano: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6.5 15h4"/>',
    celular: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/>',
    ok: '<circle cx="12" cy="12" r="9.5"/><path d="m7.5 12.5 3 3 6-6.5"/>',
    equipe: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
    prato: '<circle cx="13" cy="12" r="6"/><circle cx="13" cy="12" r="2.5"/><path d="M3.5 3v5a2 2 0 0 0 2 2M5.5 3v18M7.5 3v5a2 2 0 0 1-2 2M21.5 3c-1.2 1-1.5 3-1.5 6h1.5v12"/>',
    halter: '<path d="M6.5 6v12M17.5 6v12M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    gota: '<path d="M12 2.8s6.5 7 6.5 11.7a6.5 6.5 0 0 1-13 0C5.5 9.8 12 2.8 12 2.8Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    cronometro: '<circle cx="12" cy="13.5" r="7.5"/><path d="M10 2.5h4M12 2.5V6M12 13.5l3-3M18.3 6.7l1.4-1.4"/>',
    tigela: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 11c0-3 2-5 4-5M12 11c.5-3.5 3-5.5 5.5-5.5"/>',
    troca: '<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/>',
    cardio: '<path d="M12 20.5s-8.5-5-8.5-11A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.9c0 6-8.5 11-8.5 11Z"/><path d="M3.5 12.5h4l1.5-3 3 6 1.5-3h7"/>',
    sol: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    lua: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
    livro: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5Z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3M8 7h7M8 10.5h5"/>',
    maca: '<path d="M12 7.5c-1.6-1.3-5.5-1.6-7 1.6-1.6 3.4.3 8.6 2.6 10.6 1.4 1.2 2.7 1 4.4.3 1.7.7 3 .9 4.4-.3 2.3-2 4.2-7.2 2.6-10.6-1.5-3.2-5.4-2.9-7-1.6Z"/><path d="M12 7.5c0-2 .8-3.6 2.5-4.5"/>',
    casa: '<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1Z"/>',
    garrafa: '<path d="M10 2.5h4v2.2c0 .6.3 1.1.8 1.4 1.3.9 2.2 2.3 2.2 4V19a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 19v-8.9c0-1.7.9-3.1 2.2-4 .5-.3.8-.8.8-1.4Z"/><path d="M7 13h10M7 17h10"/>',
    engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    nuvem: '<path d="M7 18.5h10a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.1 9.1 4.7 4.7 0 0 0 7 18.5Z"/>',
    sino: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z"/><path d="M10 21h4"/>',
    carteira: '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h11.5v3"/><rect x="3.5" y="8" width="17" height="11.5" rx="2.5"/><path d="M16 13.8h1.5"/>',
    mensagem: '<path d="M4 5.5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-4.5 3.5v-3.5H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z"/>',
    camera: '<path d="M3.5 8.5a2 2 0 0 1 2-2h2l1.5-2h6l1.5 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/><circle cx="12" cy="13" r="3.5"/>',
    olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    lapis: '<path d="m15 5 4 4L8.5 19.5H4.5v-4Z"/><path d="m13 7 4 4"/>',
    lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    balanca: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0L12 12"/>',
    trofeu: '<path d="M7 3.5h10v5a5 5 0 0 1-10 0Z"/><path d="M7 5.5H4V7a3 3 0 0 0 3 3M17 5.5h3V7a3 3 0 0 1-3 3M12 13.5v4M8.5 20.5h7"/>'
  };
  const APELIDO = { '1f4b3': 'plano', '1f4f1': 'celular', '2705': 'ok', '1f465': 'equipe', '1f37d': 'prato', '1f3cb': 'halter', '1f4a7': 'gota', '23f1': 'cronometro', '1f957': 'tigela', '1f501': 'troca', '1f3c6': 'trofeu', '1f4aa': 'halter' };
  const svg = (k) => `<span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[APELIDO[k] || k] || P.ok}</svg></span>`;
  window.ICONE = svg;
  const troca = () => document.querySelectorAll('[data-ic]').forEach((el) => { el.outerHTML = svg(el.dataset.ic); });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', troca) : troca();
})();
