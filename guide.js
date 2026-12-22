const minutes = document.getElementById('minutes');
const result = document.getElementById('result');
const format = result.textContent;
function calculateBreak() {
  const values = [minutes.valueAsNumber, minutes.valueAsNumber / 5];
  result.value = format.replace(/\d+/g, () => values.shift());
}
minutes.addEventListener('input', calculateBreak);
calculateBreak();
window.addEventListener('pageshow', calculateBreak);
