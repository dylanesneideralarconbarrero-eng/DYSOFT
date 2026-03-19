let map = L.map('map').setView([4.65, -74.1], 13);

let userLat = null, userLon = null;
let destinoLat = null, destinoLon = null;
let routingControl = null;
let marker = null;

// MAPA
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

// GPS
navigator.geolocation.watchPosition(pos => {

    userLat = pos.coords.latitude;
    userLon = pos.coords.longitude;

    let velocidad = pos.coords.speed || 0;
    document.getElementById("velocidad").innerText = (velocidad * 3.6).toFixed(1);

    map.setView([userLat, userLon], 16);

    if (marker) {
        marker.setLatLng([userLat, userLon]);
    } else {
        marker = L.marker([userLat, userLon]).addTo(map)
            .bindPopup("📍 Estás aquí").openPopup();
    }

    // actualizar ruta SOLO si ya existe
    if (routingControl && destinoLat !== null) {
        routingControl.setWaypoints([
            L.latLng(userLat, userLon),
            L.latLng(destinoLat, destinoLon)
        ]);
    }

    // detectar llegada
    if (destinoLat !== null) {
        let dist = map.distance([userLat, userLon], [destinoLat, destinoLon]);
        if (dist < 30) {
            alert("Has llegado a tu destino");
            destinoLat = null; // evita repetir
        }
    }

}, (error) => {
    alert("Activa la ubicación o revisa permisos");
}, {
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 5000
});

// BOTÓN UBICACIÓN
function usarUbicacion() {
    if (userLat !== null && userLon !== null) {
        map.setView([userLat, userLon], 16);
    } else {
        alert("Esperando ubicación...");
    }
}

// BUSCAR DIRECCIÓN
async function buscarDireccion() {

    let texto = document.getElementById("destino").value;

    if (!texto) {
        alert("Escribe una dirección");
        return;
    }

    // ⚠️ evita error si GPS aún no está listo
    if (userLat === null || userLon === null) {
        alert("Espera a que cargue tu ubicación primero");
        return;
    }

    try {
        let url = `https://nominatim.openstreetmap.org/search?format=json&q=${texto}`;

        let res = await fetch(url);
        let data = await res.json();

        if (data.length === 0) {
            alert("No se encontró el lugar");
            return;
        }

        destinoLat = parseFloat(data[0].lat);
        destinoLon = parseFloat(data[0].lon);

        L.marker([destinoLat, destinoLon]).addTo(map)
            .bindPopup("📍 Destino").openPopup();

        map.setView([destinoLat, destinoLon], 15);

        // eliminar ruta anterior
        if (routingControl) {
            map.removeControl(routingControl);
        }

        // crear ruta
        routingControl = L.Routing.control({
            waypoints: [
                L.latLng(userLat, userLon),
                L.latLng(destinoLat, destinoLon)
            ],
            lineOptions: {
                styles: [{ color: 'blue', weight: 6 }]
            },
            show: false,
            addWaypoints: false
        }).addTo(map);

        routingControl.on('routesfound', function(e) {

            let ruta = e.routes[0];

            // distancia
            let km = (ruta.summary.totalDistance / 1000).toFixed(2);
            document.getElementById("distancia").innerText = km;

            // tiempo
            let min = (ruta.summary.totalTime / 60).toFixed(1);
            document.getElementById("tiempo").innerText = min;

            // instrucciones
            let pasos = ruta.instructions;
            let html = "";

            pasos.forEach(p => {
                html += `<p>➡️ ${p.text}</p>`;
            });

            document.getElementById("instrucciones").innerHTML = html;

        });

    } catch (error) {
        alert("Error al buscar dirección");
        console.error(error);
    }
}