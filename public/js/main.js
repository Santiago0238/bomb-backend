import { router } from './router.js';

// Escuchar cambios en el hash (URL)
window.addEventListener('hashchange', router);

// Cargar la ruta inicial al abrir la página
window.addEventListener('load', router);