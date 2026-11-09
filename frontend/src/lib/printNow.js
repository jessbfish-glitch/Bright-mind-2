// Prints synchronously inside the tap handler (iOS Safari drops print() after any await/timer).
export function printNow(bodyClass) {
  if (bodyClass) {
    document.body.classList.add(bodyClass);
    window.addEventListener('afterprint', () => document.body.classList.remove(bodyClass), { once: true });
  }
  window.print();
}
