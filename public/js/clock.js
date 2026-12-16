/* MILDEKO — horloge 3D de l'accueil */
(function () {
  'use strict';

  function initClock() {
    const scene = document.getElementById('clockScene');
    const body = document.getElementById('clockBody');
    const ticks = document.getElementById('clockTicks');
    const hourHand = document.getElementById('clockHour');
    const minuteHand = document.getElementById('clockMinute');
    const secondHand = document.getElementById('clockSecond');
    if (!scene || !body || !ticks) return;

    for (let i = 0; i < 60; i += 1) {
      const tick = document.createElement('span');
      tick.className = `clock-tick${i % 5 === 0 ? ' clock-tick--major' : ''}`;
      tick.style.setProperty('--a', `${i * 6}deg`);
      ticks.appendChild(tick);
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function setHand(el, degrees) {
      if (!el) return;
      el.style.transform = `translateX(-50%) rotate(${degrees}deg)`;
    }

    function tick() {
      const now = new Date();
      const ms = now.getMilliseconds();
      const seconds = now.getSeconds() + ms / 1000;
      const minutes = now.getMinutes() + seconds / 60;
      const hours = (now.getHours() % 12) + minutes / 60;
      setHand(hourHand, hours * 30);
      setHand(minuteHand, minutes * 6);
      if (!reduced) setHand(secondHand, seconds * 6);
      else setHand(secondHand, now.getSeconds() * 6);
    }

    tick();
    setInterval(tick, reduced ? 1000 : 100);

    if (!reduced && window.matchMedia('(pointer: fine)').matches) {
      let frame = null;
      scene.addEventListener('pointermove', (event) => {
        const rect = scene.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          body.style.setProperty('--rx', `${(7 - y * 16).toFixed(2)}deg`);
          body.style.setProperty('--ry', `${(-11 + x * 20).toFixed(2)}deg`);
        });
      });
      scene.addEventListener('pointerleave', () => {
        body.style.setProperty('--rx', '7deg');
        body.style.setProperty('--ry', '-11deg');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initClock);
})();
