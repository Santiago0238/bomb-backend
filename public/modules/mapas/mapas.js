let map = null;
let capas = {};

const BASES = {
    osm: () => L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }),
    satelite: () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '© Esri'
    }),
    topo: () => L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenTopoMap'
    })
};

let capaBaseActual = null;

const COMUNIDADES = [
    { nombre: "Lazareto",              lat: -21.5456, lng: -64.7224, info: "Comunidad aledaña a la reserva" },
    { nombre: "Turumayo",              lat: -21.58,   lng: -64.80,   info: "Comunidad aledaña a la reserva" },
    { nombre: "Rincón de la Victoria", lat: -21.42,   lng: -64.85,   info: "Comunidad aledaña a la reserva" }
];

export function init() {
    console.log("SIG SAMA - Módulo Mapas iniciado");

    // Destruir instancia anterior (crítico en SPA)
    if (map) {
        map.remove();
        map = null;
        capas = {};
    }

    setTimeout(() => {
        const contenedor = document.getElementById('mapSama');
        if (!contenedor) return;

        // Inicializar mapa centrado en Cordillera de Sama
        map = L.map('mapSama').setView([-21.50, -64.78], 12);

        // Capa base inicial
        capaBaseActual = BASES.osm();
        capaBaseActual.addTo(map);

        map.invalidateSize();

        // Cargar capas iniciales
        dibujarComunidades();
        cargarRuta(); // carga automática si capaRutas está checked

        // Eventos botones
        document.getElementById('btnRuta')?.addEventListener('click', cargarRuta);
        document.getElementById('btnLimpiar')?.addEventListener('click', limpiarCapas);
        document.getElementById('btnExportarPDF')?.addEventListener('click', exportarMapa);

        // Eventos checkboxes de capas
        document.getElementById('capaRutas')?.addEventListener('change', e => {
            toggleCapa('rutas', e.target.checked);
        });
        document.getElementById('capaComunidades')?.addEventListener('change', e => {
            toggleCapa('comunidades', e.target.checked);
        });
        document.getElementById('capaRiesgo')?.addEventListener('change', e => {
            if (e.target.checked) dibujarZonasRiesgo();
            else toggleCapa('riesgo', false);
        });
        document.getElementById('capaHidro')?.addEventListener('change', e => {
            if (e.target.checked) dibujarHidrografia();
            else toggleCapa('hidro', false);
        });

        // Cambio de mapa base
        document.getElementById('selectBase')?.addEventListener('change', e => {
            if (capaBaseActual) map.removeLayer(capaBaseActual);
            capaBaseActual = BASES[e.target.value]();
            capaBaseActual.addTo(map);
            capaBaseActual.bringToBack();
        });

    }, 250);
}

// ─── Cargar GeoJSON de ruta ───────────────────────────────────────────────────
async function cargarRuta() {
    setBadge('warning', 'Cargando ruta...');
    try {
        const res = await fetch('modules/mapas/data/cancha.geojson');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        const coords = extraerCoordenadas(data);

        if (coords.length === 0) throw new Error('Sin coordenadas válidas en el GeoJSON');

        // Quitar capa anterior si existe
        if (capas.rutas) map.removeLayer(capas.rutas);

        capas.rutas = L.layerGroup();

        // Línea de ruta
        const linea = L.polyline(coords, {
            color: '#dc3545',
            weight: 5,
            opacity: 0.85
        }).bindPopup('<b>Ruta de acceso</b><br>Cordillera de Sama');

        // Marcador inicio
        const inicio = L.circleMarker(coords[0], {
            radius: 9, fillColor: '#28a745', color: '#fff', weight: 2, fillOpacity: 1
        }).bindPopup('<b>Inicio de ruta</b>');

        // Marcador fin
        const fin = L.circleMarker(coords[coords.length - 1], {
            radius: 9, fillColor: '#007bff', color: '#fff', weight: 2, fillOpacity: 1
        }).bindPopup('<b>Fin de ruta</b>');

        capas.rutas.addLayer(linea);
        capas.rutas.addLayer(inicio);
        capas.rutas.addLayer(fin);
        capas.rutas.addTo(map);

        map.fitBounds(L.polyline(coords).getBounds().pad(0.2));
        setBadge('success', `Ruta cargada — ${coords.length} puntos`);

    } catch (err) {
        console.error('Error cargando ruta:', err);
        setBadge('danger', 'Error cargando GeoJSON');
    }
}

// ─── Comunidades ─────────────────────────────────────────────────────────────
function dibujarComunidades() {
    if (capas.comunidades) map.removeLayer(capas.comunidades);

    capas.comunidades = L.layerGroup();

    COMUNIDADES.forEach(c => {
        const icono = L.divIcon({
            className: '',
            html: `<div style="
                background:#28a745; width:14px; height:14px;
                border-radius:50%; border:2px solid #fff;
                box-shadow:0 1px 4px rgba(0,0,0,0.4);">
            </div>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7]
        });

        L.marker([c.lat, c.lng], { icon: icono })
            .bindPopup(`<b>${c.nombre}</b><br><small>${c.info}</small>`)
            .addTo(capas.comunidades);
    });

    capas.comunidades.addTo(map);
}

// ─── Zonas de riesgo (polígonos ejemplo) ─────────────────────────────────────
function dibujarZonasRiesgo() {
    if (capas.riesgo) map.removeLayer(capas.riesgo);

    capas.riesgo = L.layerGroup();

    // Zona de ejemplo — reemplazar con datos reales
    const zonaAlta = L.polygon([
        [-21.46, -64.82], [-21.44, -64.78], [-21.48, -64.76], [-21.50, -64.80]
    ], {
        color: '#ffc107', weight: 2, fillColor: '#ffc107', fillOpacity: 0.25
    }).bindPopup('<b>Zona de alto riesgo</b><br>Vegetación seca — pendiente pronunciada');

    capas.riesgo.addLayer(zonaAlta);
    capas.riesgo.addTo(map);
}

// ─── Hidrografía (líneas ejemplo) ────────────────────────────────────────────
function dibujarHidrografia() {
    if (capas.hidro) map.removeLayer(capas.hidro);

    capas.hidro = L.layerGroup();

    // Río de ejemplo — reemplazar con GeoJSON real
    const rio = L.polyline([
        [-21.42, -64.84], [-21.46, -64.81], [-21.50, -64.79], [-21.54, -64.76]
    ], {
        color: '#0d6efd', weight: 3, opacity: 0.7, dashArray: '6 4'
    }).bindPopup('<b>Cauce hídrico</b><br>Área de recarga — Cordillera de Sama');

    capas.hidro.addLayer(rio);
    capas.hidro.addTo(map);
}

// ─── Toggle de capas ─────────────────────────────────────────────────────────
function toggleCapa(nombre, visible) {
    if (!capas[nombre]) return;
    if (visible) capas[nombre].addTo(map);
    else map.removeLayer(capas[nombre]);
}

// ─── Limpiar todo ────────────────────────────────────────────────────────────
function limpiarCapas() {
    Object.values(capas).forEach(c => { if (c) map.removeLayer(c); });
    capas = {};
    // Resetear checkboxes
    ['capaRutas','capaComunidades','capaRiesgo','capaHidro'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.checked = false;
    });
    setBadge('secondary', 'Capas limpiadas');
}

// ─── Exportar (abre ventana de impresión) ────────────────────────────────────
function exportarMapa() {
    window.print();
}

// ─── Utilidades ──────────────────────────────────────────────────────────────
function extraerCoordenadas(geojson) {
    const feature = geojson.features?.[0];
    if (!feature) return [];
    return (feature.geometry.coordinates || [])
        .map(c => [parseFloat(c[1]), parseFloat(c[0])])
        .filter(c => !isNaN(c[0]) && !isNaN(c[1]) && Math.abs(c[0]) <= 90 && Math.abs(c[1]) <= 180);
}

function setBadge(tipo, texto) {
    const badge = document.getElementById('badgeTexto');
    if (!badge) return;
    const iconos = { success:'check-circle-fill', warning:'arrow-repeat', danger:'exclamation-triangle-fill', secondary:'circle' };
    const colores = { success:'text-success', warning:'text-warning', danger:'text-danger', secondary:'text-secondary' };
    badge.innerHTML = `<i class="bi bi-${iconos[tipo]} ${colores[tipo]} me-1"></i> ${texto}`;
}