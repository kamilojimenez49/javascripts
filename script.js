// URL base de la API
var API = 'https://pokeapi.co/api/v2';

// Lista de todos los pokemon (nombre + url + id)
var listaPokemon = [];

// Colores para las barras de estadisticas
var coloresStat = {
  'hp':              '#e74c3c',
  'attack':          '#e67e22',
  'defense':         '#3498db',
  'special-attack':  '#9b59b6',
  'special-defense': '#27ae60',
  'speed':           '#f1c40f'
};

// Nombres en español para las estadisticas
var nombresStat = {
  'hp':              'PS',
  'attack':          'Ataque',
  'defense':         'Defensa',
  'special-attack':  'At. Esp',
  'special-defense': 'Def. Esp',
  'speed':           'Velocidad'
};

// Nombres de tipos en español
var tiposES = {
  normal: 'Normal', fire: 'Fuego', water: 'Agua', electric: 'Electrico',
  grass: 'Planta', ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno',
  ground: 'Tierra', flying: 'Volador', psychic: 'Psiquico', bug: 'Bicho',
  rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragon', dark: 'Siniestro',
  steel: 'Acero', fairy: 'Hada'
};

// -----------------------------------------
// FUNCION: hacer fetch a la API
// -----------------------------------------
async function llamarAPI(url) {
  var respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw new Error('Error al llamar la API: ' + respuesta.status);
  }
  var datos = await respuesta.json();
  return datos;
}

// -----------------------------------------
// FUNCION: sacar el ID numerico de una URL
// ejemplo: .../pokemon/25/ -> 25
// -----------------------------------------
function sacarId(url) {
  var partes = url.split('/').filter(function(x) { return x !== ''; });
  return parseInt(partes[partes.length - 1]);
}

// -----------------------------------------
// FUNCION: mostrar mensaje de estado
// -----------------------------------------
function mostrarEstado(texto) {
  document.getElementById('estado').textContent = texto;
}

// -----------------------------------------
// FUNCION: arrancar la app
// -----------------------------------------
async function iniciar() {
  mostrarEstado('Cargando lista de Pokemon...');
  try {
    var datos = await llamarAPI(API + '/pokemon?limit=1302&offset=0');
    // Guardar cada pokemon con nombre, url e id
    listaPokemon = datos.results.map(function(p) {
      return {
        nombre: p.name,
        url: p.url,
        id: sacarId(p.url)
      };
    });
    mostrarEstado('');
    document.getElementById('inputBuscar').disabled = false;
    document.getElementById('inputBuscar').placeholder = 'Escribe un nombre en ingles (ej: pikachu)';
    document.getElementById('btnBuscar').disabled = false;
  } catch (error) {
    mostrarEstado('No se pudo cargar. Recarga la pagina.');
    console.error(error);
  }
}

// -----------------------------------------
// FUNCION: buscar pokemon
// -----------------------------------------
async function buscar() {
  var texto = document.getElementById('inputBuscar').value.trim().toLowerCase();
  if (texto === '') return;

  var resultados = document.getElementById('resultados');
  resultados.innerHTML = skeletonHTML();
  mostrarEstado('Buscando...');

  // Buscar coincidencia exacta en la lista
  var encontrado = listaPokemon.find(function(p) {
    return p.nombre === texto;
  });

  // Si no hay exacto, buscar parciales
  var parciales = listaPokemon.filter(function(p) {
    return p.nombre.includes(texto) && p.nombre !== texto;
  });

  if (!encontrado && parciales.length === 0) {
    resultados.innerHTML = '<div class="vacio"><div class="icono">😵</div><p>No encontre ningun Pokemon con "<b>' + texto + '</b>".<br>Escribe el nombre en ingles.</p></div>';
    mostrarEstado('');
    return;
  }

  // Si solo hay parciales, mostrar sugerencias
  if (!encontrado) {
    resultados.innerHTML = '<div class="vacio"><div class="icono">🔍</div><p>¿Quisiste decir alguno de estos?</p></div>';
    mostrarEstado('');
    mostrarSugerencias(parciales.slice(0, 10));
    return;
  }

  // Si hay exacto, cargar sus datos
  try {
    var datosPoke   = await llamarAPI(API + '/pokemon/' + encontrado.id);
    var datosEspecie = await llamarAPI(datosPoke.species.url);

    resultados.innerHTML = '';
    mostrarResultado(datosPoke, datosEspecie);
    mostrarEstado('');

    // Animar las barras de estadisticas
    setTimeout(function() {
      var barras = document.querySelectorAll('.stat-barra-relleno');
      barras.forEach(function(barra) {
        barra.style.width = barra.getAttribute('data-ancho') + '%';
      });
    }, 100);

  } catch (error) {
    resultados.innerHTML = '<div class="error">Hubo un error al cargar los datos. Intenta de nuevo.</div>';
    mostrarEstado('');
    console.error(error);
  }
}

// -----------------------------------------
// FUNCION: mostrar sugerencias cuando
//          el nombre no es exacto
// -----------------------------------------
function mostrarSugerencias(lista) {
  var contenedor = document.getElementById('resultados');
  var grid = document.createElement('div');
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;';

  lista.forEach(function(p) {
    var tarjeta = document.createElement('div');
    tarjeta.style.cssText = 'background:white;border:2px solid #ccc;border-radius:8px;padding:10px;cursor:pointer;text-align:center;width:110px;';
    tarjeta.innerHTML =
      '<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + p.id + '.png" style="width:60px;height:60px;">' +
      '<div style="font-size:11px;font-weight:600;text-transform:capitalize;margin-top:4px;">' + p.nombre + '</div>' +
      '<div style="font-size:10px;color:#888;">#' + String(p.id).padStart(3, '0') + '</div>';
    tarjeta.onclick = function() {
      document.getElementById('inputBuscar').value = p.nombre;
      buscar();
    };
    grid.appendChild(tarjeta);
  });

  contenedor.appendChild(grid);
}

// -----------------------------------------
// FUNCION: mostrar el resultado completo
//          con la tarjeta principal + 3 cards
// -----------------------------------------
function mostrarResultado(poke, especie) {
  var contenedor = document.getElementById('resultados');

  var tipos = poke.types.map(function(t) { return t.type.name; });
  var imagen = (poke.sprites.other && poke.sprites.other['official-artwork'] && poke.sprites.other['official-artwork'].front_default)
    ? poke.sprites.other['official-artwork'].front_default
    : 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + poke.id + '.png';

  // ---- TARJETA PRINCIPAL ----
  var principal = document.createElement('div');
  principal.className = 'tarjeta-principal';
  principal.innerHTML =
    '<img src="' + imagen + '" onerror="this.src=\'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + poke.id + '.png\'" alt="' + poke.name + '">' +
    '<div class="info-poke">' +
      '<div class="numero">#' + String(poke.id).padStart(3, '0') + '</div>' +
      '<div class="nombre">' + poke.name + '</div>' +
      '<div class="tipos">' +
        tipos.map(function(t) {
          return '<span class="tipo t-' + t + '">' + (tiposES[t] || t) + '</span>';
        }).join('') +
      '</div>' +
      '<div class="datos-basicos">' +
        '<div class="dato-caja"><div class="etiqueta">Altura</div><div class="valor">' + (poke.height / 10).toFixed(1) + ' m</div></div>' +
        '<div class="dato-caja"><div class="etiqueta">Peso</div><div class="valor">' + (poke.weight / 10).toFixed(1) + ' kg</div></div>' +
        '<div class="dato-caja"><div class="etiqueta">Exp. base</div><div class="valor">' + (poke.base_experience || '?') + '</div></div>' +
      '</div>' +
    '</div>';
  contenedor.appendChild(principal);

  // ---- FILA CON 3 TARJETAS ----
  var filaTarjetas = document.createElement('div');
  filaTarjetas.className = 'tres-tarjetas';

  // TARJETA 1: ESTADISTICAS
  var cardStats = document.createElement('div');
  cardStats.className = 'tarjeta';
  cardStats.innerHTML = '<h3>📊 Estadisticas</h3>';
  poke.stats.forEach(function(s) {
    var clave  = s.stat.name;
    var valor  = s.base_stat;
    var ancho  = Math.min(100, Math.round((valor / 255) * 100));
    var color  = coloresStat[clave] || '#888';
    var nombre = nombresStat[clave] || clave;

    var fila = document.createElement('div');
    fila.className = 'fila-stat';
    fila.innerHTML =
      '<span class="stat-nombre">' + nombre + '</span>' +
      '<span class="stat-numero">' + valor + '</span>' +
      '<div class="stat-barra-fondo">' +
        '<div class="stat-barra-relleno" style="background:' + color + ';width:0" data-ancho="' + ancho + '"></div>' +
      '</div>';
    cardStats.appendChild(fila);
  });
  filaTarjetas.appendChild(cardStats);

  // TARJETA 2: HABILIDADES
  var cardHabilidades = document.createElement('div');
  cardHabilidades.className = 'tarjeta';
  cardHabilidades.innerHTML = '<h3>⚡ Habilidades</h3>';
  poke.abilities.forEach(function(a) {
    var caja = document.createElement('div');
    caja.className = 'habilidad-caja';
    var badge = a.is_hidden
      ? '<span class="habilidad-badge oculta">Habilidad oculta</span>'
      : '<span class="habilidad-badge">Normal</span>';
    caja.innerHTML =
      '<div class="habilidad-nombre">' + a.ability.name + '</div>' +
      badge;
    cardHabilidades.appendChild(caja);
  });
  filaTarjetas.appendChild(cardHabilidades);

  // TARJETA 3: EVOLUCIONES (se carga aparte porque necesita otra llamada a la API)
  var cardEvoluciones = document.createElement('div');
  cardEvoluciones.className = 'tarjeta';
  cardEvoluciones.innerHTML = '<h3>🔄 Evoluciones</h3><div class="cadena" id="cadena-evo"><p style="color:#888;font-size:13px;">Cargando...</p></div>';
  filaTarjetas.appendChild(cardEvoluciones);

  contenedor.appendChild(filaTarjetas);

  // Cargar evoluciones de forma separada
  cargarEvoluciones(especie, poke.id);
}

// -----------------------------------------
// FUNCION: cargar la cadena evolutiva
// -----------------------------------------
async function cargarEvoluciones(especie, idActual) {
  var contenedorEvo = document.getElementById('cadena-evo');
  try {
    var datosEvo = await llamarAPI(especie.evolution_chain.url);

    // Recorrer la cadena
    var cadena = [];
    var nodo = datosEvo.chain;
    while (nodo) {
      var idEvo = sacarId(nodo.species.url);
      cadena.push({ nombre: nodo.species.name, id: idEvo });
      nodo = nodo.evolves_to && nodo.evolves_to.length > 0 ? nodo.evolves_to[0] : null;
    }

    // Si solo hay 1, no evoluciona
    if (cadena.length === 1) {
      contenedorEvo.innerHTML = '<p style="color:#888;font-size:13px;">Este Pokemon no evoluciona.</p>';
      return;
    }

    // Mostrar cada pokemon de la cadena
    contenedorEvo.innerHTML = '';
    cadena.forEach(function(mon, indice) {
      // Imagen del sprite
      var evoDiv = document.createElement('div');
      evoDiv.className = 'evo-item' + (mon.id === idActual ? ' actual' : '');
      evoDiv.innerHTML =
        '<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + mon.id + '.png" alt="' + mon.nombre + '">' +
        '<span>' + mon.nombre + '</span>';
      evoDiv.onclick = function() {
        document.getElementById('inputBuscar').value = mon.nombre;
        buscar();
      };
      contenedorEvo.appendChild(evoDiv);

      // Flecha entre pokemones
      if (indice < cadena.length - 1) {
        var flecha = document.createElement('span');
        flecha.className = 'flecha';
        flecha.textContent = '→';
        contenedorEvo.appendChild(flecha);
      }
    });

  } catch (error) {
    contenedorEvo.innerHTML = '<p style="color:#888;font-size:13px;">No se pudo cargar.</p>';
    console.error(error);
  }
}

// -----------------------------------------
// FUNCION: limpiar la busqueda
// -----------------------------------------
function limpiar() {
  document.getElementById('inputBuscar').value = '';
  document.getElementById('resultados').innerHTML = '';
  mostrarEstado('');
}

// -----------------------------------------
// FUNCION: HTML del skeleton (cargando)
// -----------------------------------------
function skeletonHTML() {
  return '<div class="cargando-skeleton">' +
    '<div class="skel skel-img"></div>' +
    '<div class="skel-texto">' +
      '<div class="skel skel-linea" style="width:40%"></div>' +
      '<div class="skel skel-linea" style="width:60%"></div>' +
      '<div class="skel skel-linea" style="width:50%"></div>' +
      '<div class="skel skel-linea" style="width:80%"></div>' +
    '</div>' +
  '</div>';
}

// -----------------------------------------
// EVENTO: buscar con la tecla Enter
// -----------------------------------------
document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('inputBuscar').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      buscar();
    }
  });
  // Arrancar la app
  iniciar();
});
