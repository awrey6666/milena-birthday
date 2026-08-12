/**
 * Countdown — birthday target + tick motion
 */
(() => {
  "use strict";

  const root = document.getElementById("countdown");
  if (!root) return;

  const TARGET = new Date("2026-09-20T20:00:00+04:00").getTime();
  const nodes = {
    days: root.querySelector('[data-unit="days"]'),
    hours: root.querySelector('[data-unit="hours"]'),
    minutes: root.querySelector('[data-unit="minutes"]'),
    seconds: root.querySelector('[data-unit="seconds"]'),
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let prev = "";

  const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

  function pulse(el) {
    if (reduce || !el) return;
    el.classList.remove("is-tick");
    void el.offsetWidth;
    el.classList.add("is-tick");
  }

  function tick() {
    const diff = Math.max(0, TARGET - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    const next = `${days}-${hours}-${minutes}-${seconds}`;

    if (nodes.days) nodes.days.textContent = pad(days);
    if (nodes.hours) nodes.hours.textContent = pad(hours);
    if (nodes.minutes) nodes.minutes.textContent = pad(minutes);
    if (nodes.seconds) nodes.seconds.textContent = pad(seconds);

    if (prev && prev !== next) {
      const [pd, ph, pm, ps] = prev.split("-").map(Number);
      if (ps !== seconds) pulse(nodes.seconds);
      if (pm !== minutes) pulse(nodes.minutes);
      if (ph !== hours) pulse(nodes.hours);
      if (pd !== days) pulse(nodes.days);
    }
    prev = next;
  }

  tick();
  window.setInterval(tick, 1000);
})();
