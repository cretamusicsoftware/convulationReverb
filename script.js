const ctx = new AudioContext();
const audio = document.getElementById("player");

const source = ctx.createMediaElementSource(audio);
const convolver = ctx.createConvolver();

const dryGain = ctx.createGain();
const wetGain = ctx.createGain();

// Routing
source.connect(dryGain).connect(ctx.destination);
source.connect(convolver).connect(wetGain).connect(ctx.destination);

// Controls
const dry = document.getElementById("dry");
const wet = document.getElementById("wet");
const size = document.getElementById("size");
const decay = document.getElementById("decay");
const irSelect = document.getElementById("irSelect");

dryGain.gain.value = dry.value;
wetGain.gain.value = wet.value;

// Load impulse response
async function loadIR(type) {
  const res = await fetch(`${type}.wav`);
  const buf = await res.arrayBuffer();
  let irBuffer = await ctx.decodeAudioData(buf);

  // Size & decay shaping
  const length = irBuffer.length;
  const rate = irBuffer.sampleRate;
  const newLength = length * size.value;
  const newBuffer = ctx.createBuffer(2, newLength, rate);

  for (let c = 0; c < 2; c++) {
    const src = irBuffer.getChannelData(c);
    const dst = newBuffer.getChannelData(c);

    for (let i = 0; i < newLength; i++) {
      const srcIndex = Math.floor(i / size.value);
      if (srcIndex < src.length) {
        dst[i] = src[srcIndex] * Math.exp(-i / (rate * decay.value));
      }
    }
  }

  convolver.buffer = newBuffer;
}

// Events
dry.oninput = () => dryGain.gain.value = dry.value;
wet.oninput = () => wetGain.gain.value = wet.value;

size.oninput = () => loadIR(irSelect.value);
decay.oninput = () => loadIR(irSelect.value);

irSelect.onchange = () => loadIR(irSelect.value);

// Resume context
audio.onplay = () => ctx.resume();

// Initial load
loadIR("room");
