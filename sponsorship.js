// Direct placements only. Add an approved { url, text } per locale.
// Example: es: { url: 'https://example.org/', text: 'Nombre · Oferta' }
const placements = {};
const locale = document.documentElement.lang;
const placement = placements[locale];
if (placement?.text && /^https:\/\//i.test(placement.url)) {
  const slot = document.querySelector('aside');
  const link = slot.querySelector('a');
  slot.querySelector('small').textContent = {
    es: 'PUBLICIDAD', en: 'ADVERTISEMENT', pt: 'PUBLICIDADE'
  }[locale];
  link.textContent = placement.text;
  link.href = placement.url;
  link.rel = 'sponsored noopener noreferrer';
  link.target = '_blank';
}
