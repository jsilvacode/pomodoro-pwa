// Only count complete focus blocks. A break is needed between blocks.
function planSession(minutes) {
  let blocks = 0;
  let breaks = 0;
  let left = minutes;
  while (left >= 25) {
    const pause = blocks === 0 ? 0 : blocks % 4 === 0 ? 15 : 5;
    if (left < pause + 25) break;
    blocks++;
    breaks += pause;
    left -= pause + 25;
  }
  return { blocks, focus: blocks * 25, breaks, left };
}

const available = document.getElementById('available');
function updatePlan() {
  const minutes = available.valueAsNumber;
  document.getElementById('budget').textContent = minutes + ' min';
  for (const [key, value] of Object.entries(planSession(minutes))) {
    document.getElementById(key).textContent = String(value);
  }
}
available.addEventListener('input', updatePlan);
window.addEventListener('pageshow', updatePlan);
updatePlan();
