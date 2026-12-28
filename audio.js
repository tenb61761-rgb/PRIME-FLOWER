export async function setupAudio(button, slider) {
  const base = import.meta.env?.BASE_URL ?? './';
  const url = `${base}assets/music/ambient.mp3`;
  const off = () => { button.disabled = slider.disabled = true; button.textContent = 'Музыка не найдена'; };
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok || !res.headers.get('content-type')?.startsWith('audio')) return off();
  } catch { return off(); }
  const audio = new Audio(url);
  audio.loop = true; audio.preload = 'none'; audio.volume = +slider.value;
  const sync = () => {
    button.textContent = audio.paused ? 'Включить музыку' : 'Выключить музыку';
    button.setAttribute('aria-pressed', String(!audio.paused));
  };
  audio.onplay = audio.onpause = sync;
  audio.onerror = off;
  button.onclick = () => audio.paused ? audio.play().catch(sync) : audio.pause();
  slider.oninput = () => { audio.volume = +slider.value; };
  sync();
}
