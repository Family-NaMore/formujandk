
let formularios = [];
let preguntasInvitacion = [];
let eventoInvitacionActualId = null;
let formularioActual = null;
let usuarioActual = null;

// ===================================
// CONEXIÓN Y CARGA
// ===================================

async function obtenerUsuario() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        window.location.href = "login.html";
        return null;
    }

    usuarioActual = data.user;
    return usuarioActual;
}

async function cargarFormularios() {
    const lista = document.getElementById("listaFormularios");

    try {
        const usuario = await obtenerUsuario();
        if (!usuario) return;

        const { data, error } = await supabaseClient
            .from("formularios")
            .select("*")
            .eq("propietario", usuario.id)
            .order("creado_en", { ascending: false });

        if (error) throw error;

        formularios = data || [];
        console.log("FORMULARIOS:", formularios);
        mostrarFormularios();

    } catch (error) {
        console.error(error);
        if (lista) {
            lista.textContent = "Error al cargar formularios: " + error.message;
        }
    }
}

async function inicializarGestionEventos() {
    const formulario = document.getElementById("formularioEvento");

    if (!formulario) return;

    await cargarMisEventos();

    formulario.addEventListener("submit", async function(e) {
        e.preventDefault();

        const boton = document.getElementById("btnCrear");
        const mensaje = document.getElementById("mensaje");

        boton.disabled = true;
        mensaje.textContent = "Guardando evento...";

        try {
            const { data: sesionData, error: sesionError } =
                await supabaseClient.auth.getUser();

            if (sesionError || !sesionData.user) {
                window.location.href = "login.html";
                return;
            }

            const { error } = await supabaseClient
                .from("eventos")
                .insert({
                    nombre: document.getElementById("nombre").value.trim(),
                    tipo: document.getElementById("tipo").value,
                    descripcion: document.getElementById("descripcion").value.trim(),
                    fecha: document.getElementById("fecha").value,
                    hora: document.getElementById("hora").value || null,
                    lugar: document.getElementById("lugar").value.trim(),
                    propietario: sesionData.user.id
                });

            if (error) throw error;

            mensaje.textContent = "¡Evento creado correctamente!";
            mensaje.style.color = "#059669";

            formulario.reset();

            await cargarMisEventos();

        } catch (error) {
            console.error(error);
            mensaje.textContent =
                "No se pudo crear el evento: " + error.message;
            mensaje.style.color = "#DC2626";
        } finally {
            boton.disabled = false;
        }
    });
}


async function cargarMisEventos() {
    const contenedor = document.getElementById("listaEventos");

    if (!contenedor) return;

    try {
        const { data: sesionData, error: sesionError } =
            await supabaseClient.auth.getUser();

        if (sesionError || !sesionData.user) {
            window.location.href = "login.html";
            return;
        }

        const { data: eventos, error } = await supabaseClient
            .from("eventos")
            .select("*")
            .eq("propietario", sesionData.user.id)
            .order("id", { ascending: false });

        if (error) throw error;

        contenedor.innerHTML = "";

        if (!eventos || eventos.length === 0) {
            contenedor.innerHTML =
                "<p>Aún no tienes eventos creados.</p>";
            return;
        }

        eventos.forEach(evento => {
            const tarjeta = document.createElement("div");

            tarjeta.style.cssText =
                "padding:18px;border:1px solid #E4E0EF;border-radius:12px;margin-top:15px;";

            const titulo = document.createElement("h3");
            titulo.textContent = evento.nombre;

            const tipo = document.createElement("p");
            tipo.textContent =
                "Tipo: " + (evento.tipo || "No especificado");

            const fecha = document.createElement("p");
            fecha.textContent = "Fecha: " + evento.fecha;

            const lugar = document.createElement("p");
            lugar.textContent =
                "Lugar: " + (evento.lugar || "No especificado");

            const botonInvitados = document.createElement("a");
            botonInvitados.textContent = "Administrar invitados";
            botonInvitados.href =
                "invitados.html?evento=" + encodeURIComponent(evento.id);

            botonInvitados.style.cssText =
                "display:inline-block;margin-top:12px;padding:11px 18px;background:#7C3AED;color:white;text-decoration:none;border-radius:9px;font-weight:600;";

            const botonCompartir = document.createElement("button");
            botonCompartir.textContent =
                "📋 Copiar enlace de invitación";

            botonCompartir.style.cssText =
                "display:inline-block;margin:12px 0 0 10px;padding:11px 18px;background:#059669;color:white;border:none;border-radius:9px;font-weight:600;cursor:pointer;";

            botonCompartir.onclick = async () => {
                const enlace =
                    "https://family-namore.github.io/formujandk/registro-invitacion.html?evento="
                    + encodeURIComponent(evento.id);

                try {
                    await navigator.clipboard.writeText(enlace);
                    alert("¡Enlace de invitación copiado!");
                } catch (error) {
                    prompt(
                        "Copia este enlace para compartir:",
                        enlace
                    );
                }
            };
            const botonHistorial = document.createElement("button");
botonHistorial.textContent = "📋 Historial de asistencia";

botonHistorial.style.cssText =
    "display:inline-block;margin:12px 0 0 10px;padding:11px 18px;background:#153d68;color:white;border:none;border-radius:9px;font-weight:600;cursor:pointer;";

botonHistorial.onclick = () => {
    mostrarHistorialAsistencia(evento.id);
};
            tarjeta.append(
                titulo,
                tipo,
                fecha,
                lugar,
                botonInvitados,
                botonCompartir,
                botonHistorial
            );

            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        console.error(error);
        contenedor.textContent =
            "No se pudieron cargar los eventos: " + error.message;
    }
}

async function inicializarGestionInvitados() {
    const contenedor = document.getElementById("contenidoPrincipal");

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="tarjeta">
            <h2>👥 Gestión de invitados</h2>
            <p>Selecciona un evento para administrar sus invitados.</p>
            <div id="listaEventosInvitados"></div>
        </div>
    `;
}

async function inicializarGestionInvitados() {
    const contenedor = document.getElementById("contenidoPrincipal");

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="tarjeta">
            <h2>👥 Gestión de invitados</h2>
            <p>Selecciona un evento para administrar sus invitados.</p>
            <div id="listaEventosInvitados"></div>
        </div>
    `;

    try {
        const { data: sesionData, error: sesionError } =
            await supabaseClient.auth.getUser();

        if (sesionError || !sesionData.user) {
            window.location.href = "login.html";
            return;
        }

        const { data: eventos, error } = await supabaseClient
            .from("eventos")
            .select("id,nombre,fecha,lugar")
            .eq("propietario", sesionData.user.id)
            .order("id", { ascending: false });

        if (error) throw error;

        const lista = document.getElementById("listaEventosInvitados");

        if (!eventos || eventos.length === 0) {
            lista.innerHTML = "<p>Aún no tienes eventos creados.</p>";
            return;
        }

        eventos.forEach(evento => {
            const tarjeta = document.createElement("div");

            tarjeta.style.cssText =
                "padding:15px;border:1px solid #E4E0EF;border-radius:12px;margin-top:12px;";

            tarjeta.innerHTML = `
    <h3>${evento.nombre}</h3>
    <p>Fecha: ${evento.fecha || "No especificada"}</p>
    <p>Lugar: ${evento.lugar || "No especificado"}</p>

    <button
        onclick="abrirGestionInvitados('${evento.id}')"
        style="margin-top:12px;padding:11px 18px;background:#7C3AED;color:white;border:none;border-radius:9px;cursor:pointer;font-weight:600;">
        👥 Administrar invitados
    </button>
`;

            lista.appendChild(tarjeta);
        });

    } catch (error) {
        console.error(error);
        const lista = document.getElementById("listaEventosInvitados");

        if (lista) {
            lista.textContent =
                "No se pudieron cargar los eventos: " + error.message;
        }
    }
}

function abrirGestionInvitados(idEvento) {
    const contenedor = document.getElementById("contenidoPrincipal");

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="tarjeta">
            <button
                onclick="inicializarGestionInvitados()"
                style="padding:10px 16px;background:#64748b;color:white;border:0;border-radius:8px;cursor:pointer;">
                ← Volver a eventos
            </button>

            <h2>👥 Administración de invitados</h2>

            <iframe
                src="invitados.html?evento=${encodeURIComponent(idEvento)}"
                allow="camera; microphone"
                title="Administración de invitados"
                style="width:100%;height:1100px;border:0;border-radius:12px;margin-top:15px;">
            </iframe>
        </div>
    `;
}

function abrirControlAsistencia(idEvento) {
    const contenedor = document.getElementById("contenidoPrincipal");

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="tarjeta">
            <button
                onclick="inicializarControlAsistencia()"
                style="padding:10px 16px;background:#64748b;color:white;border:0;border-radius:8px;cursor:pointer;">
                ← Volver a eventos
            </button>

            <h2>📷 Control de asistencia</h2>

            <iframe
                src="invitados.html?evento=${encodeURIComponent(idEvento)}"
                title="Control de asistencia"
                allow="camera; microphone"
                style="width:100%;height:1100px;border:0;border-radius:12px;margin-top:15px;">
            </iframe>
        </div>
    `;
}

async function inicializarControlAsistencia() {
    const contenedor = document.getElementById("contenidoPrincipal");

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="tarjeta">
            <h2>📷 Control de asistencia</h2>
            <p>Selecciona un evento para controlar la asistencia.</p>
            <div id="listaEventosAsistencia"></div>
        </div>
    `;

    try {
        const { data: sesionData, error: sesionError } =
            await supabaseClient.auth.getUser();

        if (sesionError || !sesionData.user) {
            window.location.href = "login.html";
            return;
        }

        const { data: eventos, error } = await supabaseClient
            .from("eventos")
            .select("id,nombre,fecha,lugar")
            .eq("propietario", sesionData.user.id)
            .order("id", { ascending: false });

        if (error) throw error;

        const lista = document.getElementById("listaEventosAsistencia");

        if (!eventos || eventos.length === 0) {
            lista.innerHTML = "<p>Aún no tienes eventos creados.</p>";
            return;
        }

        eventos.forEach(evento => {
            const tarjeta = document.createElement("div");

            tarjeta.style.cssText =
                "padding:15px;border:1px solid #E4E0EF;border-radius:12px;margin-top:12px;";

            const titulo = document.createElement("h3");
            titulo.textContent = evento.nombre;

            const fecha = document.createElement("p");
            fecha.textContent = "Fecha: " + (evento.fecha || "No especificada");

            const boton = document.createElement("button");
            boton.textContent = "📷 Abrir control de asistencia";
            boton.style.cssText =
                "padding:11px 18px;background:#7C3AED;color:white;border:0;border-radius:9px;cursor:pointer;";

            boton.onclick = () => abrirControlAsistencia(evento.id);
            const botonGenerar = document.createElement("button");
            botonGenerar.textContent = "🔑 Generar código para personal";
            botonGenerar.style.cssText =
                 "padding:11px 18px;background:#059669;color:white;border:0;border-radius:9px;cursor:pointer;margin:8px;";

            botonGenerar.onclick = () =>
                  gestionarAccesoPersonal(evento.id, "generar");

            const botonRevocar = document.createElement("button");
            botonRevocar.textContent = "🔒 Revocar código";
            botonRevocar.style.cssText =
                 "padding:11px 18px;background:#DC2626;color:white;border:0;border-radius:9px;cursor:pointer;margin:8px;";

            botonRevocar.onclick = () => {
                 if (confirm("¿Deseas revocar el acceso del personal a este evento?")) {
                    gestionarAccesoPersonal(evento.id, "revocar");
                }
           };

            tarjeta.append(titulo, fecha, boton, botonGenerar, botonRevocar);
            lista.appendChild(tarjeta);
        });

    } catch (error) {
        console.error(error);
        contenedor.innerHTML +=
            "<p>No se pudieron cargar los eventos: " + error.message + "</p>";
    }
}

async function gestionarAccesoPersonal(eventoId, accion) {
    try {
        const { data, error } = await supabaseClient.functions.invoke(
            "gestionar-acceso-personal",
            {
                body: {
                    evento_id: eventoId,
                    accion: accion
                }
            }
        );

        if (error) throw error;

        if (data.error) {
            alert(data.error);
            return;
        }

        if (accion === "generar") {
    const codigo = data.codigo;

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(codigo);
            alert("¡Código copiado correctamente!");
        } catch (error) {
            alert("No se pudo copiar automáticamente. Selecciona y copia el código manualmente.");
        }
    };

    alert("Código de acceso para el personal:\n\n" + codigo);

    copiar();
} else {
    alert(data.mensaje);
}

    } catch (error) {
        console.error("Error al gestionar el acceso:", error);
        alert("No se pudo gestionar el acceso del personal.");
    }
}

async function mostrarEditorInvitacion(idEvento) {
    eventoInvitacionActualId = idEvento;

    const contenedor = document.getElementById("contenidoPrincipal");
    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="tarjeta">
            <button onclick="mostrarSeccion('invitaciones')"
                style="padding:10px 16px;background:#64748b;color:white;border:0;border-radius:8px;cursor:pointer;">
                ← Volver a mis eventos
            </button>

            <h2 style="margin-top:20px;">Configurar invitación</h2>
            <p id="nombreEventoInvitacion">Cargando evento...</p>

            <div id="editorInvitacionContenido">
                <h3>Formulario de inscripción</h3>

                <label>Título del formulario</label>
                <input type="text" id="tituloFormulario">

                <label>Descripción</label>
                <textarea id="descripcionFormulario"></textarea>

                <hr>
                <h3>Datos personales</h3>

                <label>
                    <input type="checkbox" id="campoNombre" checked disabled>
                    Nombre (obligatorio)
                </label>

                <label>
                    <input type="checkbox" id="campoTelefono">
                    Solicitar teléfono
                </label>

                <label>
                    <input type="checkbox" id="campoCorreo">
                    Solicitar correo electrónico
                </label>

                <hr>
                <h3>Diseño del boleto VIP</h3>

                <label>Categoría</label>
                <input type="text" id="boletoCategoria">

                <label>Nivel</label>
                <input type="text" id="boletoNivel">

                <label>Organizador</label>
                <input type="text" id="boletoOrganizador">

                <label>Teléfono del organizador</label>
                <input type="text" id="boletoTelefono">

                <label>Correo del organizador</label>
                <input type="email" id="boletoCorreo">

                <hr>
                <h3>Preguntas personalizadas</h3>

                <div id="listaPreguntas"></div>

                <button type="button" onclick="agregarPreguntaInvitacion()">
                    + Agregar pregunta
                </button>

                <hr>

                <button type="button" onclick="guardarConfiguracionInvitacion()">
                    Guardar configuración
                </button>

                <p id="mensaje"></p>
            </div>
        </div>
    `;

    try {
        const { data: sesionData, error: sesionError } =
            await supabaseClient.auth.getUser();

        if (sesionError || !sesionData.user) {
            window.location.href = "login.html";
            return;
        }

        const { data: evento, error } = await supabaseClient
            .from("eventos")
            .select("id,nombre,fecha,configuracion_formulario")
            .eq("id", idEvento)
            .eq("propietario", sesionData.user.id)
            .single();

        if (error) throw error;

        document.getElementById("nombreEventoInvitacion").textContent =
            evento.nombre;

        const configuracion = evento.configuracion_formulario || {};

        document.getElementById("tituloFormulario").value =
            configuracion.titulo || "Registro de invitados";

        document.getElementById("descripcionFormulario").value =
            configuracion.descripcion || "";

        const campos = configuracion.campos_personales || {
            nombre: true,
            telefono: true,
            correo: true
        };

        document.getElementById("campoNombre").checked = true;
        document.getElementById("campoTelefono").checked =
            campos.telefono ?? true;
        document.getElementById("campoCorreo").checked =
            campos.correo ?? true;

        const boleto = configuracion.boleto || {};

        document.getElementById("boletoCategoria").value =
            boleto.categoria || "VIP PASS";

        document.getElementById("boletoNivel").value =
            boleto.nivel || "FULL ACCESS";

        document.getElementById("boletoOrganizador").value =
            boleto.organizador || "";

        document.getElementById("boletoTelefono").value =
            boleto.telefono || "";

        document.getElementById("boletoCorreo").value =
            boleto.correo || "";

        preguntasInvitacion = Array.isArray(configuracion.preguntas)
            ? configuracion.preguntas
            : [];

        mostrarPreguntasInvitacion();

    } catch (error) {
        console.error(error);
        document.getElementById("editorInvitacionContenido").textContent =
            "No se pudo cargar el evento: " + error.message;
    }
}


function agregarPreguntaInvitacion() {
    preguntasInvitacion.push({
        id: crypto.randomUUID(),
        texto: "",
        tipo: "texto",
        obligatoria: false,
        opciones: []
    });

    mostrarPreguntasInvitacion();
}

function mostrarPreguntasInvitacion() {
    const contenedor = document.getElementById("listaPreguntas");

    if (!contenedor) return;

    contenedor.innerHTML = "";

    preguntasInvitacion.forEach((pregunta, indice) => {
        const tarjeta = document.createElement("div");

        tarjeta.style.cssText =
            "padding:15px;border:1px solid #ddd;border-radius:10px;margin:12px 0;";

        tarjeta.innerHTML = `
            <label>Pregunta ${indice + 1}</label>
            <input type="text"
                value="${pregunta.texto.replace(/"/g, "&quot;")}"
                placeholder="Escribe tu pregunta"
                onchange="preguntasInvitacion[${indice}].texto=this.value">

            <label>Tipo de respuesta</label>
            <select onchange="cambiarTipoPreguntaInvitacion(${indice},this.value)">
                <option value="texto">Texto corto</option>
                <option value="parrafo">Párrafo</option>
                <option value="email">Correo electrónico</option>
                <option value="telefono">Teléfono</option>
                <option value="fecha">Fecha</option>
                <option value="select">Lista desplegable</option>
                <option value="opcion">Opción única</option>
            </select>

            <label>
                <input type="checkbox"
                    ${pregunta.obligatoria ? "checked" : ""}
                    onchange="preguntasInvitacion[${indice}].obligatoria=this.checked">
                Pregunta obligatoria
            </label>

            <div id="opcionesPregunta${indice}"></div>

            <button type="button"
                onclick="eliminarPreguntaInvitacion(${indice})">
                Eliminar pregunta
            </button>
        `;

        contenedor.appendChild(tarjeta);

        tarjeta.querySelector("select").value = pregunta.tipo;

        if (["select", "opcion"].includes(pregunta.tipo)) {
            const opciones = tarjeta.querySelector(`#opcionesPregunta${indice}`);

            opciones.innerHTML = `
                <label>Opciones (separadas por comas)</label>
                <input type="text"
                    value="${(pregunta.opciones || []).join(", ").replace(/"/g, "&quot;")}"
                    onchange="preguntasInvitacion[${indice}].opciones=this.value.split(',').map(o=>o.trim()).filter(Boolean)">
            `;
        }
    });
}

function cambiarTipoPreguntaInvitacion(indice, tipo) {
    preguntasInvitacion[indice].tipo = tipo;
    mostrarPreguntasInvitacion();
}

function eliminarPreguntaInvitacion(indice) {
    preguntasInvitacion.splice(indice, 1);
    mostrarPreguntasInvitacion();
}

function generarCodigo() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID().replace(/-/g, "");
    }

    return Date.now().toString(36) +
        Math.random().toString(36).substring(2, 12);
}

async function guardarConfiguracionInvitacion() {
    const mensaje = document.getElementById("mensaje");

    try {
        if (!eventoInvitacionActualId) {
            throw new Error("No hay un evento seleccionado.");
        }

        const preguntasIncompletas = preguntasInvitacion.some(
            pregunta => !pregunta.texto.trim()
        );

        if (preguntasIncompletas) {
            throw new Error("Completa el texto de todas las preguntas.");
        }

        const preguntasSinOpciones = preguntasInvitacion.some(
            pregunta =>
                ["select", "opcion"].includes(pregunta.tipo) &&
                (!pregunta.opciones || pregunta.opciones.length === 0)
        );

        if (preguntasSinOpciones) {
            throw new Error("Agrega las opciones de todas las preguntas que las necesitan.");
        }

        const configuracion = {
            titulo: document.getElementById("tituloFormulario").value.trim(),
            descripcion: document.getElementById("descripcionFormulario").value.trim(),

            campos_personales: {
                nombre: true,
                telefono: document.getElementById("campoTelefono").checked,
                correo: document.getElementById("campoCorreo").checked
            },

            boleto: {
                categoria: document.getElementById("boletoCategoria").value.trim(),
                nivel: document.getElementById("boletoNivel").value.trim(),
                organizador: document.getElementById("boletoOrganizador").value.trim(),
                telefono: document.getElementById("boletoTelefono").value.trim(),
                correo: document.getElementById("boletoCorreo").value.trim()
            },

            preguntas: preguntasInvitacion
        };

        const { data: sesionData, error: sesionError } =
            await supabaseClient.auth.getUser();

        if (sesionError || !sesionData.user) {
            window.location.href = "login.html";
            return;
        }

        const { error } = await supabaseClient
            .from("eventos")
            .update({
                configuracion_formulario: configuracion
            })
            .eq("id", eventoInvitacionActualId)
            .eq("propietario", sesionData.user.id);

        if (error) throw error;

        mensaje.textContent = "¡Configuración de invitación guardada correctamente!";
        mensaje.style.color = "#059669";

    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudo guardar: " + error.message;
        mensaje.style.color = "#DC2626";
    }
}


// ===================================
// CREAR FORMULARIO
// ===================================

async function crearFormulario() {
    try {
        const usuario = await obtenerUsuario();
        if (!usuario) return;

        const nuevoFormulario = {
            codigo: generarCodigo(),
            nombre: "Nuevo formulario",
            descripcion: "",
            preguntas: [],
            propietario: usuario.id,
            publicado: true
        };

        const { data, error } = await supabaseClient
            .from("formularios")
            .insert(nuevoFormulario)
            .select()
            .single();

        if (error) throw error;

        formularios.unshift(data);
        editarFormulario(data.id);

    } catch (error) {
        console.error(error);
        alert("No se pudo crear el formulario: " + error.message);
    }
}

// ===================================
// MOSTRAR FORMULARIOS
// ===================================

function mostrarFormularios() {
    const lista = document.getElementById("listaFormularios");
    if (!lista) return;

    lista.replaceChildren();

    if (formularios.length === 0) {
        lista.textContent = "Todavía no hay formularios.";
        return;
    }

    formularios.forEach(f => {
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta";
        tarjeta.style.marginTop = "15px";

        const titulo = document.createElement("h3");
        titulo.textContent = f.nombre;

        const editar = document.createElement("button");
        editar.className = "boton-principal";
        editar.textContent = "Editar";
        editar.onclick = () => editarFormulario(f.id);

        const abrir = document.createElement("button");
        abrir.className = "boton-principal";
        abrir.textContent = "Abrir formulario";
        abrir.onclick = () => abrirFormulario(f.id);

        const qr = document.createElement("button");
        qr.className = "boton-principal";
        qr.textContent = "Generar QR";
        qr.onclick = () => mostrarQRFormulario(f.id);

        const compartir = document.createElement("button");
        compartir.className = "boton-principal";
        compartir.textContent = "Compartir";
        compartir.onclick = () => compartirFormulario(f.id);
        
        const respuestas = document.createElement("button");
        respuestas.className = "boton-principal";
        respuestas.textContent = "Ver respuestas";
        respuestas.onclick = () => abrirRespuestas(f.id);

        
        const eliminar = document.createElement("button");
        eliminar.textContent = "Eliminar";
        eliminar.onclick = () => eliminarFormulario(f.id);

        tarjeta.append(
    titulo,
    editar,
    abrir,
    qr,
    compartir,
    respuestas,
    eliminar
);

        lista.appendChild(tarjeta);
    });
}

// ===================================
// ELIMINAR FORMULARIO
// ===================================

async function eliminarFormulario(id) {
    if (!confirm("¿Eliminar este formulario?")) return;

    try {
        const { error } = await supabaseClient
            .from("formularios")
            .delete()
            .eq("id", id)
            .eq("propietario", usuarioActual.id);

        if (error) throw error;

        await cargarFormularios();
        alert("Formulario eliminado correctamente.");

    } catch (error) {
        alert("Error al eliminar: " + error.message);
    }
}

// ===================================
// ENLACE PÚBLICO
// ===================================

function obtenerEnlaceFormulario(id) {
    return `https://family-namore.github.io/formujandk/formulario.html?id=${id}`;
}

function abrirFormulario(id) {
    window.open(obtenerEnlaceFormulario(id), "_blank");
}

async function compartirFormulario(id) {
    const formulario = formularios.find(f => f.id === id);
    if (!formulario) return;

    const enlace = obtenerEnlaceFormulario(id);

    const datos = {
        title: formulario.nombre,
        text: "Completa este formulario:",
        url: enlace
    };

    if (navigator.share) {
        try {
            await navigator.share(datos);
        } catch (error) {
            if (error.name !== "AbortError") {
                console.error(error);
            }
        }
    } else {
        window.open(
            "https://wa.me/?text=" +
            encodeURIComponent(formulario.nombre + "\n" + enlace),
            "_blank"
        );
    }
}
    

// ===================================
// GENERAR QR DE CADA FORMULARIO
// ===================================

function mostrarQRFormulario(id) {
    const formulario = formularios.find(f => f.id === id);
    if (!formulario) return;

    if (!window.QRCode) {
        alert("No se pudo cargar el generador QR.");
        return;
    }

    const anterior = document.getElementById("ventanaQR");
    if (anterior) anterior.remove();

    const ventana = document.createElement("div");
    ventana.id = "ventanaQR";

    ventana.style.cssText = `
        position:fixed;
        inset:0;
        background:rgba(0,0,0,0.75);
        z-index:9999;
        display:flex;
        align-items:center;
        justify-content:center;
        padding:20px;
    `;

    const tarjeta = document.createElement("div");
    tarjeta.style.cssText = `
        background:white;
        padding:30px;
        border-radius:22px;
        text-align:center;
        max-width:400px;
        width:100%;
    `;

    const titulo = document.createElement("h2");
    titulo.textContent = formulario.nombre;

    const descripcion = document.createElement("p");
    descripcion.textContent =
        "Escanea este código para abrir el formulario.";

    const codigo = document.createElement("div");
    codigo.id = "qrFormularioGenerado";
    codigo.style.cssText = `
        display:flex;
        justify-content:center;
        margin:25px auto;
    `;

    const enlaceTexto = document.createElement("p");
    enlaceTexto.textContent = obtenerEnlaceFormulario(id);
    enlaceTexto.style.cssText = `
        font-size:12px;
        overflow-wrap:anywhere;
        margin:15px 0;
    `;

    const descargar = document.createElement("button");
    descargar.className = "boton-principal";
    descargar.textContent = "Descargar QR";
    descargar.onclick = () => descargarQR(id);

    const copiar = document.createElement("button");
    copiar.className = "boton-principal";
    copiar.textContent = "Copiar enlace";
    copiar.onclick = () => copiarEnlace(id);

    const cerrar = document.createElement("button");
    cerrar.textContent = "Cerrar";
    cerrar.onclick = () => ventana.remove();

    tarjeta.append(
        titulo,
        descripcion,
        codigo,
        enlaceTexto,
        descargar,
        copiar,
        cerrar
    );

    ventana.appendChild(tarjeta);
    document.body.appendChild(ventana);

    new QRCode(codigo, {
        text: obtenerEnlaceFormulario(id),
        width: 220,
        height: 220,
        correctLevel: QRCode.CorrectLevel.H
    });
}

function descargarQR(id) {
    const codigo = document.getElementById("qrFormularioGenerado");
    if (!codigo) return;

    const imagen = codigo.querySelector("img");
    const lienzo = codigo.querySelector("canvas");
    const enlace = document.createElement("a");

    enlace.download = "FormuPro-QR-" + id + ".png";

    if (lienzo) {
        enlace.href = lienzo.toDataURL("image/png");
    } else if (imagen) {
        enlace.href = imagen.src;
    } else {
        alert("El código QR todavía no está listo.");
        return;
    }

    enlace.click();
}

async function copiarEnlace(id) {
    const enlace = obtenerEnlaceFormulario(id);

    try {
        await navigator.clipboard.writeText(enlace);
        alert("¡Enlace copiado correctamente!");
    } catch (error) {
        prompt("Copia este enlace:", enlace);
    }
}

// ===================================
// EDITOR DE FORMULARIOS
// ===================================

function editarFormulario(id) {
    formularioActual = formularios.find(f => f.id === id);
    if (!formularioActual) return;

    document.getElementById("contenidoPrincipal").innerHTML = `
        <h2>Editor de formularios</h2>

        <input id="nombreFormulario"
            placeholder="Título del formulario"
            value="${escapar(formularioActual.nombre)}">

        <textarea id="descripcionFormulario"
            placeholder="Descripción">${escapar(formularioActual.descripcion || "")}</textarea>

            <h3>🎨 Personalizar diseño</h3>

<label>Color principal</label>
<input
    type="color"
    id="colorPrincipal"
    value="${formularioActual.diseno?.color || '#6C4AB6'}">

<label>Color de fondo</label>
<input
    type="color"
    id="colorFondo"
    value="${formularioActual.diseno?.fondo || '#F5F3FF'}">

<label>Imagen de portada</label>

<input
    type="file"
    id="archivoPortada"
    accept="image/png,image/jpeg,image/webp">
    
<p style="font-size:13px;color:#777;">
    Selecciona una imagen desde tu computadora.
    Formatos: JPG, PNG o WEBP.
</p>
<label>Transparencia de las preguntas</label>

<input
    type="range"
    id="transparenciaTarjetas"
    min="50"
    max="100"
    value="${formularioActual.diseno?.transparencia || 92}">

<span id="valorTransparencia">
    ${formularioActual.diseno?.transparencia || 92}%
</span>
<div id="vistaPreviaPortada"></div>

<h3>Preguntas</h3>

<div id="preguntas"></div>

<select id="tipoPregunta">
    <option value="text">Texto corto</option>
    <option value="textarea">Párrafo o texto largo</option>
    <option value="number">Número</option>
    <option value="email">Correo electrónico</option>
    <option value="tel">Teléfono</option>
    <option value="date">Fecha</option>
    <option value="radio">Selección única</option>
    <option value="checkbox">Casillas múltiples</option>
    <option value="select">Lista desplegable</option>
</select>

        <button onclick="agregarPregunta()">＋ Agregar pregunta</button>
        <button onclick="guardarEdicion()">Guardar cambios</button>
        <button onclick="vistaPrevia()">Vista previa</button>
        <button onclick="volver()">Volver</button>
    `;

    mostrarPreguntas();
}

function escapar(texto) {
    return String(texto).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

// ===================================
// PREGUNTAS
// ===================================

function agregarPregunta() {
    const tipo = document.getElementById("tipoPregunta").value;

    formularioActual.preguntas.push({
        id: Date.now(),
        titulo: "Nueva pregunta",
        tipo,
        obligatoria: true,
        opciones: tipo === "select" || tipo === "checkbox" || tipo === "radio"
            ? ["Opción 1", "Opción 2"]
            : []
    });

    mostrarPreguntas();
}


function agregarPregunta() {
    const tipo = document.getElementById("tipoPregunta").value;

    formularioActual.preguntas.push({
        id: Date.now(),
        titulo: "Nueva pregunta",
        tipo,
        obligatoria: true,
        opciones: tipo === "select" || tipo === "checkbox"
            ? ["Opción 1", "Opción 2"]
            : []
    });

    mostrarPreguntas();
}
document.addEventListener("input", function(evento) {
    if (evento.target.id === "transparenciaTarjetas") {
        const valor = evento.target.value;

        const etiqueta = document.getElementById("valorTransparencia");

        if (etiqueta) {
            etiqueta.textContent = valor + "%";
        }
    }
});

function mostrarPreguntas() {
    const contenedor = document.getElementById("preguntas");
    contenedor.replaceChildren();

    formularioActual.preguntas.forEach((p, i) => {
        if (typeof p.obligatoria !== "boolean") {
            p.obligatoria = true;
        }

        if (!Array.isArray(p.opciones)) {
            p.opciones = [];
        }

        const bloque = document.createElement("div");
        bloque.style.cssText = `
           display: block;
           width: 100%;
           text-align: left;
`;
        bloque.className = "tarjeta";
        bloque.style.margin = "15px 0";

        const titulo = document.createElement("input");
        titulo.value = p.titulo;
        titulo.placeholder = "Escribe tu pregunta";
        titulo.oninput = () => p.titulo = titulo.value;

        const tipo = document.createElement("p");
        tipo.textContent = "Tipo: " + p.tipo;

        const fila = document.createElement("label");
        fila.style.display = "flex";
        fila.style.gap = "10px";
        fila.style.margin = "12px 0";

        const casilla = document.createElement("input");
        casilla.type = "checkbox";
        casilla.checked = p.obligatoria;
        casilla.onchange = () => p.obligatoria = casilla.checked;

        const texto = document.createElement("span");
        texto.textContent = "Respuesta obligatoria";

        fila.append(casilla, texto);

        bloque.append(titulo, tipo, fila);
        // Configuración de lógica condicional
const condicion = document.createElement("div");
condicion.style.margin = "12px 0";

const etiquetaCondicion = document.createElement("label");
etiquetaCondicion.textContent = "Mostrar esta pregunta solo si:";

const selectorPregunta = document.createElement("select");
selectorPregunta.style.display = "block";
selectorPregunta.style.width = "100%";
selectorPregunta.style.padding = "10px";
selectorPregunta.style.margin = "8px 0";

const opcionNormal = document.createElement("option");
opcionNormal.value = "";
opcionNormal.textContent = "Siempre mostrar";
selectorPregunta.appendChild(opcionNormal);

formularioActual.preguntas.forEach((anterior, indiceAnterior) => {
    if (
        indiceAnterior < i &&
        ["select", "radio", "checkbox"].includes(anterior.tipo)
    ) {
        const opcion = document.createElement("option");
        opcion.value = anterior.id;
        opcion.textContent = anterior.titulo;
        selectorPregunta.appendChild(opcion);
    }
});

const selectorRespuesta = document.createElement("select");
selectorRespuesta.style.display = "block";
selectorRespuesta.style.width = "100%";
selectorRespuesta.style.padding = "10px";

function actualizarRespuestasCondicion() {
    selectorRespuesta.replaceChildren();

    const preguntaElegida = formularioActual.preguntas.find(
        anterior => String(anterior.id) === selectorPregunta.value
    );

    (preguntaElegida?.opciones || []).forEach(valor => {
        const opcion = document.createElement("option");
        opcion.value = valor;
        opcion.textContent = valor;
        selectorRespuesta.appendChild(opcion);
    });

    selectorRespuesta.disabled = !preguntaElegida;

    if (preguntaElegida) {
        selectorRespuesta.value = p.condicion?.valor || "";
    }
}

selectorPregunta.value = p.condicion?.preguntaId || "";

selectorPregunta.onchange = () => {
    if (selectorPregunta.value) {
        p.condicion = {
            preguntaId: Number(selectorPregunta.value),
            valor: ""
        };
    } else {
        delete p.condicion;
    }

    actualizarRespuestasCondicion();
};

selectorRespuesta.onchange = () => {
    if (p.condicion) {
        p.condicion.valor = selectorRespuesta.value;
    }
};

actualizarRespuestasCondicion();

condicion.append(
    etiquetaCondicion,
    selectorPregunta,
    selectorRespuesta
);

bloque.appendChild(condicion);
        const mover = document.createElement("div");
mover.style.display = "flex";
mover.style.gap = "10px";
mover.style.margin = "10px 0";

const subir = document.createElement("button");
subir.textContent = "⬆️ Subir";
subir.disabled = i === 0;
subir.onclick = () => {
    const temporal = formularioActual.preguntas[i - 1];
    formularioActual.preguntas[i - 1] = formularioActual.preguntas[i];
    formularioActual.preguntas[i] = temporal;
    mostrarPreguntas();
};

const bajar = document.createElement("button");
bajar.textContent = "⬇️ Bajar";
bajar.disabled = i === formularioActual.preguntas.length - 1;
bajar.onclick = () => {
    const temporal = formularioActual.preguntas[i + 1];
    formularioActual.preguntas[i + 1] = formularioActual.preguntas[i];
    formularioActual.preguntas[i] = temporal;
    mostrarPreguntas();
};

mover.append(subir, bajar);
bloque.appendChild(mover);
        if (p.tipo === "select" || p.tipo === "checkbox" || p.tipo === "radio") {
            const subtitulo = document.createElement("h4");
            subtitulo.textContent = "Opciones de respuesta";
            bloque.appendChild(subtitulo);

            p.opciones.forEach((opcion, indice) => {
                const filaOpcion = document.createElement("div");
                filaOpcion.style.display = "flex";
                filaOpcion.style.gap = "8px";
                filaOpcion.style.margin = "8px 0";

                const entrada = document.createElement("input");
                entrada.value = opcion;
                entrada.placeholder = "Escribe una opción";
                entrada.style.flex = "1";
                entrada.oninput = () => {
                    p.opciones[indice] = entrada.value;
                };

                const eliminarOpcion = document.createElement("button");
                eliminarOpcion.textContent = "Eliminar";
                eliminarOpcion.onclick = () => {
                    p.opciones.splice(indice, 1);
                    mostrarPreguntas();
                };

                filaOpcion.append(entrada, eliminarOpcion);
                bloque.appendChild(filaOpcion);
            });

            const agregarOpcion = document.createElement("button");
            agregarOpcion.textContent = "+ Agregar opción";
            agregarOpcion.onclick = () => {
                p.opciones.push("Nueva opción");
                mostrarPreguntas();
            };

            bloque.appendChild(agregarOpcion);
        }
        const duplicar = document.createElement("button");
duplicar.textContent = "Duplicar pregunta";
duplicar.onclick = () => {
    const copia = JSON.parse(JSON.stringify(p));
    copia.id = Date.now();

    formularioActual.preguntas.splice(i + 1, 0, copia);

    mostrarPreguntas();
};
bloque.appendChild(duplicar);
        const eliminar = document.createElement("button");
        eliminar.textContent = "Eliminar pregunta";
        eliminar.onclick = () => {
            formularioActual.preguntas.splice(i, 1);
            mostrarPreguntas();
        };

        bloque.appendChild(eliminar);
        contenedor.appendChild(bloque);
    });
}

// ===================================
// GUARDAR CAMBIOS EN SUPABASE
// ===================================

document.addEventListener("change", function(evento) {
    if (evento.target.id === "archivoPortada") {
        const archivo = evento.target.files[0];
        const vista = document.getElementById("vistaPreviaPortada");

        vista.innerHTML = "";

        if (!archivo) return;

        if (!archivo.type.startsWith("image/")) {
            alert("Selecciona una imagen válida.");
            evento.target.value = "";
            return;
        }

        const imagen = document.createElement("img");
        imagen.src = URL.createObjectURL(archivo);
        imagen.style.width = "100%";
        imagen.style.maxWidth = "350px";
        imagen.style.borderRadius = "15px";
        imagen.style.marginTop = "12px";

        vista.appendChild(imagen);
    }
});
async function guardarEdicion() {
    formularioActual.nombre =
        document.getElementById("nombreFormulario").value.trim();

    formularioActual.descripcion =
        document.getElementById("descripcionFormulario").value.trim();

    // Obtener diseño actual
const archivo = document.getElementById("archivoPortada").files[0];

let imagenActual = formularioActual.diseno?.imagen || "";

// Validar y subir imagen si se seleccionó una
if (archivo) {
    if (!archivo.type.startsWith("image/")) {
        alert("Selecciona un archivo de imagen válido.");
        return false;
    }

    if (archivo.size > 5 * 1024 * 1024) {
        alert("La imagen no puede superar los 5 MB.");
        return false;
    }

    const extension = archivo.name.split(".").pop().toLowerCase();

    const ruta = `${usuarioActual.id}/${formularioActual.id}-${Date.now()}.${extension}`;

    const { error: errorSubida } = await supabaseClient
        .storage
        .from("portadas")
        .upload(ruta, archivo, {
            contentType: archivo.type
        });

    if (errorSubida) throw errorSubida;

    const { data: urlImagen } = supabaseClient
        .storage
        .from("portadas")
        .getPublicUrl(ruta);

    imagenActual = urlImagen.publicUrl;
}

// Guardar colores e imagen
formularioActual.diseno = {
    color: document.getElementById("colorPrincipal").value,
    fondo: document.getElementById("colorFondo").value,
    imagen: imagenActual,
    transparencia: Number(
        document.getElementById("transparenciaTarjetas").value
    )
};
    if (!formularioActual.nombre) {
        alert("Escribe el nombre del formulario.");
        return false;
    }

    try {
        const { data, error } = await supabaseClient
            .from("formularios")
            .update({
                nombre: formularioActual.nombre,
                descripcion: formularioActual.descripcion,
                preguntas: formularioActual.preguntas,
                diseno: formularioActual.diseno
            })
            .eq("id", formularioActual.id)
            .eq("propietario", usuarioActual.id)
            .select()
            .single();

        if (error) throw error;

        Object.assign(formularioActual, data);

        alert("Formulario guardado correctamente.");
        return true;

    } catch (error) {
        console.error(error);
        alert("Error al guardar: " + error.message);
        return false;
    }
}

// ===================================
// VISTA PREVIA
// ===================================


function vistaPrevia() {
    // Leer los cambios actuales del editor sin guardarlos
    const nombre = document.getElementById("nombreFormulario").value.trim();
    const descripcion = document.getElementById("descripcionFormulario").value.trim();

    const color = document.getElementById("colorPrincipal").value;
    const fondo = document.getElementById("colorFondo").value;

    const transparencia = Number(
        document.getElementById("transparenciaTarjetas").value
    );

    // Obtener imagen seleccionada o imagen ya guardada
    const archivo = document.getElementById("archivoPortada").files[0];

    const imagen = archivo
        ? URL.createObjectURL(archivo)
        : formularioActual.diseno?.imagen || "";

    // Crear preguntas de vista previa
    const contenido = formularioActual.preguntas.map(p => {
        let campo = "";

        if (p.tipo === "textarea") {
            campo = `<textarea placeholder="Tu respuesta"></textarea>`;
        } else if (p.tipo === "radio" || p.tipo === "checkbox") {
            campo = (p.opciones || []).map(opcion => `
                <label class="opcion">
                    <input type="${p.tipo}" name="pregunta_${p.id}">
                    ${escapar(opcion)}
                </label>
            `).join("");
        } else if (p.tipo === "select") {
            campo = `
                <select>
                    <option value="">Selecciona una opción</option>
                    ${(p.opciones || []).map(opcion =>
                        `<option>${escapar(opcion)}</option>`
                    ).join("")}
                </select>
            `;
        } else {
            const tipo = ["text", "number", "email", "tel", "date"].includes(p.tipo)
                ? p.tipo
                : "text";

            campo = `<input type="${tipo}" placeholder="Tu respuesta">`;
        }

        return `
            <div class="pregunta">
                <label class="titulo-pregunta">
                    ${escapar(p.titulo)}
                    ${p.obligatoria !== false ? '<span>*</span>' : ''}
                </label>
                ${campo}
            </div>
        `;
    }).join("");

    // Abrir ventana de vista previa
    const ventana = window.open("", "_blank");

    if (!ventana) {
        alert("Permite las ventanas emergentes para ver la vista previa.");
        return;
    }


    ventana.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${escapar(nombre)} | FormuJANDK</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    position: relative;
                    min-height: 100vh;
                    margin: 0;
                    padding: 30px 15px;
                    font-family: Arial, sans-serif;
                    background-color: ${fondo};
                    background-image: ${imagen ? 'url("' + imagen + '")' : "none"};
                    background-size: cover;
                    background-position: center;
                    background-attachment: fixed;
                }

                .marca {
                    position: absolute;
                    top: 20px;
                    left: 25px;
                    color: ${color};
                    font-size: 25px;
                    font-weight: bold;
         }

                .contenedor {
                    max-width: 700px;
                    margin: auto;
                    padding: 30px;
                    border-radius: 20px;
                    background: rgba(255,255,255,${transparencia / 100});
                    box-shadow: 0 8px 30px rgba(0,0,0,.15);
                }

                h1 {
                    color: ${color};
                    text-align: center;
                }

                .descripcion {
                    text-align: center;
                    color: #666;
                    margin-bottom: 30px;
                }

                .pregunta {
                    margin: 22px 0;
                }

                .titulo-pregunta {
                    display: block;
                    font-weight: bold;
                    margin-bottom: 10px;
                }

                .titulo-pregunta span {
                    color: red;
                }

                input:not([type="radio"]):not([type="checkbox"]),
                textarea, select {
                    width: 100%;
                    padding: 13px;
                    border: 1px solid #ddd;
                    border-radius: 9px;
                    font-size: 15px;
                }

                textarea {
                    min-height: 100px;
                }

                .opcion {
                    display: block;
                    margin: 10px 0;
                }

                .boton {
                    width: 100%;
                    padding: 15px;
                    border: none;
                    border-radius: 10px;
                    background: ${color};
                    color: white;
                    font-size: 16px;
                }

                .pie {
                    text-align: center;
                    color: #777;
                    margin-top: 25px;
                    font-size: 13px;
                }
            </style>
        </head>

        <body>
            <div class="marca">FormuJANDK</div>

            <main class="contenedor">
                <h1>${escapar(nombre)}</h1>
                <p class="descripcion">${escapar(descripcion)}</p>

                ${contenido}

                <button class="boton" type="button">
                    Enviar respuesta
                </button>
            </main>

            <div class="marca">FormuJANDK</div>
        </body>
        </html>
    `);

    ventana.document.close();
}


function volver() {
    location.reload();
}

// ===================================
// GENERADOR QR GENERAL
// ===================================

function generarQR() {
    const texto = document.getElementById("qrTexto").value.trim();
    const resultado = document.getElementById("qrResultado");

    if (!texto) {
        alert("Escribe un enlace o texto para generar el QR.");
        return;
    }

    resultado.innerHTML = "";

    new QRCode(resultado, {
        text: texto,
        width: 200,
        height: 200,
        correctLevel: QRCode.CorrectLevel.H
    });

    const boton = document.createElement("button");
    boton.textContent = "Descargar código QR";
    boton.className = "boton-principal";
    boton.style.marginTop = "15px";

    boton.onclick = function () {
        const imagen = resultado.querySelector("img");
        const lienzo = resultado.querySelector("canvas");
        const enlace = document.createElement("a");

        enlace.download = "codigo-QR-FormuJANDK.png";

        if (lienzo) {
            enlace.href = lienzo.toDataURL("image/png");
        } else if (imagen) {
            enlace.href = imagen.src;
        } else {
            alert("El QR todavía no está listo.");
            return;
        }

        enlace.click();
    };

    resultado.appendChild(boton);
}

// ===================================
// ESCÁNER QR
// ===================================

let escanerQR = null;

async function iniciarEscaner() {
    const resultado = document.getElementById("resultadoEscaner");

    if (!window.Html5Qrcode) {
        alert("No se pudo cargar el lector QR. Revisa tu conexión.");
        return;
    }

    try {
        if (!escanerQR) {
            escanerQR = new Html5Qrcode("lectorQR");
        }

        const camaras = await Html5Qrcode.getCameras();

        if (!camaras.length) {
            resultado.textContent = "No se encontró ninguna cámara.";
            return;
        }

        const camara = camaras.find(c =>
            c.label.toLowerCase().includes("back")
        ) || camaras[camaras.length - 1];

        await escanerQR.start(
            camara.id,
            { fps: 10, qrbox: { width: 220, height: 220 } },
            textoLeido => {
                resultado.textContent = "QR detectado: " + textoLeido;
                detenerEscaner();
            },
            () => {}
        );

    } catch (error) {
        resultado.textContent = "Error al activar el escáner: " + error;
    }
}

async function detenerEscaner() {
    if (escanerQR && escanerQR.isScanning) {
        try {
            await escanerQR.stop();
            escanerQR.clear();
        } catch (error) {
            console.error("Error al detener el escáner:", error);
        }
    }
}

// ===================================
// INICIAR
// ===================================

cargarFormularios();

// ===================================
// MÓDULO DE RESPUESTAS FORMAJANDK
// ===================================


async function cargarRespuestas(formularioId = null) {
    try {
        const usuario = await obtenerUsuario();
        if (!usuario) return;

        let consulta = supabaseClient
            .from("respuestas")
            .select("*")
            .order("enviado_en", { ascending: false });

        if (formularioId !== null) {
            consulta = consulta.eq("formulario_id", formularioId);
        }

        const { data, error } = await consulta;

        if (error) throw error;

        mostrarRespuestas(data || []);

    } catch (error) {
        console.error(error);
        alert("Error al cargar respuestas: " + error.message);
    }
}


function mostrarRespuestas(respuestas) {
    const contenedor = document.getElementById("listaRespuestas");

    if (!contenedor) return;

    contenedor.replaceChildren();
    
    mostrarEstadisticas(respuestas);
    const titulo = document.createElement("h2");
    titulo.textContent = "Respuestas recibidas";

    const cantidad = document.createElement("p");
    cantidad.textContent = "Total: " + respuestas.length;

    contenedor.appendChild(cantidad);

    respuestas.forEach(respuesta => {
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta";

        const fecha = document.createElement("p");
        fecha.textContent =
            new Date(respuesta.enviado_en).toLocaleString("es-CO");

        fecha.style.color = "#777";
        fecha.style.fontSize = "13px";

        tarjeta.appendChild(fecha);

        const datos = respuesta.datos;

        const preguntasOrdenadas = formularios.find(f => f.id === respuesta.formulario_id)?.preguntas || [];

preguntasOrdenadas.forEach(p => {
    const pregunta = p.titulo;
    const valor = datos?.[pregunta];
            const bloque = document.createElement("div");
            bloque.style.marginBottom = "15px";

           const tituloPregunta = document.createElement("h3");
tituloPregunta.textContent = pregunta;
tituloPregunta.style.cssText = `
    color: #1d4ed8;
    font-size: 17px;
    font-weight: 700;
    margin: 0 0 8px;
    text-align: left;
    width: 100%;
`;

const respuestaTexto = document.createElement("p");
respuestaTexto.textContent = Array.isArray(valor)
    ? valor.join(", ")
    : String(valor ?? "");

respuestaTexto.style.cssText = `
    background: #f1f5f9;
    color: #1e293b;
    padding: 12px 15px;
    border-radius: 10px;
    margin: 0;
    font-size: 15px;
    text-align: left;
    width: 100%;
`;

bloque.append(tituloPregunta, respuestaTexto);
tarjeta.appendChild(bloque);
        });

        contenedor.appendChild(tarjeta);
    });
}


async function abrirRespuestas(id) {
      const principal = document.getElementById("contenidoPrincipal");

principal.innerHTML = `
    <h2>Respuestas del formulario</h2>

    <button class="boton-principal"
        onclick="exportarExcel(${id})">
        Descargar respuestas Excel
    </button>
    <div id="estadisticasRespuestas"></div>
    <div id="listaRespuestas"></div>

    <button class="boton-principal" onclick="volver()">
        Volver a formularios
    </button>
`;

    await cargarRespuestas(id);
}

async function exportarExcel(formularioId = null) {
    try {
        let consulta = supabaseClient
            .from("respuestas")
            .select("*")
            .order("enviado_en", { ascending: false });

        if (formularioId !== null) {
            consulta = consulta.eq("formulario_id", formularioId);
        }

        const { data, error } = await consulta;

        if (error) throw error;

        if (!data || data.length === 0) {
            alert("Todavía no hay respuestas para descargar.");
            return;
        }

        const preguntas = [
            ...new Set(
                data.flatMap(r => Object.keys(r.datos || {}))
            )
        ];

        const encabezados = [
            "Formulario",
            "Fecha de envío",
            ...preguntas
        ];

        const filas = data.map(r => {
            const formulario = formularios.find(
                f => f.id === r.formulario_id
            );

            return [
                formulario?.nombre || "Formulario",
                new Date(r.enviado_en).toLocaleString("es-CO"),
                ...preguntas.map(p => {
                    const valor = r.datos?.[p];

                    return Array.isArray(valor)
                        ? valor.join(", ")
                        : String(valor ?? "");
                })
            ];
        });

        const escapar = valor =>
            '"' + String(valor).replace(/"/g, '""') + '"';

        const contenido = [
            encabezados,
            ...filas
        ].map(fila => fila.map(escapar).join(";")).join("\r\n");

        const archivo = new Blob(
            ["\uFEFF" + contenido],
            { type: "text/csv;charset=utf-8;" }
        );

        const enlace = document.createElement("a");
        const url = URL.createObjectURL(archivo);

        enlace.href = url;
        enlace.download = formularioId !== null
            ? "Respuestas_Formulario_" + formularioId + ".csv"
            : "Todas_las_respuestas.csv";

        enlace.click();

        URL.revokeObjectURL(url);

        alert("¡Respuestas descargadas correctamente!");

    } catch (error) {
        console.error(error);
        alert("Error al exportar: " + error.message);
    }
}


function mostrarEstadisticas(respuestas) {
    const contenedor = document.getElementById("estadisticasRespuestas");

    if (!contenedor) return;

    contenedor.replaceChildren();

    const azul = "#2563eb";
    const colores = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];

    // Tarjeta de total de respuestas
    const tarjetaTotal = document.createElement("div");
    tarjetaTotal.style.cssText = `
        background: linear-gradient(135deg, #dbeafe, #eff6ff);
        padding: 22px;
        border-radius: 16px;
        margin: 15px 0;
        border: 1px solid #bfdbfe;
    `;

    tarjetaTotal.innerHTML = `
        <div style="color:#1e40af;font-weight:600">
            TOTAL DE RESPUESTAS
        </div>
        <div style="font-size:38px;font-weight:800;color:#1d4ed8">
            ${respuestas.length}
        </div>
    `;

    contenedor.appendChild(tarjetaTotal);

    if (respuestas.length === 0) return;

    // Reunir todas las preguntas
    const preguntas = [
        ...new Set(
            respuestas.flatMap(r => Object.keys(r.datos || {}))
        )
    ];

    preguntas.forEach((pregunta, indice) => {
        const conteo = {};

        respuestas.forEach(r => {
            const valor = r.datos?.[pregunta];

            if (valor === undefined || valor === null || valor === "") {
                return;
            }

            const opciones = Array.isArray(valor) ? valor : [valor];

            opciones.forEach(opcion => {
                const nombre = String(opcion);
                conteo[nombre] = (conteo[nombre] || 0) + 1;
            });
        });

        const resultados = Object.entries(conteo)
            .sort((a, b) => b[1] - a[1]);

        const total = resultados.reduce((suma, item) => suma + item[1], 0);

        const tarjeta = document.createElement("div");
        tarjeta.style.cssText = `
            background:white;
            padding:20px;
            border-radius:16px;
            margin:15px 0;
            border:1px solid #dbeafe;
            box-shadow:0 3px 12px rgba(0,0,0,0.05);
        `;

        const titulo = document.createElement("h3");
        titulo.textContent = pregunta;
        titulo.style.cssText = `
            color:#172554;
            font-size:18px;
            margin:0 0 20px;
        `;

        tarjeta.appendChild(titulo);

        if (resultados.length === 0) {
            const vacio = document.createElement("p");
            vacio.textContent = "Sin respuestas para esta pregunta.";
            tarjeta.appendChild(vacio);
        }

        resultados.forEach(([opcion, cantidad], posicion) => {
            const porcentaje = total
                ? (cantidad / total * 100).toFixed(1)
                : 0;

            const bloque = document.createElement("div");
            bloque.style.marginBottom = "18px";

            const fila = document.createElement("div");
            fila.style.cssText = `
                display:flex;
                justify-content:space-between;
                gap:10px;
                margin-bottom:7px;
                color:#1e293b;
                font-weight:600;
            `;

            const nombre = document.createElement("span");
            nombre.textContent = opcion;

            const valor = document.createElement("span");
            valor.textContent = `${porcentaje}% (${cantidad})`;

            fila.append(nombre, valor);

            const fondo = document.createElement("div");
            fondo.style.cssText = `
                height:13px;
                background:#e2e8f0;
                border-radius:20px;
                overflow:hidden;
            `;

            const barra = document.createElement("div");
            barra.style.cssText = `
                height:100%;
                width:${porcentaje}%;
                background:${colores[posicion % colores.length]};
                border-radius:20px;
                transition:width .4s;
            `;

            fondo.appendChild(barra);
            bloque.append(fila, fondo);
            tarjeta.appendChild(bloque);
        });

        if (resultados.length > 0) {
            const ganador = document.createElement("p");
            ganador.textContent = "Opción más elegida: " + resultados[0][0];
            ganador.style.cssText = `
                background:#dcfce7;
                color:#166534;
                padding:12px;
                border-radius:10px;
                font-weight:700;
                margin-top:18px;
            `;
            tarjeta.appendChild(ganador);
        }

        contenedor.appendChild(tarjeta);
    });
}

// ===================================
// VER TODAS LAS RESPUESTAS
// ===================================

async function abrirTodasLasRespuestas() {
    const principal = document.getElementById("contenidoPrincipal");

    principal.innerHTML = `
        <button class="boton-principal" onclick="volver()">
            ← Volver al panel
        </button>

        <h2>Respuestas recibidas</h2>

        <button class="boton-principal"
            onclick="exportarExcel()">
            Descargar respuestas Excel
        </button>

        <div id="listaRespuestas"></div>

        <h2>Estadísticas generales</h2>

        <div id="estadisticasRespuestas"></div>
    `;

    await cargarRespuestas();
}

async function mostrarHistorialAsistencia(eventoId) {
    const contenedor = document.getElementById("contenidoPrincipal");

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="tarjeta">
            <button onclick="inicializarEventos()"
                style="padding:10px 16px;background:#64748b;color:white;border:0;border-radius:8px;cursor:pointer;">
                ← Volver a eventos
            </button>

            <h2>📋 Historial de asistencia</h2>
            <p>Consulta las entradas y salidas registradas para este evento.</p>

            <div id="filtrosHistorial" style="display:flex;gap:10px;flex-wrap:wrap;margin:20px 0;">
                <input id="buscarInvitadoHistorial"
                    type="text"
                    placeholder="Buscar invitado..."
                    oninput="filtrarHistorialAsistencia()">

                <select id="tipoHistorial" onchange="filtrarHistorialAsistencia()">
                    <option value="">Todos los movimientos</option>
                    <option value="entrada">Entradas</option>
                    <option value="salida">Salidas</option>
                </select>

                <button onclick="exportarHistorialAsistencia()">
                    Descargar Excel
                </button>
            </div>

            <div id="tablaHistorialAsistencia">
                Cargando historial...
            </div>
        </div>
    `;

    const { data, error } = await supabaseClient
        .from("movimientos_asistencia")
        .select(`
            id,
            tipo,
            registrado_en,
            invitados_evento(nombre)
        `)
        .eq("evento_id", eventoId)
        .order("registrado_en", { ascending: false });

    if (error) {
        console.error(error);
        document.getElementById("tablaHistorialAsistencia").textContent =
            "No se pudo cargar el historial: " + error.message;
        return;
    }

    window.historialAsistenciaDatos = data.map(m => ({
        invitado: m.invitados_evento?.nombre || "Sin nombre",
        movimiento: m.tipo,
        fecha: new Date(m.registrado_en).toLocaleString("es-CO", {
            timeZone: "America/Bogota"
        })
    }));

    filtrarHistorialAsistencia();
}

function filtrarHistorialAsistencia() {
    const busqueda = document
        .getElementById("buscarInvitadoHistorial")
        .value.toLowerCase()
        .trim();

    const tipo = document.getElementById("tipoHistorial").value;

    const datos = window.historialAsistenciaDatos || [];

    const filtrados = datos.filter(m => {
        const coincideNombre = m.invitado.toLowerCase().includes(busqueda);
        const coincideTipo = !tipo || m.movimiento === tipo;

        return coincideNombre && coincideTipo;
    });

    const tabla = document.getElementById("tablaHistorialAsistencia");

    if (!filtrados.length) {
        tabla.innerHTML = "<p>No se encontraron movimientos.</p>";
        return;
    }

    tabla.innerHTML = `
        <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;">
                <thead>
                    <tr>
                        <th style="padding:12px;text-align:left;">Invitado</th>
                        <th style="padding:12px;text-align:left;">Movimiento</th>
                        <th style="padding:12px;text-align:left;">Fecha y hora</th>
                    </tr>
                </thead>
                <tbody>
                    ${filtrados.map(m => `
                        <tr>
                            <td style="padding:12px;border-top:1px solid #ddd;">
                                ${m.invitado}
                            </td>
                            <td style="padding:12px;border-top:1px solid #ddd;">
                                ${m.movimiento === "entrada" ? "Entrada" : "Salida"}
                            </td>
                            <td style="padding:12px;border-top:1px solid #ddd;">
                                ${m.fecha}
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
        <p>Total de movimientos: ${filtrados.length}</p>
    `;
}

function exportarHistorialAsistencia() {
    const datos = window.historialAsistenciaDatos || [];

    if (!datos.length) {
        alert("No hay movimientos para exportar.");
        return;
    }

    const encabezados = ["Invitado", "Movimiento", "Fecha y hora"];

    const filas = datos.map(m => [
        m.invitado,
        m.movimiento === "entrada" ? "Entrada" : "Salida",
        m.fecha
    ]);

    const contenido = [encabezados, ...filas]
        .map(fila => fila.map(valor =>
            `"${String(valor).replace(/"/g, '""')}"`
        ).join(";"))
        .join("\n");

    const archivo = new Blob(
        ["\uFEFF" + contenido],
        { type: "text/csv;charset=utf-8;" }
    );

    const enlace = document.createElement("a");
    const url = URL.createObjectURL(archivo);

    enlace.href = url;
    enlace.download = "Historial_Asistencia_FormuJANDK.csv";
    enlace.click();

    URL.revokeObjectURL(url);
}