import { createScene } from './scene.js';
import { setupAudio } from './audio.js';

const $ = id => document.getElementById(id);
try {
  const app = createScene($('scene'));
  const audio = setupAudio($('music'), $('volume'));
  $('load').value = 100;
  requestAnimationFrame(() => {
    $('load').hidden = true; $('status').textContent = 'Композиция готова'; $('start').hidden = false;
  });
  $('start').onclick = () => {
    app.play();
    const active = app.toggleAwakening();
    $('awakening').setAttribute('aria-pressed', String(active));
    $('awakening').textContent = active ? 'Вернуться к цветку' : 'PRIME AWAKENING';
    document.body.classList.toggle('awakening-active', active);
    $('intro').classList.add('gone');
    $('ui').hidden = false;
    audio.start().catch(error => {
      console.warn('Автозапуск звука заблокирован браузером:', error);
      $('music').textContent = 'Нажмите, чтобы включить музыку';
    });
  };
  $('replay').onclick = () => app.replay();
  $('home').onclick = () => app.reset();
  $('awakening').onclick = () => {
    const active = app.toggleAwakening();
    $('awakening').setAttribute('aria-pressed', String(active));
    $('awakening').textContent = active ? 'Вернуться к цветку' : 'PRIME AWAKENING';
    document.body.classList.toggle('awakening-active', active);
  };
  import.meta.hot?.dispose(() => app.dispose());
} catch (e) {
  console.error(e);
  $('load').hidden = true;
  $('status').textContent = 'Не удалось запустить 3D-сцену. Включите WebGL или откройте страницу в другом браузере.';
}
