// Plano de locales compartido: pestañas de plantas + selección de local.
// Al elegir un local avisa con el evento "local-seleccionado" (detail.local).
(function () {
  const tabs = document.querySelectorAll('.tab-piso');
  const planos = document.querySelectorAll('.plano-botones');
  const botones = document.querySelectorAll('.local-opcion');
  const inputLocal = document.getElementById('local');
  const texto = document.getElementById('textoLocalSeleccionado');
  const errorLocal = document.getElementById('errorLocal');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const activa = t === tab;
        t.classList.toggle('activo', activa);
        t.setAttribute('aria-selected', String(activa));
      });
      planos.forEach((p) => {
        p.hidden = p.dataset.piso !== tab.dataset.piso;
      });
    });
  });

  botones.forEach((boton) => {
    boton.addEventListener('click', () => {
      botones.forEach((b) => {
        b.classList.remove('activo');
        b.setAttribute('aria-checked', 'false');
      });
      boton.classList.add('activo');
      boton.setAttribute('aria-checked', 'true');

      const local = boton.dataset.local;
      if (inputLocal) inputLocal.value = local;
      if (texto) texto.textContent = local;
      if (errorLocal) errorLocal.hidden = true;

      document.dispatchEvent(new CustomEvent('local-seleccionado', { detail: { local } }));
    });
  });

  // Permite limpiar la selección desde otros scripts
  window.limpiarSeleccionLocal = function () {
    botones.forEach((b) => {
      b.classList.remove('activo');
      b.setAttribute('aria-checked', 'false');
    });
    if (inputLocal) inputLocal.value = '';
    if (texto) texto.textContent = 'Ninguno';
  };
})();
