document.addEventListener('DOMContentLoaded', () => {
  const formulario = document.getElementById('formContacto');
  const inputLocal = document.getElementById('local');
  const errorLocal = document.getElementById('errorLocal');
  const mensaje = document.getElementById('mensajeForm');

  function mostrarMensaje(texto, ok) {
    mensaje.textContent = texto;
    mensaje.className = ok ? 'mensaje-ok' : 'error-local';
    mensaje.hidden = false;
    mensaje.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    mensaje.hidden = true;

    if (!inputLocal.value) {
      errorLocal.hidden = false;
      document.querySelector('.seccionLocales').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!formulario.checkValidity()) {
      formulario.reportValidity();
      return;
    }

    const valor = (id) => document.getElementById(id).value.trim();
    const marcado = (nombre) => {
      const radio = document.querySelector(`input[name="${nombre}"]:checked`);
      return radio ? radio.value : '';
    };

    const datos = {
      local: inputLocal.value,
      mascota: marcado('mascota'),
      convivencia: marcado('convivencia'),
      nombre: valor('nombre'),
      apellido: valor('apellido'),
      dni: valor('dni'),
      cuil: valor('cuil'),
      contacto: valor('contacto'),
      mensaje: valor('mensaje'),
      web: valor('web')
    };

    const boton = formulario.querySelector('button[type="submit"]');
    const textoOriginal = boton.textContent;
    boton.disabled = true;
    boton.textContent = 'Enviando...';

    try {
      const respuesta = await fetch('/api/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      });
      const data = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(data.error || 'No se pudo enviar la consulta.');

      formulario.reset();
      window.limpiarSeleccionLocal();
      mostrarMensaje('¡Listo! Recibimos tu consulta y nos vamos a comunicar con vos.', true);
    } catch (error) {
      mostrarMensaje(error.message, false);
    } finally {
      boton.disabled = false;
      boton.textContent = textoOriginal;
    }
  });
});
