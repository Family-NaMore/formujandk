// ===================================
// IDENTIDAD DE LA PLATAFORMA
// ===================================

const CONFIG_APP = {
    nombre: "FormuJANDK",
    nombreCorto: "FormuJANDK",
    descripcion: "Plataforma inteligente de formularios",
    correo: "jandk1028@hotmail.com",

    colores: {
    principal: "#7C3AED",
    secundario: "#4C1D95",
    fondo: "#F8F7FF",
    texto: "#1E1B4B",
    exito: "#059669"
}
};

// AGREGAR DEBAJO
document.addEventListener("DOMContentLoaded", () => {
    const titulo = document.getElementById("tituloPagina");

    if (titulo) {
        document.title = CONFIG_APP.nombre + " | Administración";
    }
});

// ===================================
// APLICAR COLORES DE LA PLATAFORMA
// ===================================

document.documentElement.style.setProperty(
    "--color-principal",
    CONFIG_APP.colores.principal
);

document.documentElement.style.setProperty(
    "--color-secundario",
    CONFIG_APP.colores.secundario
);

document.documentElement.style.setProperty(
    "--color-fondo",
    CONFIG_APP.colores.fondo
);

document.documentElement.style.setProperty(
    "--color-texto",
    CONFIG_APP.colores.texto
);

document.documentElement.style.setProperty(
    "--color-exito",
    CONFIG_APP.colores.exito
);