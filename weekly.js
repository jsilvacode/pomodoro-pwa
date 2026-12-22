// The renderer receives only seven daily totals and aggregate focus time.
window.FlowWeek = (() => {
  const byId = id => document.getElementById(id);
  const panel = byId('weekCard');
  const canvas = byId('weekCanvas');
  const save = byId('saveWeek');
  const share = byId('shareWeek');
  const status = byId('cardStatus');
  const labels = {
    es: ['Mi semana de foco', 'sesiones', 'días activos', 'sesión'],
    en: ['My focus week', 'sessions', 'active days', 'session'],
    pt: ['Minha semana de foco', 'sessões', 'dias ativos', 'sessão']
  };
  let data, image, version = 0;

  function draw({language, minutes, counts, end}) {
    const ctx = canvas.getContext('2d');
    const [heading, plural, active, singular] = labels[language];
    const dates = counts.map((_, i) => new Date((end - 6 + i) * 86400000));
    const format = options => new Intl.DateTimeFormat(language, {timeZone:'UTC', ...options});
    const range = format({day:'numeric', month:'short', year:'numeric'}).formatRange(dates[0], dates[6]);
    const weekday = format({weekday:'short'});
    const total = counts.reduce((a,b) => a+b, 0);
    const sessions = total === 1 ? singular : plural;
    const days = counts.filter(Boolean).length;
    const time = minutes < 1 ? Math.round(minutes * 60) + ' s' : Math.round(minutes) + ' min';
    canvas.setAttribute('aria-label', `${heading}, ${range}: ${time}, ${total} ${sessions}, ${active}: ${days}/7`);
    const bg = ctx.createLinearGradient(0, 0, 1080, 1080);
    bg.addColorStop(0, '#102331');
    bg.addColorStop(1, '#21494d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1080);
    function text(value, x, y, size, color = '#fff7ed', align = 'left') {
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.font = `600 ${size}px system-ui, sans-serif`;
      ctx.fillText(value, x, y, 920);
    }
    text('Flowmodoro', 80, 112, 45, '#9de5d3');
    text(heading, 80, 225, 66);
    text(range, 80, 292, 38, '#cee1e4');
    text(time, 80, 446, 124);
    text(`${total} ${sessions}   ·   ${active}: ${days}/7`, 80, 520, 42, '#f5b8c5');
    const max = Math.max(1, ...counts);
    counts.forEach((count, i) => {
      const x = 143 + i * 132;
      const height = count ? Math.max(12, 190 * count / max) : 6;
      ctx.fillStyle = count ? '#9de5d3' : '#59777e';
      ctx.fillRect(x - 39, 835 - height, 78, height);
      text(String(count), x, 810 - height, 34, '#fff7ed', 'center');
      text(weekday.format(dates[i]), x, 891, 32, '#cee1e4', 'center');
    });
    text('www.flowmodoro.cloud', 80, 1010, 35, '#9de5d3');
  }

  function prepare() {
    const token = ++version;
    image = null;
    save.disabled = true;
    share.hidden = true;
    status.textContent = '';
    if (!panel.open || panel.hidden || !data) return;
    try {
      draw(data);
      canvas.toBlob(blob => {
        if (token !== version) return;
        if (!blob) {
          status.textContent = t('card.failed');
          return;
        }
        image = blob;
        save.disabled = false;
        if (navigator.share && navigator.canShare && typeof File === 'function') {
          const file = new File([blob], 'flowmodoro.png', {type:'image/png'});
          if (navigator.canShare({files:[file]})) {
            image = file;
            share.hidden = false;
          }
        }
      }, 'image/png');
    } catch (error) {
      status.textContent = t('card.failed');
    }
  }
  panel.addEventListener('toggle', prepare);
  save.addEventListener('click', () => {
    if (!image) return;
    const link = document.createElement('a');
    link.download = 'flowmodoro.png';
    link.href = URL.createObjectURL(image);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  share.addEventListener('click', async () => {
    if (share.hidden || !image) return;
    status.textContent = '';
    try {
      await navigator.share({files:[image]});
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = t('card.error');
    }
  });
  return {update(week) { data = week; prepare(); }};
})();
