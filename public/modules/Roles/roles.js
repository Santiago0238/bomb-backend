const URL_ROLES_API = 'http://localhost:8080/api/roles';

let listaRolesLocal = [];
let idRolAEliminar = null;

// Instancias de Modales Nativo Bootstrap
let bsModalRegRol, bsModalModRol, bsModalElimRol;

export async function init() {
    console.log("Inicializando Gestión de Roles - SIG-SAMA...");

    // Instanciar los modales vinculados al DOM
    bsModalRegRol = new bootstrap.Modal(document.getElementById('modalRegistrarRol'));
    bsModalModRol = new bootstrap.Modal(document.getElementById('modalModificarRol'));
    bsModalElimRol = new bootstrap.Modal(document.getElementById('modalEliminarRol'));

    // Carga inicial de datos (CU Listar Roles)
    await cargarRolesDelServidor();

    // Filtro en tiempo real por teclado (CU Listar - Puntos 4 y 5)
    document.getElementById('buscarRolTermino').addEventListener('input', filtrarRolesUI);

    // Manejadores de envío de formularios
    document.getElementById('formRegistrarRol').onsubmit = async (e) => {
        e.preventDefault();
        await ejecutarRegistrarRol();
    };

    document.getElementById('formModificarRol').onsubmit = async (e) => {
        e.preventDefault();
        await ejecutarModificarRol();
    };

    document.getElementById('btnConfirmarEliminarRol').onclick = async () => {
        await ejecutarEliminarRol();
    };
}

// ==========================================
// CU: LISTAR ROLES
// ==========================================
async function cargarRolesDelServidor() {
    const tableBody = document.getElementById('tablaRoles');
    const msgContainer = document.getElementById('mensajeTablaRoles');

    try {
        const response = await fetch(URL_ROLES_API);
        
        // Curso Alternativo 2B: Error de servidor
        if (!response.ok) {
            mostrarMensajeErrorRoles("Error al cargar los roles.");
            return;
        }

        listaRolesLocal = await response.json();

        // Curso Alternativo 2A: No existen roles
        if (listaRolesLocal.length === 0) {
            tableBody.innerHTML = '';
            mostrarMensajeErrorRoles("No hay roles registrados en el sistema.");
            document.getElementById('totalRoles').innerText = "0";
            return;
        }

        msgContainer.classList.add('d-none');
        filtrarRolesUI();

    } catch (error) {
        console.error(error);
        mostrarMensajeErrorRoles("Error al cargar los roles.");
    }
}

function filtrarRolesUI() {
    const termino = document.getElementById('buscarRolTermino').value.toLowerCase().trim();

    const rolesFiltrados = listaRolesLocal.filter(rol => {
        return rol.nombre.toLowerCase().includes(termino);
    });

    renderizarTablaRoles(rolesFiltrados);
}

function renderizarTablaRoles(roles) {
    const tbody = document.getElementById('tablaRoles');
    tbody.innerHTML = '';
    document.getElementById('totalRoles').innerText = roles.length;

    if (roles.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="text-center text-muted py-3">Ningún rol coincide con la búsqueda.</td></tr>`;
        return;
    }

    roles.forEach(rol => {
        tbody.innerHTML += `
            <tr>
                <td><span class="badge bg-dark px-2 py-1.5">${rol.id}</span></td>
                <td><strong class="text-dark">${rol.nombre}</strong></td>
                <td class="text-center">
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-light border" onclick="abrirModalModificarRol(${JSON.stringify(rol).replace(/"/g, '&quot;')})">✏️ Modificar</button>
                        <button class="btn btn-light border text-danger" onclick="abrirModalEliminarRol(${rol.id}, '${rol.nombre}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    });
}

// ==========================================
// CU: REGISTRAR ROL
// ==========================================
window.abrirModalRegistrarRol = function() {
    document.getElementById('formRegistrarRol').reset();
    bsModalRegRol.show();
}

async function ejecutarRegistrarRol() {
    const nombreInput = document.getElementById('addRolNombre').value.trim();

    // Validación 5A: Campo Vacío
    if (!nombreInput) {
        alert("El nombre del rol es obligatorio.");
        return;
    }

    const payload = { nombre: nombreInput.toUpperCase() };

    try {
        const response = await fetch(URL_ROLES_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        // Curso Alternativo 6A: Unicidad del nombre del Rol
        if (response.status === 400 || response.status === 409) {
            alert("Ya existe un rol con ese nombre.");
            return;
        }

        if (!response.ok) throw new Error();

        bsModalRegRol.hide();
        alert("Rol registrado correctamente."); // Requerimiento Punto 8
        await cargarRolesDelServidor();

    } catch (error) {
        alert("Error interno en el servidor, intente nuevamente.");
    }
}

// ==========================================
// CU: MODIFICAR ROL
// ==========================================
window.abrirModalModificarRol = function(rol) {
    document.getElementById('editRolId').value = rol.id;
    document.getElementById('editRolNombre').value = rol.nombre;
    bsModalModRol.show();
}

async function ejecutarModificarRol() {
    const id = document.getElementById('editRolId').value;
    const nombreInput = document.getElementById('editRolNombre').value.trim();

    // Validación 5A: Campo Vacío
    if (!nombreInput) {
        alert("El nombre del rol es obligatorio.");
        return;
    }

    const payload = { nombre: nombreInput.toUpperCase() };

    try {
        const response = await fetch(`${URL_ROLES_API}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        // Curso Alternativo 6A: El nuevo nombre ya existe
        if (response.status === 400 || response.status === 409) {
            alert("Ya existe un rol con ese nombre.");
            return;
        }

        if (!response.ok) throw new Error();

        bsModalModRol.hide();
        alert("Rol modificado correctamente."); // Requerimiento Punto 8
        await cargarRolesDelServidor();

    } catch (error) {
        alert("Error interno en el servidor, intente nuevamente.");
    }
}

// ==========================================
// CU: ELIMINAR ROL
// ==========================================
window.abrirModalEliminarRol = function(id, nombre) {
    idRolAEliminar = id;
    document.getElementById('eliminarRolTargetNombre').innerText = nombre;
    bsModalElimRol.show();
}

async function ejecutarEliminarRol() {
    if (!idRolAEliminar) return;

    try {
        const response = await fetch(`${URL_ROLES_API}/${idRolAEliminar}`, {
            method: 'DELETE'
        });

        // Curso Alternativo 5A: Rol no encontrado
        if (response.status === 404) {
            alert("Rol no encontrado.");
            bsModalElimRol.hide();
            return;
        }

        // Curso Alternativo 5B / 8A: Llave foránea activa (Usuarios asignados a este rol) o error de BD
        if (!response.ok) {
            alert("No se puede eliminar el rol porque existen usuarios asociados a él o el servidor falló.");
            bsModalElimRol.hide();
            return;
        }

        bsModalElim_ol = bsModalElimRol.hide();
        alert("Rol eliminado correctamente."); // Requerimiento Punto 8
        idRolAEliminar = null;
        await cargarRolesDelServidor();

    } catch (error) {
        // Curso Alternativo 8A: Error interno general
        alert("Error interno en el servidor, intente nuevamente.");
    }
}

// Auxiliares de Interfaz
function mostrarMensajeErrorRoles(mensaje) {
    const msgContainer = document.getElementById('mensajeTablaRoles');
    msgContainer.innerHTML = `<span class="fw-semibold text-danger">${mensaje}</span>`;
    msgContainer.classList.remove('d-none');
    document.getElementById('tablaRoles').innerHTML = '';
}