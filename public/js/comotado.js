const opcionesLocales = document.querySelectorAll('.local-opcion');
const inputLocal = document.getElementById('local');
const textoSeleccionado = document.getElementById('textoLocalSeleccionado');
const errorLocal = document.getElementById('errorLocal');
const formulario = document.querySelector('main form');

function seleccionarLocal(opcion) {
  opcionesLocales.forEach((item) => {
    item.classList.remove('activo');
    item.setAttribute('aria-checked', 'false');
  });

  opcion.classList.add('activo');
  opcion.setAttribute('aria-checked', 'true');

  const nombreLocal = opcion.dataset.local;
  inputLocal.value = nombreLocal;
  textoSeleccionado.textContent = nombreLocal;
  errorLocal.hidden = true;
}

opcionesLocales.forEach((opcion) => {
  opcion.addEventListener('click', () => seleccionarLocal(opcion));

  // Permite seleccionar también con Enter o Barra Espaciadora
  opcion.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      seleccionarLocal(opcion);
    }
  });
});

// Evita enviar el formulario si no se eligió un local
formulario.addEventListener('submit', (e) => {
  if (!inputLocal.value) {
    e.preventDefault();
    errorLocal.hidden = false;
    document.querySelector('.seccionLocales').scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });
  }
});