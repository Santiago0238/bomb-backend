const URL_USUARIOS = 'http://localhost:8080/api/usuarios';
const URL_ROLES = 'http://localhost:8080/api/roles';

let listaUsuariosLocal = [];
let listaRolesLocal = []; 
let idUsuarioAEliminar = null;

let bsModalAgregar, bsModalModificar, bsModalEliminar;

export async function init() {
    console.log("Inicializando Módulo de Usuarios Integrado SIG-SAMA...");

    // Inicializar los modales nativos de Bootstrap
    bsModalAgregar = new bootstrap.Modal(document.getElementById('modalAgregarUsuario'));
    bsModalModificar = new bootstrap.Modal(document.getElementById('modalModificarUsuario'));
    bsModalEliminar = new bootstrap.Modal(document.getElementById('modalEliminarUsuario'));

    // Flujo obligatorio secuencial: Primero los roles, después los usuarios
    await cargarRolesDesdeBD();
    await cargarUsuariosDelServidor();

    // Listeners de búsqueda y filtrado reactivo
    document.getElementById('buscarTermino').addEventListener('input', procesarFiltrosUI);
    document.getElementById('filtroRol').addEventListener('change', procesarFiltrosUI);
    document.getElementById('filtroEstado').addEventListener('change', procesarFiltrosUI);

    // Configuración de envíos de formularios (Evita el reenvío nativo de la página)
    document.getElementById('formAgregarUsuario').onsubmit = async (e) => {
        e.preventDefault();
        await ejecutarAgregarUsuario();
    };

    document.getElementById('formModificarUsuario').onsubmit = async (e) => {
        e.preventDefault();
        await ejecutarModificarUsuario();
    };

    document.getElementById('btnConfirmarEliminar').onclick = async () => {
        await ejecutarEliminarUsuario();
    };
}

// ========================================================
// CARGAR ROLES DE LA BASE DE DATOS (Mapeo de Claves Foráneas)
// ========================================================
async function cargarRolesDesdeBD() {
    try {
        const res = await fetch(URL_ROLES);
        if (!res.ok) throw new Error("No se pudieron recuperar los roles.");
        
        listaRolesLocal = await res.json();

        const filtroRol = document.getElementById('filtroRol');
        const addRol = document.getElementById('addRol');
        const editRol = document.getElementById('editRol');

        // Limpieza profunda de los elementos selectores
        if (addRol) addRol.innerHTML = '<option value="">Seleccione un rol...</option>';
        if (editRol) editRol.innerHTML = '<option value="">Seleccione un rol...</option>';
        if (filtroRol) filtroRol.innerHTML = '<option value="">Todos los Roles</option>';

        // Rellenar opciones inyectando de forma estricta el ID numérico
        listaRolesLocal.forEach(rol => {
            const optionHTML = `<option value="${rol.id}">${rol.nombre}</option>`;
            
            if (addRol) addRol.innerHTML += optionHTML;
            if (editRol) editRol.innerHTML += optionHTML;
            if (filtroRol) filtroRol.innerHTML += `<option value="${rol.nombre}">${rol.nombre}</option>`;
        });

        console.log("Estructura de selectores de roles cargada con éxito.");
    } catch (error) {
        console.error("Error al poblar roles:", error);
    }
}

// ========================================================
// OBTENER Y FILTRAR USUARIOS
// ========================================================
async function cargarUsuariosDelServidor() {
    const tableBody = document.getElementById('tablaUsuarios');
    const msgContainer = document.getElementById('mensajeTabla');

    try {
        const response = await fetch(URL_USUARIOS);
        if (!response.ok) {
            mostrarMensajeErrorTable("Error al cargar los usuarios.");
            return;
        }

        listaUsuariosLocal = await response.json();

        if (listaUsuariosLocal.length === 0) {
            tableBody.innerHTML = '';
            mostrarMensajeErrorTable("No hay usuarios registrados en el sistema.");
            document.getElementById('totalUsuarios').innerText = "0";
            return;
        }

        msgContainer.classList.add('d-none');
        procesarFiltrosUI();

    } catch (error) {
        console.error(error);
        mostrarMensajeErrorTable("Error al cargar los usuarios.");
    }
}

function procesarFiltrosUI() {
    const termino = document.getElementById('buscarTermino').value.toLowerCase().trim();
    const filtroRol = document.getElementById('filtroRol').value;
    const filtroEstado = document.getElementById('filtroEstado').value;

    const usuariosFiltrados = listaUsuariosLocal.filter(user => {
        const nombreMatch = user.nombre.toLowerCase().includes(termino);
        const correoMatch = user.correo.toLowerCase().includes(termino);
        
        const rolTexto = user.id_rol && user.id_rol.nombre ? user.id_rol.nombre : "";
        const rolMatch = filtroRol === "" || rolTexto === filtroRol;
        const estadoMatch = filtroEstado === "" || String(user.activo) === filtroEstado;

        return (nombreMatch || correoMatch) && rolMatch && estadoMatch;
    });

    renderizarTabla(usuariosFiltrados);
}

function renderizarTabla(usuarios) {
    const tbody = document.getElementById('tablaUsuarios');
    tbody.innerHTML = '';
    document.getElementById('totalUsuarios').innerText = usuarios.length;

    usuarios.forEach(user => {
        const rolNombre = user.id_rol && user.id_rol.nombre ? user.id_rol.nombre : "SIN ROL";
        const estadoBadge = user.activo 
            ? `<span class="badge bg-success-subtle text-success border border-success-subtle">Activo</span>` 
            : `<span class="badge bg-danger-subtle text-danger border border-danger-subtle">Inactivo</span>`;
        
        const fecha = user.fechaCreacion ? new Date(user.fechaCreacion).toLocaleDateString() : 'N/A';

        // Escapar caracteres comillas para evitar rupturas de JSON en el onclick del DOM
        const userJSONString = JSON.stringify(user).replace(/"/g, '&quot;');

        tbody.innerHTML += `
            <tr>
                <td><div class="fw-bold text-dark">${user.nombre}</div></td>
                <td>${user.correo}</td>
                <td><span class="badge bg-secondary">${rolNombre}</span></td>
                <td>${estadoBadge}</td>
                <td class="text-muted small">${fecha}</td>
                <td class="text-center">
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-light border" onclick="abrirModalModificar(${userJSONString})">✏️ Modificar</button>
                        <button class="btn btn-light border text-danger" onclick="abrirModalEliminar(${user.id}, '${user.nombre}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    });
}

// ========================================================
// FLUJO: AGREGAR USUARIO (POST)
// ========================================================
window.abrirModalAgregar = function() {
    document.getElementById('formAgregarUsuario').reset();
    bsModalAgregar.show();
}

async function ejecutarAgregarUsuario() {
    const nombre = document.getElementById('addNombre').value.trim();
    const correo = document.getElementById('addCorreo').value.trim();
    const contra = document.getElementById('addContra').value;
    const contraConfirmar = document.getElementById('addContraConfirmar').value;
    const id_rol = parseInt(document.getElementById('addRol').value);

    if (!nombre || !correo || !contra || !id_rol) {
        alert("Complete todos los campos obligatorios.");
        return;
    }

    if (contra !== contraConfirmar) {
        alert("Las contraseñas no coinciden. Verifique e intente nuevamente.");
        return;
    }

    const nuevoUsuario = {
        nombre: nombre,
        correo: correo,
        contra: contra,
        activo: true,
        id_rol: { id: id_rol } 
    };

    try {
        const response = await fetch(URL_USUARIOS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nuevoUsuario)
        });

        if (response.status === 400 || response.status === 409) {
            alert("Ya existe un usuario registrado con ese correo electrónico.");
            return;
        }

        if (!response.ok) throw new Error();

        bsModalAgregar.hide();
        alert("Usuario registrado correctamente.");
        await cargarUsuariosDelServidor();

    } catch (error) {
        alert("Error al procesar el registro.");
    }
}

// ========================================================
// FLUJO: MODIFICAR USUARIO (PUT)
// ========================================================
window.abrirModalModificar = function(user) {
    document.getElementById('editId').value = user.id;
    document.getElementById('editNombre').value = user.nombre;
    document.getElementById('editCorreo').value = user.correo;
    document.getElementById('editEstado').value = String(user.activo);
    
    // Asignar el ID numérico del rol de forma explícita
    const editRolSelect = document.getElementById('editRol');
    if (user.id_rol && user.id_rol.id) {
        editRolSelect.value = String(user.id_rol.id);
    } else {
        editRolSelect.value = "";
    }

    bsModalModificar.show();
}

async function ejecutarModificarUsuario() {
    const id = document.getElementById('editId').value;
    const nombre = document.getElementById('editNombre').value.trim();
    const correo = document.getElementById('editCorreo').value.trim();
    const activo = document.getElementById('editEstado').value === "true";
    const id_rol_seleccionado = parseInt(document.getElementById('editRol').value);

    if (!nombre || !correo || !id_rol_seleccionado) {
        alert("Complete todos los campos obligatorios.");
        return;
    }

    // Buscamos los datos actuales para no sobreescribir la contraseña a null
    const usuarioOriginal = listaUsuariosLocal.find(u => u.id == id);

    const usuarioModificado = {
        id: parseInt(id),
        nombre: nombre,
        correo: correo,
        contra: usuarioOriginal ? usuarioOriginal.contra : "Mudar_Al_Salvar",
        activo: activo,
        id_rol: { id: id_rol_seleccionado } 
    };

    try {
        const response = await fetch(`${URL_USUARIOS}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(usuarioModificado)
        });

        if (response.status === 400 || response.status === 409) {
            alert("Ya existe un usuario registrado con ese correo electrónico.");
            return;
        }

        if (!response.ok) throw new Error();

        bsModalModificar.hide();
        alert("Usuario editado correctamente.");
        await cargarUsuariosDelServidor(); 

    } catch (error) {
        console.error(error);
        alert("Error al actualizar la información del usuario.");
    }
}

// ========================================================
// FLUJO: ELIMINAR USUARIO (DELETE)
// ========================================================
window.abrirModalEliminar = function(id, nombre) {
    idUsuarioAEliminar = id;
    document.getElementById('eliminarTargetNombre').innerText = nombre;
    bsModalEliminar.show();
}

async function ejecutarEliminarUsuario() {
    if (!idUsuarioAEliminar) return;

    try {
        const response = await fetch(`${URL_USUARIOS}/${idUsuarioAEliminar}`, { method: 'DELETE' });

        if (response.status === 404) {
            alert("Usuario no encontrado.");
            bsModalEliminar.hide();
            return;
        }

        if (!response.ok) {
            alert("Error interno en el servidor, intente nuevamente.");
            return;
        }

        bsModalEliminar.hide();
        alert("Usuario eliminado correctamente.");
        idUsuarioAEliminar = null;
        await cargarUsuariosDelServidor();

    } catch (error) {
        alert("Error interno en el servidor, intente nuevamente.");
    }
}

// Auxiliares de Interfaz
function mostrarMensajeErrorTable(mensaje) {
    const msgContainer = document.getElementById('mensajeTabla');
    msgContainer.innerHTML = `<span class="fw-semibold text-danger">${mensaje}</span>`;
    msgContainer.classList.remove('d-none');
    document.getElementById('tablaUsuarios').innerHTML = '';
}