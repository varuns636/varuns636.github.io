// Live Bengaluru clock. Uses the Asia/Kolkata time zone, so it is correct
// whatever time zone the visitor's computer is set to.
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export function initClock(): void {
  const els = document.querySelectorAll<HTMLTimeElement>('[data-clock]');
  const tick = () => {
    const now = new Date();
    const text = fmt.format(now);
    els.forEach((el) => {
      el.textContent = text;
      el.dateTime = now.toISOString();
    });
  };
  tick();
  setInterval(tick, 1000);
}
