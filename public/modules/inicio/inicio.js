// js/modules/inicio/inicio.js
export function init() {
    console.log("Módulo de Inicio (Presentación) cargado.");
    
    // Podríamos añadir un efecto de escritura automática para el título o algo visual
    const welcomeMsg = `Bienvenido al sistema, Santiago.`;
    console.info(welcomeMsg);
    lanzarHTML();

    // Traer focos del día para mostrar en el dashboard
fetch('http://localhost:8080/api/incendios/sama-nrt')
  .then(r => r.text())
  .then(csv => {
    const lineas = csv.trim().split('\n').length - 1;
    document.getElementById('stat-focos').innerText = lineas > 0 ? lineas : '0';
  })
  .catch(() => document.getElementById('stat-focos').innerText = '—');
  
}


function inicio(){

    
}

function lanzarHTML() {
  // 1. Capturamos el elemento usando su ID
  const contenedor = document.getElementById('miContenedor');

  // 2. Definimos el HTML que queremos insertar
  // inicio.js — reemplazar el HTML de lanzarHTML()
const nuevoContenido = `
<div class="container-fluid animate__animated animate__fadeIn">
  <!-- Header del proyecto -->
  <div class="p-4 mb-4 rounded-3 shadow-sm" style="background: linear-gradient(135deg,#1e3a2f,#2d5a3d); color:white;">
    <div class="d-flex align-items-center">
      <span style="font-size:3rem">🌿</span>
      <div class="ms-3">
        <h2 class="fw-bold mb-1">SIG-SAMA</h2>
        <p class="mb-0 opacity-75">Sistema de Apoyo al Combate de Incendios — Reserva Biológica Cordillera de Sama</p>
      </div>
    </div>
  </div>

  <!-- Tarjetas de estado rápido -->
  <div class="row g-3 mb-4">
    <div class="col-md-3">
      <div class="card border-0 shadow-sm text-center p-3">
        <i class="bi bi-fire fs-1 text-danger"></i>
        <h3 id="stat-focos" class="fw-bold">—</h3>
        <small class="text-muted">Focos activos hoy</small>
      </div>
    </div>
    <div class="col-md-3">
      <div class="card border-0 shadow-sm text-center p-3">
        <i class="bi bi-people fs-1 text-primary"></i>
        <h3 class="fw-bold">40</h3>
        <small class="text-muted">Bomberos voluntarios</small>
      </div>
    </div>
    <div class="col-md-3">
      <div class="card border-0 shadow-sm text-center p-3">
        <i class="bi bi-geo-alt fs-1 text-success"></i>
        <h3 class="fw-bold">3</h3>
        <small class="text-muted">Comunidades monitoreadas</small>
      </div>
    </div>
    <div class="col-md-3">
      <div class="card border-0 shadow-sm text-center p-3">
        <i class="bi bi-satellite fs-1 text-warning"></i>
        <h3 class="fw-bold">NASA</h3>
        <small class="text-muted">FIRMS · VIIRS · MODIS</small>
      </div>
    </div>
  </div>
  
  <!-- Alerta de estado del sistema -->
  <div class="alert alert-success d-flex align-items-center">
    <i class="bi bi-check-circle-fill me-2"></i>
    Sistema operativo — Sprint 2 en progreso. Próxima integración: API NASA FIRMS.
  </div>
</div>`;
  contenedor.innerHTML = nuevoContenido;
}