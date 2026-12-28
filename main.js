import '../styles/main.css';
import { createScene } from './scene.js';
import { setupAudio } from './audio.js';

const $ = id => document.getElementById(id);
try {
  const app = createScene($('scene'));
  setupAudio($('music'), $('volume'));
  $('load').value = 100;
  requestAnimationFrame(() => {
    $('load').hidden = true; $('status').textContent = 'Композиция готова'; $('start').hidden = false;
  });
  $('start').onclick = () => { app.play(); $('intro').classList.add('gone'); $('ui').hidden = false; };
  $('replay').onclick = () => app.replay();
  $('home').onclick = () => app.reset();
  import.meta.hot?.dispose(() => app.dispose());
} catch (e) {
  console.error(e);
  $('load').hidden = true;
  $('status').textContent = 'Не удалось запустить 3D-сцену. Включите WebGL или откройте страницу в другом браузере.';
}
