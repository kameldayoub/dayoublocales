document.addEventListener('DOMContentLoaded', () => {
  const formulario = document.getElementById('formDesalojo');
  const tarjetasLocal = document.querySelectorAll('.local-card');
  const inputLocal = document.getElementById('local');
  const errorLocal = document.getElementById('errorLocal');
  const errorGeneral = document.getElementById('errorGeneral');

  // 1. Selección de local en la cinta horizontal
  tarjetasLocal.forEach((tarjeta) => {
    tarjeta.addEventListener('click', () => {
      tarjetasLocal.forEach((btn) => btn.classList.remove('seleccionado'));
      tarjeta.classList.add('seleccionado');
      inputLocal.value = tarjeta.dataset.local;
      errorLocal.hidden = true;
    });
  });

  // 2. Envío al servidor (/api/desalojo/generar) y descarga del PDF
  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorGeneral.hidden = true;
    errorGeneral.textContent = '';

    if (!inputLocal.value) {
      errorLocal.hidden = false;
      document.querySelector('.seccionLocales').scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
      return;
    }

    if (!formulario.checkValidity()) {
      formulario.reportValidity();
      return;
    }

    const generoSeleccionado = document.querySelector('input[name="genero"]:checked');
    const botonSubmit = formulario.querySelector('button[type="submit"]');

    const datosDesalojo = {
      local: inputLocal.value,
      nombre: document.getElementById('nombre').value.trim(),
      apellido: document.getElementById('apellido').value.trim(),
      cuit: document.getElementById('cuit').value.trim(),
      calle_comodatario: document.getElementById('calle_comodatario').value.trim(),
      numero_comodatario: document.getElementById('numero_comodatario').value.trim(),
      ciudad_comodatario: document.getElementById('ciudad_comodatario').value.trim(),
      genero: generoSeleccionado ? generoSeleccionado.value : '',
      calle_inmueble: document.getElementById('calle_inmueble').value.trim(),
      numero_inmueble: document.getElementById('numero_inmueble').value.trim()
    };

    const textoOriginal = botonSubmit.textContent;
    botonSubmit.disabled = true;
    botonSubmit.textContent = 'Generando PDF...';

    try {
      const respuesta = await fetch('/api/desalojo/generar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(datosDesalojo)
      });

      if (!respuesta.ok) {
        const errorData = await respuesta.json().catch(() => ({}));
        throw new Error(errorData.error || 'No se pudo generar el PDF de desocupación.');
      }

      const disposicion = respuesta.headers.get('Content-Disposition') || '';
      const matchNombre = disposicion.match(/filename="(.+)"/);
      const nombreArchivo = matchNombre ? matchNombre[1] : 'Comodato_Desocupacion.pdf';

      const blob = await respuesta.blob();
      const urlDescarga = window.URL.createObjectURL(blob);

      const enlace = document.createElement('a');
      enlace.href = urlDescarga;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

      window.URL.revokeObjectURL(urlDescarga);
    } catch (error) {
      errorGeneral.textContent = error.message;
      errorGeneral.hidden = false;
    } finally {
      botonSubmit.disabled = false;
      botonSubmit.textContent = textoOriginal;
    }
  });
});