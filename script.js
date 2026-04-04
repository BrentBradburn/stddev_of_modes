const modesContainer = document.getElementById('modesContainer');
const addModeButton = document.getElementById('addModeButton');
const generateButton = document.getElementById('generateButton');
const resetButton = document.getElementById('resetButton');
const histogramCanvas = document.getElementById('histogramCanvas');
const ctx = histogramCanvas.getContext('2d');

const statCount = document.getElementById('statCount');
const statMean = document.getElementById('statMean');
const statMedian = document.getElementById('statMedian');
const statMode = document.getElementById('statMode');
const statStd = document.getElementById('statStd');

let modes = [];
let highlightedModeIndex = null;

const colorPalette = ['#38bdf8', '#f472b6', '#a78bfa', '#34d399', '#fb7185'];

function normalize(value, min, max) {
  return (value - min) / (max - min);
}

function sampleGaussian(mean, variance) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z0 * Math.sqrt(variance);
}

function computeStatistics(data) {
  if (data.length === 0) {
    return { mean: 0, median: 0, mode: [], std: 0 };
  }

  const sorted = [...data].sort((a, b) => a - b);
  const mean = data.reduce((sum, value) => sum + value, 0) / data.length;
  const median = sorted.length % 2 === 1
    ? sorted[(sorted.length - 1) / 2]
    : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;

  const counts = new Map();
  sorted.forEach(value => {
    const rounded = Math.round(value * 10) / 10;
    counts.set(rounded, (counts.get(rounded) || 0) + 1);
  });

  let maxCount = 0;
  for (const count of counts.values()) {
    if (count > maxCount) maxCount = count;
  }

  const mode = [...counts.entries()]
    .filter(([, count]) => count === maxCount)
    .map(([value]) => value);

  const variance = data.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / data.length;
  const std = Math.sqrt(variance);
  return { mean, median, mode, std };
}

function buildModeCard(mode, index) {
  const card = document.createElement('div');
  card.className = 'mode-card';
  card.dataset.index = index;
  card.style.borderColor = 'rgba(148, 163, 184, 0.12)';

  card.addEventListener('mouseenter', () => {
    highlightedModeIndex = index;
    renderHistogram(lastData);
    card.classList.add('active');
  });

  card.addEventListener('mouseleave', () => {
    highlightedModeIndex = null;
    renderHistogram(lastData);
    card.classList.remove('active');
  });

  const title = document.createElement('h3');
  title.innerHTML = `Mode ${index + 1} <button class="mode-action" type="button">Remove</button>`;
  card.appendChild(title);

  const removeButton = title.querySelector('button');
  removeButton.addEventListener('click', () => {
    modes.splice(index, 1);
    refreshModeCards();
  });

  const controls = document.createElement('div');
  controls.className = 'mode-controls';

  controls.appendChild(createInput('Quantity', 'quantity', mode.quantity, 5, 200, 1, index));
  controls.appendChild(createInput('Mean', 'mean', mode.mean, -40, 40, 0.5, index));
  controls.appendChild(createInput('Variance', 'variance', mode.variance, 0.1, 80, 0.1, index));

  card.appendChild(controls);
  return card;
}

function createInput(labelText, field, value, min, max, step, index) {
  const wrapper = document.createElement('label');
  wrapper.innerHTML = `<span>${labelText}</span>`;

  const input = document.createElement('input');
  input.type = field === 'quantity' ? 'number' : 'range';
  input.name = field;
  input.value = value;
  input.min = min;
  input.max = max;
  input.step = step;

  if (field === 'quantity') {
    input.style.width = '100%';
  }

  input.addEventListener('input', () => {
    const newValue = field === 'quantity' ? Number(input.value) : Number(input.value);
    modes[index][field] = newValue;
    if (field !== 'quantity') {
      wrapper.querySelector('span').textContent = `${labelText}: ${newValue}`;
    }
  });

  if (field !== 'quantity') {
    wrapper.querySelector('span').textContent = `${labelText}: ${value}`;
  }

  wrapper.appendChild(input);
  return wrapper;
}

function refreshModeCards() {
  modesContainer.innerHTML = '';
  modes.forEach((mode, index) => {
    modesContainer.appendChild(buildModeCard(mode, index));
  });
}

function addMode(mode = null) {
  const randomMode = mode || {
    quantity: Math.floor(Math.random() * 80) + 20,
    mean: Math.round((Math.random() * 80 - 40) * 10) / 10,
    variance: Math.round((Math.random() * 40 + 5) * 10) / 10,
  };
  modes.push(randomMode);
  refreshModeCards();
}

function resetModes() {
  modes = [
    { quantity: 24, mean: -12, variance: 10 },
    { quantity: 36, mean: 8, variance: 6 },
  ];
  refreshModeCards();
  renderHistogram([]);
  updateStats([], true);
}

let lastData = [];

function generateData() {
  const data = [];
  modes.forEach(mode => {
    for (let i = 0; i < mode.quantity; i += 1) {
      data.push(sampleGaussian(mode.mean, mode.variance));
    }
  });

  lastData = data;
  const stats = computeStatistics(data);
  updateStats(data);
  renderHistogram(data);
}

function updateStats(data, reset = false) {
  statCount.textContent = reset ? '0' : data.length;
  const stats = reset ? { mean: 0, median: 0, mode: [], std: 0 } : computeStatistics(data);
  statMean.textContent = reset ? '0' : stats.mean.toFixed(2);
  statMedian.textContent = reset ? '0' : stats.median.toFixed(2);
  statMode.textContent = reset ? '—' : stats.mode.join(', ');
  statStd.textContent = reset ? '0' : stats.std.toFixed(2);
}

function renderHistogram(data) {
  const width = histogramCanvas.width;
  const height = histogramCanvas.height;
  ctx.clearRect(0, 0, width, height);

  if (data.length === 0) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.font = '18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Generate the dataset to see the histogram', width / 2, height / 2);
    return;
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const binCount = 32;
  const binWidth = (max - min) / binCount;
  const bins = new Array(binCount).fill(0);

  data.forEach(value => {
    const index = Math.min(Math.floor((value - min) / binWidth), binCount - 1);
    bins[index] += 1;
  });

  const maxBin = Math.max(...bins);
  const margin = 48;
  const graphWidth = width - margin * 2;
  const graphHeight = height - margin * 2;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.fillRect(margin, margin, graphWidth, graphHeight);

  bins.forEach((count, index) => {
    const x = margin + (index * graphWidth) / binCount;
    const barHeight = maxBin ? (count / maxBin) * (graphHeight - 16) : 0;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.fillRect(x + 2, margin + graphHeight - barHeight, graphWidth / binCount - 4, barHeight);
  });

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i += 1) {
    const y = margin + (graphHeight * i) / 5;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + graphWidth, y);
    ctx.stroke();
  }

  const activeIndex = highlightedModeIndex;
  modes.forEach((mode, index) => {
    const color = colorPalette[index % colorPalette.length];
    const x = margin + graphWidth * normalize(mode.mean, min, max);
    const alpha = activeIndex === null ? 0.5 : activeIndex === index ? 1 : 0.2;

    ctx.strokeStyle = hexToRgba(color, alpha);
    ctx.lineWidth = activeIndex === index ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(x, margin);
    ctx.lineTo(x, margin + graphHeight);
    ctx.stroke();

    ctx.fillStyle = hexToRgba(color, 0.85);
    ctx.font = '16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`μ=${mode.mean}`, x, margin + 18);
  });
}

function hexToRgba(hex, alpha = 1) {
  const sanitized = hex.replace('#', '');
  const bigint = parseInt(sanitized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

addModeButton.addEventListener('click', () => addMode());
generateButton.addEventListener('click', generateData);
resetButton.addEventListener('click', resetModes);

resetModes();
