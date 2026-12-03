
const parametros = new URLSearchParams(window.location.search);
const formularioId = parametros.get("id");

const titulo = document.getElementById("tituloFormulario");
const descripcion = document.getElementById("descripcionFormulario");
const preguntas = document.getElementById("preguntasPublicas");
const formularioHTML = document.getElementById("formularioPublico");
const mensaje = document.getElementById("mensajeFormulario");

let formulario = null;

// ===================================
// CARGAR FORMULARIO DESDE SUPABASE
// ===================================

async function cargarFormulario() {
    try {
        const { data, error } = await supabaseClient
            .from("formularios")
            .select("*")
            .eq("id", formularioId)
            .eq("publicado", true)
            .single();

        if (error) throw error;

        formulario = data;
    // Aplicar diseño personalizado
const diseno = formulario.diseno || {};
// Aplicar transparencia personalizada
const transparencia = diseno.transparencia ?? 92;

document.documentElement.style.setProperty(
    "--transparencia-tarjetas",
    transparencia / 100
);

if (diseno.imagen) {
    document.body.style.backgroundImage =
        `url("${diseno.imagen}")`;

    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundPosition = "center";
    document.body.style.backgroundRepeat = "no-repeat";
    document.body.style.backgroundAttachment = "fixed";
} else {
    document.body.style.backgroundColor =
        diseno.fondo || "#F5F3FF";
}

titulo.style.color =
    diseno.color || "#6C4AB6";

// Aplicar color al botón de enviar
const botonEnviar = formularioHTML.querySelector(
    'button[type="submit"]'
);

if (botonEnviar) {
    botonEnviar.style.backgroundColor =
        diseno.color || "#6C4AB6";
    botonEnviar.style.color = "#FFFFFF";
}

    // Mostrar imagen de portada

        titulo.textContent = formulario.nombre;
        descripcion.textContent = formulario.descripcion || "";

        mostrarPreguntas();

    } catch (error) {
        console.error(error);
        titulo.textContent = "Formulario no encontrado";
        descripcion.textContent =
            "Verifica el enlace o inténtalo nuevamente.";
        formularioHTML.style.display = "none";
    }
}

// ===================================
// MOSTRAR PREGUNTAS
// ===================================

const estiloFondoPreguntas = document.createElement("style");

estiloFondoPreguntas.textContent = `
    #formularioHTML {
        background: rgba(255, 255, 255, 0.92);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        padding: 25px;
        border-radius: 22px;
        box-shadow: 0 8px 30px rgba(0,0,0,0.15);
        max-width: 750px;
        margin: 25px auto;
    }

    #formularioHTML label {
        color: #333;
    }

    #formularioHTML input,
    #formularioHTML textarea,
    #formularioHTML select {
        border-radius: 10px;
    }
`;

document.head.appendChild(estiloFondoPreguntas);
function mostrarPreguntas() {
    preguntas.replaceChildren();

    (formulario.preguntas || []).forEach(pregunta => {
       const obligatoria = pregunta.obligatoria !== false;

        const contenedor = document.createElement("div");
        contenedor.style.marginBottom = "22px";

        const etiqueta = document.createElement("label");
        etiqueta.textContent =
            pregunta.titulo + (obligatoria ? " *" : "");

        etiqueta.style.display = "block";
        etiqueta.style.fontWeight = "700";
        etiqueta.style.marginBottom = "10px";

        contenedor.appendChild(etiqueta);

        let campo;

        if (pregunta.tipo === "textarea") {
            campo = document.createElement("textarea");
            campo.rows = 4;

        } else if (pregunta.tipo === "select") {
            campo = document.createElement("select");

            const inicial = document.createElement("option");
            inicial.value = "";
            inicial.textContent = "Selecciona una opción";
            campo.appendChild(inicial);

            (pregunta.opciones || []).forEach(opcion => {
                const elemento = document.createElement("option");
                elemento.value = opcion;
                elemento.textContent = opcion;
                campo.appendChild(elemento);
            });
          } else if (pregunta.tipo === "radio") {

    (pregunta.opciones || []).forEach(opcion => {
        const fila = document.createElement("label");
        fila.style.display = "block";
        fila.style.margin = "8px 0";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "pregunta_" + pregunta.id;
        radio.value = opcion;
        radio.required = obligatoria;

        fila.appendChild(radio);
        fila.append(" " + opcion);
        contenedor.appendChild(fila);
    });

    preguntas.appendChild(contenedor);
    return;
        } else if (pregunta.tipo === "checkbox") {
            (pregunta.opciones || []).forEach((opcion, i) => {
                const fila = document.createElement("label");
                fila.style.display = "block";
                fila.style.margin = "8px 0";

                const casilla = document.createElement("input");
                casilla.type = "checkbox";
                casilla.name = "pregunta_" + pregunta.id;
                casilla.value = opcion;

                // Si es obligatoria, debe marcar al menos una opción.
                if (obligatoria && i === 0) {
                    casilla.required = true;
                }

                fila.appendChild(casilla);
                fila.append(" " + opcion);
                contenedor.appendChild(fila);
            });

            preguntas.appendChild(contenedor);
            return;

        } else {
            campo = document.createElement("input");

            campo.type = [
                "text", "number", "email", "tel", "date"
            ].includes(pregunta.tipo)
                ? pregunta.tipo
                : "text";
        }

        campo.name = "pregunta_" + pregunta.id;
        campo.required = obligatoria;

        campo.style.width = "100%";
        campo.style.padding = "13px";
        campo.style.border = "1px solid #ddd";
        campo.style.borderRadius = "10px";

        contenedor.appendChild(campo);
        preguntas.appendChild(contenedor);
    });
}

// ===================================
// ENVIAR RESPUESTAS A SUPABASE
// ===================================

formularioHTML.addEventListener("submit", async function(evento) {
    evento.preventDefault();

    if (!formulario) return;

    mensaje.textContent = "Enviando respuestas...";
    mensaje.style.color = "#555";

    const respuestas = {};

    formulario.preguntas.forEach(pregunta => {
        const nombre = "pregunta_" + pregunta.id;

        if (pregunta.tipo === "checkbox") {
            respuestas[pregunta.titulo] = Array.from(
                formularioHTML.querySelectorAll(
                    `input[name="${nombre}"]:checked`
                )
            ).map(c => c.value);

        } else {
            const campo = formularioHTML.elements[nombre];
            respuestas[pregunta.titulo] = campo ? campo.value : "";
        }
    });

    try {
        const { error } = await supabaseClient
            .from("respuestas")
            .insert({
                formulario_id: formulario.id,
                datos: respuestas
            });

        if (error) throw error;

        mensaje.textContent =
            "¡Respuestas enviadas correctamente!";
        mensaje.style.color = "green";

        formularioHTML.reset();

    } catch (error) {
        console.error(error);
        mensaje.textContent =
            "No se pudieron enviar las respuestas. Inténtalo nuevamente.";
        mensaje.style.color = "red";
    }
});

// ===================================
// INICIAR
// ===================================

cargarFormulario();
