let mapa = null;
let marcadores = [];
let segundosRestantes = 900; // 15 minutos (900 segundos)
let intervaloReloj = null;

export async function init() {
    console.log("Módulo Sama: Iniciando con Backend Java y Cronómetro...");
    
    // 1. Esperar a que Leaflet esté cargado
    if (typeof L === 'undefined') {
        setTimeout(init, 500);
        return;
    }

    inicializarMapa();
    iniciarCronometro();

    const btn = document.getElementById('btnActualizar');
    if (btn) {
        btn.onclick = () => reiniciarYConsultar();
    }
    
    // Primera carga de datos al iniciar
    await consultarIncendios();
}

function iniciarCronometro() {
    const display = document.getElementById('cuentaRegresiva');
    
    // Limpiar intervalo anterior si existe
    if (intervaloReloj) clearInterval(intervaloReloj);

    intervaloReloj = setInterval(() => {
        if (!display) return;

        segundosRestantes--;

        // Si llega a cero, consultamos a la NASA a través de Java y reiniciamos
        if (segundosRestantes <= 0) {
            consultarIncendios();
            segundosRestantes = 900; 
        }

        // Formatear segundos a MM:SS
        const minutos = Math.floor(segundosRestantes / 60);
        const segundos = segundosRestantes % 60;
        display.innerText = `${minutos}:${segundos < 10 ? '0' : ''}${segundos}`;
        
        // Efecto visual: Rojo si falta menos de 1 minuto
        if (segundosRestantes < 60) {
            display.style.color = "red";
        } else {
            display.style.color = ""; // Color por defecto
        }
    }, 1000);
}

// Función para cuando el usuario presiona el botón manualmente
async function reiniciarYConsultar() {
    console.log("Sincronización manual solicitada...");
    segundosRestantes = 900; // Reiniciamos el reloj a 15 min
    await consultarIncendios();
}

function inicializarMapa() {
    const contenedor = document.getElementById('mapaSama');
    if (!contenedor) return;
    if (mapa) mapa.remove();

    // Centrado en la Reserva de Sama, Tarija
    mapa = L.map('mapaSama').setView([-21.445, -64.846], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(mapa);
}

async function consultarIncendios() {
    const url = 'http://localhost:8080/api/incendios/sama-nrt';
    const displayHoraNasa = document.getElementById('horaLecturaNasa');
    const contador = document.getElementById('totalFocos');

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Error en el servidor Java");

        const csvText = await response.text();
        const data = csvToJSON(csvText);
        console.log("Datos recibidos:", data);

        // 1. Actualizar el contador de focos
        if (contador) contador.innerText = data.length;

        // 2. Extraer y mostrar la hora de actualización de la NASA
        if (data.length > 0) {
            const ultimaFecha = data[0].acq_date;
            const ultimaHora = data[0].acq_time; // Ej: "1713"
            const horaFormateada = `${ultimaHora.substring(0,2)}:${ultimaHora.substring(2,4)}`;
            
            if (displayHoraNasa) {
                displayHoraNasa.innerText = `${ultimaFecha} a las ${horaFormateada} UTC`;
            }
        } else {
            if (displayHoraNasa) displayHoraNasa.innerText = "Sin capturas recientes";
        }

        // 3. Dibujar en el mapa
        actualizarMapa(data);

        // 4. Llenar la tabla de coordenadas (¡Muy importante!)
        actualizarTabla(data);

    } catch (error) {
        console.error("Error en la petición:", error);
    }
}

function actualizarTabla(data) {
    const tabla = document.getElementById('tablaIncendios');
    if (!tabla) return;

    tabla.innerHTML = ''; // Limpiar contenido previo

    if (data.length === 0) {
        tabla.innerHTML = '<tr><td colspan="5" class="text-center">Sin focos activos hoy en Sama.</td></tr>';
        return;
    }

    let filas = '';
    data.forEach(foco => {
        filas += `
            <tr>
                <td>${foco.latitude}</td>
                <td>${foco.longitude}</td>
                <td>${foco.satellite}</td>
                <td>${foco.confidence}</td>
                <td>${foco.acq_date} ${foco.acq_time}</td>
            </tr>`;
    });
    tabla.innerHTML = filas;
}

function actualizarMapa(focos) {
    if (!mapa) return;

    // Limpiar marcadores previos
    marcadores.forEach(m => mapa.removeLayer(m));
    marcadores = [];

    focos.forEach(f => {
        const m = L.circleMarker([f.latitude, f.longitude], {
            radius: 8,
            fillColor: "#ff0000",
            color: "#000",
            weight: 1,
            opacity: 1,
            fillOpacity: 0.8
        })
        .bindPopup(`
            <strong>Foco de Calor - Sama</strong><br>
            <b>Lat:</b> ${f.latitude}<br>
            <b>Lon:</b> ${f.longitude}<br>
            <b>Brillo:</b> ${f.bright_ti4} K<br>
            <b>Confianza:</b> ${f.confidence}
        `)
        .addTo(mapa);
        
        marcadores.push(m);
    });

    // Ajustar vista si hay focos para que todos sean visibles
    if (marcadores.length > 0) {
        const group = new L.featureGroup(marcadores);
        mapa.fitBounds(group.getBounds().pad(0.5));
    }
}

function csvToJSON(csv) {
    if (!csv) return [];
    const lines = csv.trim().split("\n");
    if (lines.length <= 1) return [];

    const result = [];
    const headers = lines[0].split(",");

    for (let i = 1; i < lines.length; i++) {
        const obj = {};
        const currentline = lines[i].split(",");
        if (currentline.length === headers.length) {
            headers.forEach((header, index) => {
                obj[header.trim()] = currentline[index]?.trim();
            });
            result.push(obj);
        }
    }
    return result;
}