// Única fuente de verdad de las unidades del edificio (la usan todos los controllers).
//
// Planta 1: locales comerciales. De izquierda a derecha: Local 8, Local 2, Local 9 y Local 4.
// Planta 2: Departamentos 1 al 5 (el 5 está clausurado por ahora).
// Planta 3: Departamentos 6 al 10 (todos clausurados por ahora).
//
// Para habilitar un departamento, agregalo a DEPARTAMENTOS.
const LOCALES = ['Local 8', 'Local 2', 'Local 9', 'Local 4'];
const DEPARTAMENTOS = ['Departamento 1', 'Departamento 2', 'Departamento 3', 'Departamento 4'];

const TODAS = [...LOCALES, ...DEPARTAMENTOS];

// El tipo de contrato sale del nombre de la unidad, no de lo que mande el cliente.
const tipoDe = (unidad) => (String(unidad).startsWith('Departamento') ? 'residencial' : 'comercial');

module.exports = { LOCALES, DEPARTAMENTOS, TODAS, tipoDe };
