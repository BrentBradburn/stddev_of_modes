const modesContainer = document.getElementById('modesContainer');
const addModeButton = document.getElementById('addModeButton');
const generateButton = document.getElementById('generateButton');
const randomizeButton = document.getElementById('randomizeButton');
const histogramCanvas = document.getElementById('histogramCanvas');
const ctx = histogramCanvas.getContext('2d');

const statCount = document.getElementById('statCount');
const statMean = document.getElementById('statMean');
const statMedian = document.getElementById('statMedian');
const statStd = document.getElementById('statStd');
const modeLegend = document.getElementById('modeLegend');
const scaleSlider = document.getElementById('scaleSlider');
const scaleValue = document.getElementById('scaleValue');

let modes = [];
let highlightedModeIndex = null;
let quantityScale = 1;

const quantityOptions = [0, 1, 2, 4, 8, 16, 32, 64, 128, 256];
const scaleOptions = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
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
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  return { mean, median, mode, std, min, max };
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
  wrapper.innerHTML = `<span>${labelText}: ${value}</span>`;

  const input = document.createElement('input');
  input.name = field;
  input.step = step;

  if (field === 'quantity') {
    input.type = 'range';
    input.min = 0;
    input.max = quantityOptions.length - 1;
    input.value = quantityOptions.indexOf(value);
    input.addEventListener('input', () => {
      const newValue = quantityOptions[Number(input.value)];
      modes[index][field] = newValue;
      wrapper.querySelector('span').textContent = `${labelText}: ${newValue}`;
    });
  } else {
    input.type = 'range';
    input.value = value;
    input.min = min;
    input.max = max;
    input.addEventListener('input', () => {
      const newValue = Number(input.value);
      modes[index][field] = newValue;
      wrapper.querySelector('span').textContent = `${labelText}: ${newValue}`;
    });
    wrapper.querySelector('span').textContent = `${labelText}: ${value}`;
  }

  input.style.width = '100%';
  wrapper.appendChild(input);
  return wrapper;
}

function refreshModeCards() {
  modesContainer.innerHTML = '';
  modes.forEach((mode, index) => {
    modesContainer.appendChild(buildModeCard(mode, index));
  });
  updateLegend();
}

function getScaledQuantity(mode) {
  return mode.quantity * quantityScale;
}

function updateLegend() {
  modeLegend.innerHTML = '';
  modes.forEach((mode, index) => {
    const actualQuantity = getScaledQuantity(mode);
    const quantityText = quantityScale === 1
      ? `${actualQuantity} samples`
      : `${actualQuantity} samples (${mode.quantity}×${quantityScale})`;

    const chip = document.createElement('div');
    chip.className = 'mode-chip';
    chip.innerHTML = `
      <span class="mode-chip-swatch" style="background: ${colorPalette[index % colorPalette.length]};"></span>
      <span>Mode ${index + 1}: ${quantityText}, μ=${mode.mean}, σ²=${mode.variance}</span>
    `;
    modeLegend.appendChild(chip);
  });
}

function addMode(mode = null) {
  const randomMode = mode || {
    quantity: quantityOptions[Math.floor(Math.random() * (quantityOptions.length - 1)) + 1],
    mean: Math.round((Math.random() * 80 - 40) * 10) / 10,
    variance: Math.round((Math.random() * 40 + 5) * 10) / 10,
  };
  modes.push(randomMode);
  refreshModeCards();
}

function randomizeModes() {
  modes = modes.map(mode => ({
    ...mode,
    quantity: quantityOptions[Math.floor(Math.random() * quantityOptions.length)],
    mean: Math.round((Math.random() * 80 - 40) * 10) / 10,
    variance: Math.round((Math.random() * 40 + 5) * 10) / 10,
  }));
  refreshModeCards();
  generateData();
}

scaleSlider.addEventListener('input', () => {
  quantityScale = scaleOptions[Number(scaleSlider.value)];
  scaleValue.textContent = quantityScale;
  refreshModeCards();
  if (lastData.combined.length) {
    generateData();
  }
});

function resetModes() {
  modes = [
    { quantity: 16, mean: -12, variance: 10 },
    { quantity: 32, mean: 8, variance: 6 },
  ];
  quantityScale = 1;
  scaleSlider.value = 0;
  scaleValue.textContent = quantityScale;
  refreshModeCards();
  lastData = { combined: [], modeData: [] };
  renderHistogram(lastData);
  updateStats([], true);
}

let lastData = { combined: [], modeData: [] };
let lastStats = null;

function generateData() {
  const combined = [];
  const modeData = modes.map(mode => {
    const modeSamples = [];
    const actualQuantity = getScaledQuantity(mode);
    for (let i = 0; i < actualQuantity; i += 1) {
      const sample = sampleGaussian(mode.mean, mode.variance);
      combined.push(sample);
      modeSamples.push(sample);
    }
    return modeSamples;
  });

  const stats = computeStatistics(combined);
  lastData = { combined, modeData };
  lastStats = stats;
  updateStats(combined, false, stats);
  renderHistogram(lastData, stats);
}

function updateStats(data, reset = false, stats = null) {
  statCount.textContent = reset ? '0' : data.length;
  const normalizedStats = reset ? { mean: 0, median: 0, std: 0 } : (stats || computeStatistics(data));
  statMean.textContent = reset ? '0' : normalizedStats.mean.toFixed(2);
  statMedian.textContent = reset ? '0' : normalizedStats.median.toFixed(2);
  statStd.textContent = reset ? '0' : normalizedStats.std.toFixed(2);
}

function renderHistogram(data, stats = lastStats) {
  const width = histogramCanvas.width;
  const height = histogramCanvas.height;
  ctx.clearRect(0, 0, width, height);

  const combined = (data && data.combined) || [];
  const modeData = (data && data.modeData) || [];

  if (combined.length === 0) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.font = '18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Generate the dataset to see the histogram', width / 2, height / 2);
    return;
  }

  const normalizedStats = stats || computeStatistics(combined);
  const min = normalizedStats.min;
  const max = normalizedStats.max;
  const binCount = 32;
  const binWidth = (max - min) / binCount;
  const modeBins = Array.from({ length: binCount }, () => Array(modes.length).fill(0));

  modeData.forEach((modeSamples, modeIndex) => {
    modeSamples.forEach(value => {
      const index = Math.min(Math.floor((value - min) / binWidth), binCount - 1);
      modeBins[index][modeIndex] += 1;
    });
  });

  const totalBins = modeBins.map(bin => bin.reduce((sum, count) => sum + count, 0));
  const maxBin = Math.max(...totalBins);
  const margin = 48;
  const graphWidth = width - margin * 2;
  const graphHeight = height - margin * 2;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.fillRect(margin, margin, graphWidth, graphHeight);

  totalBins.forEach((total, binIndex) => {
    const x = margin + (binIndex * graphWidth) / binCount;
    let y = margin + graphHeight;
    modeBins[binIndex].forEach((count, modeIndex) => {
      if (count === 0) return;
      const segmentHeight = maxBin ? (count / maxBin) * (graphHeight - 16) : 0;
      const color = colorPalette[modeIndex % colorPalette.length];
      const alpha = highlightedModeIndex === null || highlightedModeIndex === modeIndex ? 0.9 : 0.25;
      y -= segmentHeight;
      ctx.fillStyle = hexToRgba(color, alpha);
      ctx.fillRect(x + 2, y, graphWidth / binCount - 4, segmentHeight);
    });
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

  const normalColor = '#fcd34d';
  if (normalizedStats.std > 0) {
    const intervalAlpha = highlightedModeIndex === null ? 0.08 : 0.04;
    const segmentWidths = [1, 2, 3];
    segmentWidths.forEach((k, idx) => {
      const left = normalizedStats.mean - k * normalizedStats.std;
      const right = normalizedStats.mean + k * normalizedStats.std;
      const leftX = margin + graphWidth * normalize(left, min, max);
      const rightX = margin + graphWidth * normalize(right, min, max);
      if (rightX >= margin && leftX <= margin + graphWidth) {
        ctx.fillStyle = `rgba(252, 211, 77, ${0.04 + idx * 0.02})`;
        ctx.fillRect(Math.max(leftX, margin), margin, Math.max(0, Math.min(rightX, margin + graphWidth) - Math.max(leftX, margin)), graphHeight);
      }
    });

    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.55)';
    ctx.lineWidth = 2;
    [1, 2, 3].forEach(k => {
      const x = margin + graphWidth * normalize(normalizedStats.mean + k * normalizedStats.std, min, max);
      if (x >= margin && x <= margin + graphWidth) {
        ctx.beginPath();
        ctx.moveTo(x, margin);
        ctx.lineTo(x, margin + graphHeight);
        ctx.stroke();
      }
      const xNeg = margin + graphWidth * normalize(normalizedStats.mean - k * normalizedStats.std, min, max);
      if (xNeg >= margin && xNeg <= margin + graphWidth) {
        ctx.beginPath();
        ctx.moveTo(xNeg, margin);
        ctx.lineTo(xNeg, margin + graphHeight);
        ctx.stroke();
      }
    });
    ctx.restore();

    ctx.beginPath();
    for (let i = 0; i <= 200; i += 1) {
      const t = i / 200;
      const xValue = min + t * (max - min);
      const pdf = (1 / (Math.sqrt(2 * Math.PI) * normalizedStats.std)) * Math.exp(-0.5 * Math.pow((xValue - normalizedStats.mean) / normalizedStats.std, 2));
      const expectedCount = pdf * combined.length * binWidth;
      const y = margin + graphHeight - (expectedCount / maxBin) * (graphHeight - 16);
      const xPosition = margin + t * graphWidth;
      if (i === 0) {
        ctx.moveTo(xPosition, y);
      } else {
        ctx.lineTo(xPosition, y);
      }
    }
    ctx.strokeStyle = normalColor;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const activeIndex = highlightedModeIndex;
  modes.forEach((mode, index) => {
    const color = colorPalette[index % colorPalette.length];
    const x = margin + graphWidth * normalize(mode.mean, min, max);
    const alpha = activeIndex === null ? 0.4 : activeIndex === index ? 0.9 : 0.12;

    ctx.strokeStyle = hexToRgba(color, alpha);
    ctx.lineWidth = activeIndex === index ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, margin);
    ctx.lineTo(x, margin + graphHeight);
    ctx.stroke();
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
randomizeButton.addEventListener('click', randomizeModes);

resetModes();
