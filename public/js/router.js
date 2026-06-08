// Mapa de rutas: Solo necesitamos el nombre del módulo y su función de inicio
const routes = {
    '/': { title: 'Inicio', module: 'dashboard' },
   
     '/mapas': {title: 'Gestion mapas', module: 'mapas'},
    '/incendio': {title: 'Focos de calor', module: 'incendio'},
    '/capa': {title: 'Capa 1', module: 'capa'},
     '/usuarios': {title: 'Gestion Usuarios', module: 'usuarios'},
     '/roles': {title: 'Gestion Roles', module: 'roles'},
     '/inicio': {title: 'Inicio', module: 'inicio'}
};

export const router = async () => {
    const path = window.location.hash.replace('#', '') || '/';
    const route = routes[path] || routes['/'];
    const folder = `modules/${route.module}`;

    try {
        // 1. Cargar el HTML del módulo
        const html = await fetch(`${folder}/${route.module}.html`).then(r => r.text());

       

        document.getElementById('main-content').innerHTML = html;
        document.title = `Sistema | ${route.title}`;

        // 2. Inyectar el CSS del módulo (Si existe)
        injectCSS(route.module, folder);

        // 3. Cargar la lógica JS dinámicamente
        const moduleJS = await import(`/${folder}/${route.module}.js`);
        if (moduleJS.init) {
            moduleJS.init();
        }

    } catch (error) {
        console.error(`Error cargando el módulo ${route.module}:`, error);
        document.getElementById('main-content').innerHTML = "<h1>Error 404: Módulo no encontrado</h1>";
    }

    // Limpiar clases active de todos los links
document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));

// Añadir clase active al link correspondiente
const activeLink = document.querySelector(`a[href="#${path}"]`);
if (activeLink) activeLink.classList.add('active');

};

// Función auxiliar para manejar el CSS sin duplicados
function injectCSS(name, folder) {
    const id = `style-${name}`;
    if (!document.getElementById(id)) {
        const link = document.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href = `${folder}/${name}.css`;
        document.head.appendChild(link);
    }
}