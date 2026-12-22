// Only count complete focus blocks. A break is needed between blocks.
function planSession(minutes, extended = false) {
  const focus = extended ? 50 : 25;
  const short = extended ? 10 : 5;
  const long = extended ? 30 : 15;
  let blocks = 0;
  let breaks = 0;
  let left = minutes;
  while (left >= focus) {
    const pause = blocks === 0 ? 0 : blocks % 4 === 0 ? long : short;
    if (left < pause + focus) break;
    blocks++;
    breaks += pause;
    left -= pause + focus;
  }
  return { blocks, focus: blocks * focus, breaks, left };
}

const available = document.getElementById('available');
const rhythm = document.getElementById('rhythm');
function updatePlan() {
  const minutes = available.valueAsNumber;
  document.getElementById('budget').textContent = minutes + ' min';
  for (const [key, value] of Object.entries(planSession(minutes, rhythm.value === '50'))) {
    document.getElementById(key).textContent = String(value);
  }
}
available.addEventListener('input', updatePlan);
rhythm.addEventListener('change', updatePlan);
window.addEventListener('pageshow', updatePlan);
updatePlan();
