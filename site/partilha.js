// Rizer Fit · compacta um pacote (treinos) num pedaço de link e abre de volta. Usa deflate do navegador quando existe.
window.Partilha = (() => {
  const b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const de64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const passa = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
  return {
    async fecha(obj) { const u8 = new TextEncoder().encode(JSON.stringify(obj)); if (window.CompressionStream) try { return 'z' + b64(await passa(u8, CompressionStream)); } catch {} return 'j' + b64(u8); },
    async abre(cod) { let u8 = de64(cod.slice(1)); if (cod[0] === 'z') u8 = await passa(u8, DecompressionStream); return JSON.parse(new TextDecoder().decode(u8)); }
  };
})();
