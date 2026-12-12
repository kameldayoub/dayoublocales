document.addEventListener('DOMContentLoaded', () => {
  const acceso = document.getElementById('accesoBox');
  const contenido = document.getElementById('contenido');
  const inputClave = document.getElementById('clave');
  const errorAcceso = document.getElementById('errorAcceso');
  const resultado = document.getElementById('resultado');
  const CLAVE = 'claveContratos';

  const clave = () => sessionStorage.getItem(CLAVE) || '';

  function mostrarAcceso(mensajeError) {
    sessionStorage.removeItem(CLAVE);
    contenido.hidden = true;
    acceso.hidden = false;
    errorAcceso.hidden = !mensajeError;
    errorAcceso.textContent = mensajeError || '';
  }

  function mostrarContenido() {
    acceso.hidden = true;
    contenido.hidden = false;
    pintarEstados();
  }

  async function pedir(url) {
    const respuesta = await fetch(url, { headers: { 'x-admin-key': clave() } });
    const data = await respuesta.json().catch(() => ({}));
    if (respuesta.status === 401) {
      mostrarAcceso('Clave incorrecta.');
      throw new Error('Clave incorrecta.');
    }
    if (!respuesta.ok) throw new Error(data.error || 'No se pudo consultar.');
    return data;
  }

  // Colorea cada unidad según su contrato vigente
  function pintarEstados() {
    document.querySelectorAll('.local-opcion:not(:disabled)').forEach(async (boton) => {
      if (boton.dataset.estado === 'mantenimiento') return;
      try {
        const data = await pedir(`/api/contratos/local/${encodeURIComponent(boton.dataset.local)}`);
        boton.dataset.estado = data.estado === 'ocupado' ? 'ocupado' : 'disponible';
      } catch (error) {
        console.error(error);
      }
    });
  }

  // --- Acceso con clave ---
  async function ingresar() {
    sessionStorage.setItem(CLAVE, inputClave.value);
    inputClave.value = '';
    try {
      await pedir('/api/contratos/verificar');
      mostrarContenido();
    } catch (error) {
      if (error.message !== 'Clave incorrecta.') mostrarAcceso(error.message);
    }
  }

  document.getElementById('btnAcceso').addEventListener('click', ingresar);
  inputClave.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') ingresar();
  });

  if (clave()) mostrarContenido();
  else mostrarAcceso('');

  // --- Helpers para armar el resultado sin insertar HTML ---
  function el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  function fecha(iso) {
    if (!iso) return '-';
    const [anio, mes, dia] = String(iso).slice(0, 10).split('-');
    return `${dia}/${mes}/${anio}`;
  }

  function tarjeta(titulo, filas, urlPdf) {
    const card = el('article', 'contrato-card');
    card.appendChild(el('h3', '', titulo));
    const lista = el('dl', 'contrato-datos');
    filas.forEach(([nombre, valor]) => {
      lista.appendChild(el('dt', '', nombre));
      lista.appendChild(el('dd', '', valor || '-'));
    });
    card.appendChild(lista);
    if (urlPdf) {
      const enlace = el('a', 'btn-pdf', 'Ver PDF');
      enlace.href = urlPdf;
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      card.appendChild(enlace);
    } else {
      card.appendChild(el('p', 'sin-datos', 'No se pudo generar el link del PDF.'));
    }
    return card;
  }

  function nombreCompleto(c) {
    return `${c.apellido} ${c.nombre}`.toUpperCase();
  }

  function dibujar(data) {
    resultado.replaceChildren();

    if (data.estado === 'libre') {
      resultado.appendChild(el('span', 'estado-badge libre', 'Libre'));
      resultado.appendChild(el('p', 'sin-datos', `${data.local} no tiene un comodato vigente.`));
      return;
    }

    const c = data.comodato;
    resultado.appendChild(el('span', 'estado-badge ocupado', 'Ocupado'));
    resultado.appendChild(tarjeta('Comodato', [
      ['Comodatario', nombreCompleto(c)],
      ['CUIT', c.cuit],
      ['Inicio', fecha(c.fecha_inicio)],
      ['Vencimiento', fecha(c.fecha_fin)],
      ['Plazo', c.plazo_meses],
      ['Generado el', fecha(c.created_at)]
    ], c.pdf_url));

    if (data.desalojo) {
      const d = data.desalojo;
      resultado.appendChild(tarjeta('Comodato de desocupación', [
        ['Comodatario', nombreCompleto(d)],
        ['CUIT', d.cuit],
        ['Generado el', fecha(d.created_at)]
      ], d.pdf_url));
    } else {
      resultado.appendChild(el('p', 'sin-datos', 'Todavía no hay un comodato de desocupación cargado para este local.'));
    }
  }

  // --- Al elegir un local en el plano ---
  document.addEventListener('local-seleccionado', async (e) => {
    resultado.replaceChildren(el('p', 'sin-datos', 'Consultando...'));
    try {
      dibujar(await pedir(`/api/contratos/local/${encodeURIComponent(e.detail.local)}`));
    } catch (error) {
      if (error.message !== 'Clave incorrecta.') {
        resultado.replaceChildren(el('p', 'error-local', error.message));
      }
    }
  });
});
