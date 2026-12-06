document.addEventListener('DOMContentLoaded', () => {
  const formulario = document.querySelector('.main-desalojo form');
  const botonesLocal = document.querySelectorAll('.local-opcion');
  const inputLocal = document.getElementById('local');
  const textoLocalSeleccionado = document.getElementById('textoLocalSeleccionado');
  const errorLocal = document.getElementById('errorLocal');

  // 1. Selección de local en el plano
  botonesLocal.forEach((boton) => {
    boton.addEventListener('click', () => {
      botonesLocal.forEach((btn) => {
        btn.classList.remove('seleccionado', 'activo');
        btn.setAttribute('aria-checked', 'false');
      });

      boton.classList.add('seleccionado', 'activo');
      boton.setAttribute('aria-checked', 'true');

      const localElegido = boton.dataset.local;
      inputLocal.value = localElegido;
      if (textoLocalSeleccionado) {
        textoLocalSeleccionado.textContent = localElegido;
      }
      if (errorLocal) {
        errorLocal.hidden = true;
      }
    });
  });

  // Navegación entre plantas
  const tabsPiso = document.querySelectorAll('.tab-piso');
  const planos = document.querySelectorAll('.plano-botones');

  tabsPiso.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabsPiso.forEach((t) => {
        const activa = t === tab;
        t.classList.toggle('activo', activa);
        t.setAttribute('aria-selected', String(activa));
      });
      planos.forEach((p) => {
        p.hidden = p.dataset.piso !== tab.dataset.piso;
      });
    });
  });

  // 2. Envío al servidor (/api/desalojo/generar) y descarga del PDF
  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!inputLocal.value) {
      if (errorLocal) {
        errorLocal.hidden = false;
      }
      document.querySelector('.seccionLocales')?.scrollIntoView({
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

      if (respuesta.headers.get('X-Guardado') === 'no') {
        alert('El PDF se generó, pero no se pudo guardar en la base de datos. Avisá para revisarlo.');
      }
    } catch (error) {
      alert(error.message);
    } finally {
      botonSubmit.disabled = false;
      botonSubmit.textContent = textoOriginal;
    }
  });
});