
const map = L.map('map').setView([-21.50, -64.85], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

let capaRutas = L.layerGroup().addTo(map);

async function cargarRutasSama() {
    try {
        const response = await fetch('http://localhost:8080/api/v1/mapa/rutas');
        const rutas = await response.json();

        capaRutas.clearLayers(); 

        rutas.forEach(ruta => {

       
            let geojsonFeature;

            if (typeof ruta.geojson === "string") {
                geojsonFeature = JSON.parse(ruta.geojson);
            } else {
                geojsonFeature = ruta.geojson;
            }

            const capa = L.geoJSON(geojsonFeature, {
                style: function () {
                    return {
                        color: '#e74c3c',
                        weight: 4,
                        opacity: 0.8
                    };
                },
                onEachFeature: function (feature, layer) {
                    layer.bindPopup(`
                        <b>${ruta.nombre}</b><br>
                        ${ruta.descripcion || 'Sin descripción'}
                    `);
                }
            });

            capa.addTo(capaRutas);
        });

      
        if (capaRutas.getLayers().length > 0) {
            map.fitBounds(capaRutas.getBounds());
        }

    } catch (error) {
        console.error("Error cargando rutas:", error);
    }
}

cargarRutasSama();