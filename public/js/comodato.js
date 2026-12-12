const opcionesLocales = document.querySelectorAll(".local-opcion");
const inputLocal = document.getElementById("local");
const textoSeleccionado = document.getElementById("textoLocalSeleccionado");
const errorLocal = document.getElementById("errorLocal");
const formulario = document.querySelector("main form");

function seleccionarLocal(opcion) {
  opcionesLocales.forEach((item) => {
    item.classList.remove("activo");
    item.setAttribute("aria-checked", "false");
  });

  opcion.classList.add("activo");
  opcion.setAttribute("aria-checked", "true");

  const nombreLocal = opcion.dataset.local;
  inputLocal.value = nombreLocal;
  textoSeleccionado.textContent = nombreLocal;
  errorLocal.hidden = true;
}

opcionesLocales.forEach((opcion) => {
  opcion.addEventListener("click", () => seleccionarLocal(opcion));

  // Permite seleccionar también con Enter o Barra Espaciadora
  opcion.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      seleccionarLocal(opcion);
    }
  });
});

// --- NAVEGACIÓN ENTRE PLANTAS ---
const tabsPiso = document.querySelectorAll(".tab-piso");
const planos = document.querySelectorAll(".plano-botones");

tabsPiso.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabsPiso.forEach((t) => {
      const activa = t === tab;
      t.classList.toggle("activo", activa);
      t.setAttribute("aria-selected", String(activa));
    });
    planos.forEach((p) => {
      p.hidden = p.dataset.piso !== tab.dataset.piso;
    });
  });
});

// Evita enviar el formulario si no se eligió un local
// --- 4. ENVÍO AL SERVIDOR (/api/comodato/generar) Y DESCARGA DEL PDF ---
formulario.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!inputLocal.value) {
    errorLocal.hidden = false;
    document.querySelector(".seccionLocales").scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    return;
  }

  if (!calcularPlazoEnMeses()) {
    inputFechaFin.focus();
    return;
  }

  const generoSeleccionado = document.querySelector(
    'input[name="genero"]:checked',
  );
  const botonSubmit = formulario.querySelector('button[type="submit"]');

  // Rejunte de toda la información del formulario
  // Planta y tipo (comercial / residencial) según el plano del botón elegido
  const planoElegido = document.querySelector(".local-opcion.activo")?.closest(".plano-botones");

  const datosComodato = {
    local: inputLocal.value,
    tipo: planoElegido ? planoElegido.dataset.tipo : "comercial",
    piso: planoElegido ? planoElegido.dataset.piso : "1",
    nombre: document.getElementById("nombre").value.trim(),
    apellido: document.getElementById("apellido").value.trim(),
    cuit: document.getElementById("cuit").value.trim(),
    calle_comodatario: document
      .getElementById("calle_comodatario")
      .value.trim(),
    numero_comodatario: document
      .getElementById("numero_comodatario")
      .value.trim(),
    ciudad_comodatario: document
      .getElementById("ciudad_comodatario")
      .value.trim(),
    genero: generoSeleccionado ? generoSeleccionado.value : "",
    calle_inmueble: document.getElementById("calle_inmueble").value.trim(),
    numero_inmueble: document.getElementById("numero_inmueble").value.trim(),
    fecha_inicio: inputFechaInicio?.value ?? "",
    fecha_fin: inputFechaFin?.value ?? "",
    plazo_meses: inputPlazoMeses?.value ?? "",
    plazo_meses_numero: inputPlazoMesesNumero
      ? inputPlazoMesesNumero.value
      : "",
  };

  const textoOriginalBoton = botonSubmit.textContent;
  botonSubmit.disabled = true;
  botonSubmit.textContent = "Generando PDF...";

  try {
    const respuesta = await fetch("/api/comodato/generar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(datosComodato),
    });

    if (!respuesta.ok) {
      const errorData = await respuesta.json().catch(() => ({}));
      throw new Error(errorData.error || "No se pudo generar el comodato.");
    }

    // Obtener el nombre de archivo enviado por el servidor
    const disposicion = respuesta.headers.get("Content-Disposition") || "";
    const matchNombre = disposicion.match(/filename="(.+)"/);
    const nombreArchivo = matchNombre ? matchNombre[1] : "Comodato.pdf";

    // Convertir la respuesta en archivo descargable
    const blob = await respuesta.blob();
    const urlDescarga = window.URL.createObjectURL(blob);

    const enlace = document.createElement("a");
    enlace.href = urlDescarga;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    window.URL.revokeObjectURL(urlDescarga);

    if (respuesta.headers.get("X-Guardado") === "no") {
      alert("El PDF se generó, pero no se pudo guardar en la base de datos. Avisá para revisarlo.");
    }
  } catch (error) {
    alert(error.message);
  } finally {
    botonSubmit.disabled = false;
    botonSubmit.textContent = textoOriginalBoton;
  }
});

const inputFechaInicio = document.getElementById("fecha_inicio");
const inputFechaFin = document.getElementById("fecha_fin");
const inputPlazoMeses = document.getElementById("plazo_meses");
const inputPlazoMesesNumero = document.getElementById("plazo_meses_numero");
const errorFechas = document.getElementById("errorFechas");

function numeroALetras(n) {
  const especiales = {
    0: "cero",
    1: "un",
    2: "dos",
    3: "tres",
    4: "cuatro",
    5: "cinco",
    6: "seis",
    7: "siete",
    8: "ocho",
    9: "nueve",
    10: "diez",
    11: "once",
    12: "doce",
    13: "trece",
    14: "catorce",
    15: "quince",
    16: "dieciséis",
    17: "diecisiete",
    18: "dieciocho",
    19: "diecinueve",
    20: "veinte",
    21: "veintiún",
    22: "veintidós",
    23: "veintitrés",
    24: "veinticuatro",
    25: "veinticinco",
    26: "veintiséis",
    27: "veintisiete",
    28: "veintiocho",
    29: "veintinueve",
  };
  const decenas = [
    "",
    "",
    "",
    "treinta",
    "cuarenta",
    "cincuenta",
    "sesenta",
    "setenta",
    "ochenta",
    "noventa",
  ];

  if (n in especiales) return especiales[n];
  if (n < 100) {
    const d = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? decenas[d] : `${decenas[d]} y ${especiales[u]}`;
  }
  if (n === 100) return "cien";
  if (n < 200) return `ciento ${numeroALetras(n - 100)}`;
  return String(n);
}

function calcularPlazoEnMeses() {
  if (!inputFechaInicio || !inputFechaFin || !inputPlazoMeses) return true;

  const inicioVal = inputFechaInicio.value;
  const finVal = inputFechaFin.value;

  if (!inicioVal || !finVal) {
    inputPlazoMeses.value = "";
    if (inputPlazoMesesNumero) inputPlazoMesesNumero.value = "";
    if (errorFechas) errorFechas.hidden = true;
    return true;
  }

  const inicio = new Date(`${inicioVal}T00:00:00`);
  const fin = new Date(`${finVal}T00:00:00`);

  if (fin <= inicio) {
    inputPlazoMeses.value = "";
    if (inputPlazoMesesNumero) inputPlazoMesesNumero.value = "";
    if (errorFechas) errorFechas.hidden = false;
    return false;
  }

  if (errorFechas) errorFechas.hidden = true;

  // Detecta plazos inclusivos exactos (ej: 01/01 al 31/12 = 12 meses)
  const finMasUnDia = new Date(fin);
  finMasUnDia.setDate(finMasUnDia.getDate() + 1);

  let totalMeses;
  let diasRestantes;

  if (finMasUnDia.getDate() === inicio.getDate()) {
    totalMeses =
      (finMasUnDia.getFullYear() - inicio.getFullYear()) * 12 +
      (finMasUnDia.getMonth() - inicio.getMonth());
    diasRestantes = 0;
  } else {
    totalMeses =
      (fin.getFullYear() - inicio.getFullYear()) * 12 +
      (fin.getMonth() - inicio.getMonth());
    diasRestantes = fin.getDate() - inicio.getDate();

    if (diasRestantes < 0) {
      totalMeses -= 1;
      const diasMesAnterior = new Date(
        fin.getFullYear(),
        fin.getMonth(),
        0,
      ).getDate();
      diasRestantes += diasMesAnterior;
    }
  }

  const etiquetaMes = totalMeses === 1 ? "mes" : "meses";
  const etiquetaDia = diasRestantes === 1 ? "día" : "días";

  if (diasRestantes === 0) {
    inputPlazoMeses.value = `${totalMeses} ${etiquetaMes} (${numeroALetras(totalMeses)} ${etiquetaMes})`;
  } else if (totalMeses === 0) {
    inputPlazoMeses.value = `${diasRestantes} ${etiquetaDia}`;
  } else {
    inputPlazoMeses.value = `${totalMeses} ${etiquetaMes} y ${diasRestantes} ${etiquetaDia} (${numeroALetras(totalMeses)} ${etiquetaMes})`;
  }

  if (inputPlazoMesesNumero) inputPlazoMesesNumero.value = totalMeses;
  return true;
}

if (inputFechaInicio && inputFechaFin) {
  ["input", "change"].forEach((evento) => {
    inputFechaInicio.addEventListener(evento, calcularPlazoEnMeses);
    inputFechaFin.addEventListener(evento, calcularPlazoEnMeses);
  });
}
