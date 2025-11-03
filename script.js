// Clase para representar un Grafo
class Grafo {
    constructor() {
        this.nodos = new Map(); // Mapa de nodos: Map<id, {id, nombre, x, y}>
        this.aristas = []; // Array de aristas: [{origen, destino, peso}]
        this.esDirigido = false; // Por defecto es no dirigido (amistades recíprocas)
    }

    // Agregar un nodo al grafo
    agregarNodo(id, nombre, x = null, y = null) {
        if (!this.nodos.has(id)) {
            this.nodos.set(id, {
                id,
                nombre,
                x: x || Math.random() * 700 + 50, // Posición aleatoria si no se especifica
                y: y || Math.random() * 300 + 50
            });
            return true;
        }
        return false;
    }

    // Agregar una arista entre dos nodos
    agregarArista(origen, destino, peso = 1, returnDetailedError = false) {
        // Debug: mostrar valores recibidos
        console.log('agregarArista recibió:', { origen, destino, peso });
        console.log('Nodos existentes:', Array.from(this.nodos.keys()));

        // Buscar IDs reales en el grafo (insensible a mayúsculas/minúsculas)
        const idOrigenReal = this.encontrarIdExistente(origen);
        const idDestinoReal = this.encontrarIdExistente(destino);

        // Verificar si ambos nodos existen
        if (!idOrigenReal) {
            console.log(`Error: El nodo origen "${origen}" no existe`);
            if (returnDetailedError) {
                return { success: false, error: `El nodo origen "${origen}" no existe` };
            }
            return false;
        }
        if (!idDestinoReal) {
            console.log(`Error: El nodo destino "${destino}" no existe`);
            if (returnDetailedError) {
                return { success: false, error: `El nodo destino "${destino}" no existe` };
            }
            return false;
        }

        // Verificar si ya existe la arista (usando los IDs reales)
        const existe = this.aristas.some(arista =>
            (arista.origen === idOrigenReal && arista.destino === idDestinoReal) ||
            (!this.esDirigido && arista.origen === idDestinoReal && arista.destino === idOrigenReal)
        );

        if (existe) {
            if (returnDetailedError) {
                return { success: false, error: `Ya existe una conexión entre "${idOrigenReal}" y "${idDestinoReal}"` };
            }
            return false;
        }

        // Crear la arista con los IDs reales encontrados
        this.aristas.push({ origen: idOrigenReal, destino: idDestinoReal, peso });
        if (returnDetailedError) {
            return { success: true };
        }
        return true;
    }

    // Obtener los vecinos de un nodo
    obtenerVecinos(nodoId) {
        const vecinos = [];
        this.aristas.forEach(arista => {
            if (arista.origen === nodoId) {
                vecinos.push(arista.destino);
            }
            if (!this.esDirigido && arista.destino === nodoId) {
                vecinos.push(arista.origen);
            }
        });
        return vecinos;
    }

    // BFS - Búsqueda en Amplitud
    bfs(inicio) {
        if (!this.nodos.has(inicio)) return [];

        const visitados = new Set();
        const cola = [inicio];
        const resultado = [];

        visitados.add(inicio);

        while (cola.length > 0) {
            const actual = cola.shift();
            resultado.push(actual);

            const vecinos = this.obtenerVecinos(actual);
            vecinos.forEach(vecino => {
                if (!visitados.has(vecino)) {
                    visitados.add(vecino);
                    cola.push(vecino);
                }
            });
        }

        return resultado;
    }

    // DFS - Búsqueda en Profundidad
    dfs(inicio, visitados = new Set(), resultado = []) {
        if (!this.nodos.has(inicio)) return resultado;

        visitados.add(inicio);
        resultado.push(inicio);

        const vecinos = this.obtenerVecinos(inicio);
        vecinos.forEach(vecino => {
            if (!visitados.has(vecino)) {
                this.dfs(vecino, visitados, resultado);
            }
        });

        return resultado;
    }

    // Función auxiliar para encontrar ID existente (insensible a mayúsculas/minúsculas)
    encontrarIdExistente(idBuscado) {
        const idNormalizado = idBuscado.toLowerCase().trim();
        for (let [idExistente] of this.nodos) {
            if (idExistente.toLowerCase() === idNormalizado) {
                return idExistente; // Devolver el ID con el formato original guardado
            }
        }
        return null;
    }

    // Encontrar el camino más corto entre dos nodos (usando BFS)
    encontrarCaminoCorto(origen, destino) {
        // Buscar IDs reales en el grafo (insensible a mayúsculas/minúsculas)
        const idOrigenReal = this.encontrarIdExistente(origen);
        const idDestinoReal = this.encontrarIdExistente(destino);

        if (!idOrigenReal || !idDestinoReal) return null;

        const visitados = new Set();
        const cola = [{ nodo: idOrigenReal, camino: [idOrigenReal] }];
        visitados.add(idOrigenReal);

        while (cola.length > 0) {
            const { nodo, camino } = cola.shift();

            if (nodo === idDestinoReal) {
                return camino;
            }

            const vecinos = this.obtenerVecinos(nodo);
            vecinos.forEach(vecino => {
                if (!visitados.has(vecino)) {
                    visitados.add(vecino);
                    cola.push({
                        nodo: vecino,
                        camino: [...camino, vecino]
                    });
                }
            });
        }

        return null; // No hay camino
    }

    // Encontrar el nodo con más conexiones (influencer)
    encontrarInfluencer() {
        const grados = new Map();

        // Inicializar grados en 0
        this.nodos.forEach((nodo, id) => {
            grados.set(id, 0);
        });

        // Contar conexiones
        this.aristas.forEach(arista => {
            grados.set(arista.origen, grados.get(arista.origen) + 1);
            if (!this.esDirigido) {
                grados.set(arista.destino, grados.get(arista.destino) + 1);
            }
        });

        // Encontrar el nodo con mayor grado
        let maxGrado = 0;
        let influencer = null;

        grados.forEach((grado, nodo) => {
            if (grado > maxGrado) {
                maxGrado = grado;
                influencer = nodo;
            }
        });

        return influencer ? { nodo: influencer, grado: maxGrado } : null;
    }

    // Encontrar un clique (grupo donde todos se conocen entre sí)
    encontrarClique(tamanoMinimo = 3) {
        const nodos = Array.from(this.nodos.keys());

        // Función para verificar si un conjunto de nodos forma un clique
        const esClique = (conjunto) => {
            for (let i = 0; i < conjunto.length; i++) {
                for (let j = i + 1; j < conjunto.length; j++) {
                    const vecinos = this.obtenerVecinos(conjunto[i]);
                    if (!vecinos.includes(conjunto[j])) {
                        return false;
                    }
                }
            }
            return true;
        };

        // Buscar cliques (implementación simple)
        for (let k = tamanoMinimo; k <= nodos.length; k++) {
            const combinaciones = this.generarCombinaciones(nodos, k);
            for (const combinacion of combinaciones) {
                if (esClique(combinacion)) {
                    return combinacion;
                }
            }
        }

        return null;
    }

    // Generar combinaciones de k elementos
    generarCombinaciones(arr, k) {
        if (k === 1) return arr.map(el => [el]);
        if (k > arr.length) return [];

        const combinaciones = [];
        for (let i = 0; i <= arr.length - k; i++) {
            const resto = this.generarCombinaciones(arr.slice(i + 1), k - 1);
            resto.forEach(combinacion => {
                combinaciones.push([arr[i], ...combinacion]);
            });
        }

        return combinaciones;
    }

    // Calcular densidad del grafo
    calcularDensidad() {
        const n = this.nodos.size;
        const m = this.aristas.length;

        if (n <= 1) return 0;

        const maxAristas = this.esDirigido ? n * (n - 1) : n * (n - 1) / 2;
        return (m / maxAristas * 100).toFixed(1);
    }

    // Limpiar el grafo
    limpiar() {
        this.nodos.clear();
        this.aristas = [];
    }
}

// Visualización del Grafo
class VisualizadorGrafo {
    constructor(svgId, grafo) {
        this.svg = document.getElementById(svgId);
        this.grafo = grafo;
        this.nodoSeleccionado = null;
        this.inicializarSVG();
    }

    inicializarSVG() {
        // Agregar definiciones para flechas (grafos dirigidos)
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
        marker.setAttribute('id', 'arrowhead');
        marker.setAttribute('markerWidth', '10');
        marker.setAttribute('markerHeight', '10');
        marker.setAttribute('refX', '20');
        marker.setAttribute('refY', '5');
        marker.setAttribute('orient', 'auto');

        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttribute('points', '0 0, 10 5, 0 10');
        polygon.setAttribute('fill', '#cbd5e0');

        marker.appendChild(polygon);
        defs.appendChild(marker);
        this.svg.appendChild(defs);
    }

    dibujar() {
        // Limpiar SVG
        while (this.svg.lastChild && this.svg.lastChild.nodeName !== 'defs') {
            this.svg.removeChild(this.svg.lastChild);
        }

        // Dibujar aristas primero (para que queden debajo de los nodos)
        this.grafo.aristas.forEach(arista => {
            this.dibujarArista(arista);
        });

        // Dibujar nodos
        this.grafo.nodos.forEach(nodo => {
            this.dibujarNodo(nodo);
        });

        this.actualizarInformacion();
    }

    dibujarNodo(nodo) {
        const grupo = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        grupo.setAttribute('transform', `translate(${nodo.x}, ${nodo.y})`);

        const circulo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circulo.setAttribute('cx', 0);
        circulo.setAttribute('cy', 0);
        circulo.setAttribute('r', 25);
        circulo.setAttribute('class', 'nodo');
        circulo.setAttribute('data-id', nodo.id);

        // Eventos del mouse
        circulo.addEventListener('click', () => this.seleccionarNodo(nodo.id));
        circulo.addEventListener('mouseenter', () => this.resaltarConexiones(nodo.id));
        circulo.addEventListener('mouseleave', () => this.quitarResaltado());

        const texto = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        texto.setAttribute('class', 'nodo-texto');
        texto.setAttribute('dy', '0.3em');
        texto.textContent = nodo.nombre;

        grupo.appendChild(circulo);
        grupo.appendChild(texto);
        this.svg.appendChild(grupo);
    }

    dibujarArista(arista) {
        const nodoOrigen = this.grafo.nodos.get(arista.origen);
        const nodoDestino = this.grafo.nodos.get(arista.destino);

        if (!nodoOrigen || !nodoDestino) return;

        const linea = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        linea.setAttribute('x1', nodoOrigen.x);
        linea.setAttribute('y1', nodoOrigen.y);
        linea.setAttribute('x2', nodoDestino.x);
        linea.setAttribute('y2', nodoDestino.y);
        linea.setAttribute('class', this.grafo.esDirigido ? 'arista-dirigida' : 'arista');
        linea.setAttribute('data-origen', arista.origen);
        linea.setAttribute('data-destino', arista.destino);

        this.svg.appendChild(linea);
    }

    seleccionarNodo(nodoId) {
        this.nodoSeleccionado = nodoId;

        // Actualizar estilos visuales
        document.querySelectorAll('.nodo').forEach(nodo => {
            if (nodo.getAttribute('data-id') === nodoId) {
                nodo.classList.add('nodo-seleccionado');
            } else {
                nodo.classList.remove('nodo-seleccionado');
            }
        });
    }

    resaltarConexiones(nodoId) {
        // Resaltar aristas conectadas al nodo
        document.querySelectorAll('.arista, .arista-dirigida').forEach(arista => {
            if (arista.getAttribute('data-origen') === nodoId ||
                arista.getAttribute('data-destino') === nodoId) {
                arista.classList.add('arista-resaltada');
            }
        });
    }

    quitarResaltado() {
        document.querySelectorAll('.arista-resaltada').forEach(arista => {
            arista.classList.remove('arista-resaltada');
        });
    }

    actualizarInformacion() {
        document.getElementById('contador-nodos').textContent = this.grafo.nodos.size;
        document.getElementById('contador-aristas').textContent = this.grafo.aristas.length;
        document.getElementById('densidad').textContent = this.grafo.calcularDensidad() + '%';
    }
}

// Estado global de la aplicación
let miGrafo = new Grafo();
let visualizador = new VisualizadorGrafo('grafo-svg', miGrafo);

// Funciones para el modal
function abrirModal(titulo, campos, callback) {
    const modal = document.getElementById('modal-form');
    const modalTitle = document.getElementById('modal-title');
    const formFields = document.getElementById('form-fields');

    modalTitle.textContent = titulo;
    formFields.innerHTML = '';

    campos.forEach(campo => {
        const div = document.createElement('div');
        div.style.marginBottom = '1rem';

        const label = document.createElement('label');
        label.textContent = campo.label + ': ';
        label.style.display = 'block';
        label.style.marginBottom = '0.5rem';

        const input = document.createElement('input');
        input.type = campo.type || 'text';
        // Usar ID único para evitar conflictos con elementos existentes
        input.id = 'modal-' + campo.id;
        input.name = campo.id;
        input.placeholder = campo.placeholder;
        input.required = campo.required || false;
        input.style.width = '100%';

        div.appendChild(label);
        div.appendChild(input);
        formFields.appendChild(div);
    });

    // Manejar envío del formulario
    const form = document.getElementById('grafo-form');
    form.onsubmit = function(e) {
        e.preventDefault();
        const datos = {};

        // Debug: mostrar todos los inputs del formulario
        const inputs = form.querySelectorAll('input');
        console.log('Inputs encontrados en el formulario:', Array.from(inputs).map(input => ({ id: input.id, name: input.name, value: input.value })));

        campos.forEach(campo => {
            const input = document.getElementById('modal-' + campo.id);
            if (input) {
                datos[campo.id] = input.value.trim();
                console.log(`Campo ${campo.id}: "${datos[campo.id]}"`);
            } else {
                console.error(`No se encontró el input con ID: modal-${campo.id}`);
            }
        });

        console.log('Datos completos a enviar:', datos);
        callback(datos);
        cerrarModal();
    };

    modal.style.display = 'block';
}

function cerrarModal() {
    document.getElementById('modal-form').style.display = 'none';
}

// Event Listeners
document.getElementById('btn-agregar-nodo').addEventListener('click', () => {
    abrirModal(
        'Agregar Nueva Persona',
        [
            { id: 'nombre', label: 'Nombre', placeholder: 'Ej: Ana', required: true },
            { id: 'id', label: 'ID', placeholder: 'Ej: ana', required: true }
        ],
        (datos) => {
            if (miGrafo.agregarNodo(datos.id, datos.nombre)) {
                visualizador.dibujar();
                mostrarMensaje('success', `Persona "${datos.nombre}" agregada exitosamente`);
            } else {
                mostrarMensaje('error', 'El ID ya existe o hubo un error al agregar la persona');
            }
        }
    );
});

document.getElementById('btn-agregar-arista').addEventListener('click', () => {
    const personas = Array.from(miGrafo.nodos.keys());
    if (personas.length < 2) {
        mostrarMensaje('error', 'Se necesitan al menos 2 personas para crear una conexión');
        return;
    }

    abrirModal(
        'Conectar Personas',
        [
            {
                id: 'origen',
                label: 'Persona 1',
                placeholder: 'ID de la primera persona',
                required: true
            },
            {
                id: 'destino',
                label: 'Persona 2',
                placeholder: 'ID de la segunda persona',
                required: true
            }
        ],
        (datos) => {
            // Debug: mostrar los datos recibidos
            console.log('Datos del formulario:', datos);
            console.log('Origen:', datos.origen, 'Destino:', datos.destino);

            const resultado = miGrafo.agregarArista(datos.origen, datos.destino, 1, true);
            if (resultado.success) {
                visualizador.dibujar();
                mostrarMensaje('success', `Conexión creada entre ${datos.origen} y ${datos.destino}`);
            } else {
                // Mostrar error específico y lista de IDs disponibles
                const idsDisponibles = Array.from(miGrafo.nodos.keys()).join(', ');
                mostrarMensaje('error', `${resultado.error}<br>IDs disponibles: ${idsDisponibles}`);
            }
        }
    );
});

document.getElementById('btn-limpiar').addEventListener('click', () => {
    if (confirm('¿Estás seguro de que quieres limpiar el grafo?')) {
        miGrafo.limpiar();
        visualizador.dibujar();
        mostrarMensaje('info', 'Grafo limpiado exitosamente');
    }
});

document.getElementById('btn-ejemplo').addEventListener('click', cargarEjemplo);

// Funciones de demostración
function cargarEjemplo() {
    miGrafo.limpiar();

    // Agregar personas
    const personas = [
        { id: 'ana', nombre: 'Ana' },
        { id: 'carlos', nombre: 'Carlos' },
        { id: 'maria', nombre: 'María' },
        { id: 'pedro', nombre: 'Pedro' },
        { id: 'laura', nombre: 'Laura' },
        { id: 'sofia', nombre: 'Sofía' }
    ];

    personas.forEach(persona => {
        miGrafo.agregarNodo(persona.id, persona.nombre);
    });

    // Agregar conexiones
    const conexiones = [
        ['ana', 'carlos'],
        ['ana', 'maria'],
        ['carlos', 'pedro'],
        ['maria', 'laura'],
        ['pedro', 'sofia'],
        ['laura', 'sofia'],
        ['carlos', 'sofia']
    ];

    conexiones.forEach(conexion => {
        miGrafo.agregarArista(conexion[0], conexion[1]);
    });

    visualizador.dibujar();
    mostrarMensaje('success', 'Ejemplo de red social cargado exitosamente');
}

function demoAgregarVertice() {
    if (miGrafo.agregarNodo('sofia', 'Sofía')) {
        visualizador.dibujar();
        document.getElementById('resultado-agregar').innerHTML =
            '<div class="mensaje-exito">✅ Nodo "Sofía" agregado exitosamente</div>';
    } else {
        document.getElementById('resultado-agregar').innerHTML =
            '<div class="mensaje-error">❌ El nodo ya existe o hubo un error</div>';
    }
}

function demoAgregarArista() {
    if (miGrafo.agregarArista('ana', 'sofia')) {
        visualizador.dibujar();
        document.getElementById('resultado-arista').innerHTML =
            '<div class="mensaje-exito">✅ Conexión Ana-Sofía creada exitosamente</div>';
    } else {
        document.getElementById('resultado-arista').innerHTML =
            '<div class="mensaje-error">❌ No se pudo crear la conexión</div>';
    }
}

function demoBFS() {
    const resultado = miGrafo.bfs('ana');
    if (resultado.length > 0) {
        const nombres = resultado.map(id => miGrafo.nodos.get(id)?.nombre || id).join(' → ');
        document.getElementById('resultado-bfs').innerHTML =
            `<div class="mensaje-exito">🔍 Amigos de Ana (BFS): ${nombres}</div>`;
    } else {
        document.getElementById('resultado-bfs').innerHTML =
            '<div class="mensaje-error">❌ No se encontró a Ana o no tiene conexiones</div>';
    }
}

function demoDFS() {
    const resultado = miGrafo.dfs('ana');
    if (resultado.length > 0) {
        const nombres = resultado.map(id => miGrafo.nodos.get(id)?.nombre || id).join(' → ');
        document.getElementById('resultado-dfs').innerHTML =
            `<div class="mensaje-exito">🔍 Exploración desde Ana (DFS): ${nombres}</div>`;
    } else {
        document.getElementById('resultado-dfs').innerHTML =
            '<div class="mensaje-error">❌ No se encontró a Ana o no tiene conexiones</div>';
    }
}

// Funciones de ejercicios
function encontrarCamino() {
    const origen = document.getElementById('origen').value.trim();
    const destino = document.getElementById('destino').value.trim();

    if (!origen || !destino) {
        document.getElementById('resultado-camino').innerHTML =
            '<div class="mensaje-error">❌ Por favor ingresa ambos nombres</div>';
        return;
    }

    const camino = miGrafo.encontrarCaminoCorto(origen, destino);

    if (camino) {
        const nombres = camino.map(id => miGrafo.nodos.get(id)?.nombre || id).join(' → ');
        const grados = camino.length - 1;
        document.getElementById('resultado-camino').innerHTML =
            `<div class="mensaje-exito">✅ Camino encontrado (${grados} grados de separación): ${nombres}</div>`;
    } else {
        document.getElementById('resultado-camino').innerHTML =
            '<div class="mensaje-error">❌ No hay camino entre estas personas</div>';
    }
}

function encontrarClique() {
    const clique = miGrafo.encontrarClique();

    if (clique) {
        const nombres = clique.map(id => miGrafo.nodos.get(id)?.nombre || id).join(', ');
        document.getElementById('resultado-clique').innerHTML =
            `<div class="mensaje-exito">🎯 Círculo de amigos encontrado: ${nombres}</div>`;
    } else {
        document.getElementById('resultado-clique').innerHTML =
            '<div class="mensaje-info">ℹ️ No se encontraron círculos de amigos</div>';
    }
}

function encontrarInfluencer() {
    const influencer = miGrafo.encontrarInfluencer();

    if (influencer) {
        const nombre = miGrafo.nodos.get(influencer.nodo)?.nombre || influencer.nodo;
        document.getElementById('resultado-influencer').innerHTML =
            `<div class="mensaje-exito">🌟 El influencer es ${nombre} con ${influencer.grado} conexiones</div>`;
    } else {
        document.getElementById('resultado-influencer').innerHTML =
            '<div class="mensaje-info">ℹ️ No hay personas en la red</div>';
    }
}

// Función auxiliar para mostrar mensajes
function mostrarMensaje(tipo, mensaje) {
    const colores = {
        success: { bg: '#c6f6d5', color: '#22543d', border: '#48bb78' },
        error: { bg: '#fed7d7', color: '#742a2a', border: '#f56565' },
        info: { bg: '#bee3f8', color: '#2c5282', border: '#4299e1' }
    };

    const estilo = colores[tipo] || colores.info;

    const div = document.createElement('div');
    div.style.cssText = `
        background: ${estilo.bg};
        color: ${estilo.color};
        padding: 1rem;
        border-radius: 5px;
        border-left: 4px solid ${estilo.border};
        margin: 1rem 0;
        animation: fadeInUp 0.5s ease;
    `;
    div.textContent = mensaje;

    // Insertar al final del body temporalmente
    const mensajeContainer = document.createElement('div');
    mensajeContainer.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        max-width: 300px;
    `;
    mensajeContainer.appendChild(div);
    document.body.appendChild(mensajeContainer);

    // Remover después de 3 segundos
    setTimeout(() => {
        mensajeContainer.remove();
    }, 3000);
}

// Cargar ejemplo al iniciar la página
window.addEventListener('load', () => {
    cargarEjemplo();
});

// Cerrar modal al hacer clic fuera
window.addEventListener('click', (event) => {
    const modal = document.getElementById('modal-form');
    if (event.target === modal) {
        cerrarModal();
    }
});

// Smooth scroll para navegación
document.querySelectorAll('nav a').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});