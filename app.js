// Dirección del servidor. En el Paso 8 solo cambiaremos esta línea.
const API_URL = "https://mis-notas-api-d82f.onrender.com";

const seccionAuth = document.querySelector("#seccion-auth");
const seccionNotas = document.querySelector("#seccion-notas");
const inputEmail = document.querySelector("#email");
const inputPassword = document.querySelector("#password");
const btnLogin = document.querySelector("#btn-login");
const btnRegistro = document.querySelector("#btn-registro");
const mensajeAuth = document.querySelector("#mensaje-auth");
const usuarioEmail = document.querySelector("#usuario-email");
const btnSalir = document.querySelector("#btn-salir");

const input = document.querySelector("#nota");
const boton = document.querySelector("#agregar");
const lista = document.querySelector("#lista");

let notas = [];

// ---------- Token ----------
function obtenerToken() {
  return localStorage.getItem("token");
}

function guardarSesion(token, email) {
  localStorage.setItem("token", token);
  localStorage.setItem("email", email);
}

function cerrarSesion() {
  localStorage.removeItem("token");
  localStorage.removeItem("email");
  notas = [];
  mostrarPantalla();
}

// ---------- fetch con token ----------
// Añade el token a cada petición y, si el servidor dice 401, cierra la sesión
async function fetchConToken(ruta, opciones = {}) {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${obtenerToken()}`,
      ...opciones.headers,
    },
  });

  if (respuesta.status === 401) {
    cerrarSesion();
    throw new Error("Sesión caducada");
  }
  return respuesta;
}

// ---------- Pantallas ----------
function mostrarPantalla() {
  const haySesion = Boolean(obtenerToken());
  seccionAuth.hidden = haySesion;
  seccionNotas.hidden = !haySesion;

  if (haySesion) {
    usuarioEmail.textContent = localStorage.getItem("email");
    cargarNotas();
  } else {
    lista.innerHTML = "";
  }
}

// ---------- Registro y login ----------
async function enviarCredenciales(ruta) {
  const email = inputEmail.value.trim();
  const password = inputPassword.value;
  mensajeAuth.textContent = "";

  if (!email || !password) {
    mensajeAuth.textContent = "Escribe email y contraseña";
    return null;
  }

  try {
    const respuesta = await fetch(`${API_URL}${ruta}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mensajeAuth.textContent = datos.error || "Error";
      return null;
    }
    return { datos, email };
  } catch (error) {
    console.error(error);
    mensajeAuth.textContent = "No se pudo conectar con el servidor";
    return null;
  }
}

async function iniciarSesion() {
  const resultado = await enviarCredenciales("/login");
  if (!resultado) return;

  guardarSesion(resultado.datos.token, resultado.email.toLowerCase());
  inputPassword.value = "";
  mostrarPantalla();
}

async function registrarse() {
  const resultado = await enviarCredenciales("/registro");
  if (!resultado) return;

  // Tras registrarse, iniciamos sesión automáticamente
  await iniciarSesion();
}

// ---------- Notas ----------
async function cargarNotas() {
  try {
    const respuesta = await fetchConToken("/notas");
    if (!respuesta.ok) throw new Error("Error al cargar las notas");
    notas = await respuesta.json();
    mostrar();
  } catch (error) {
    console.error(error);
  }
}

function mostrar() {
  lista.innerHTML = "";

  notas.forEach((nota) => {
    const li = document.createElement("li");
    li.textContent = nota.texto + " ";

    const btnBorrar = document.createElement("button");
    btnBorrar.textContent = "Borrar";
    btnBorrar.addEventListener("click", () => borrarNota(nota.id));

    li.appendChild(btnBorrar);
    lista.appendChild(li);
  });
}

async function agregarNota() {
  const texto = input.value.trim();
  if (texto === "") {
    alert("Escribe algo primero");
    return;
  }

  try {
    const respuesta = await fetchConToken("/notas", {
      method: "POST",
      body: JSON.stringify({ texto }),
    });
    if (!respuesta.ok) throw new Error("Error al guardar la nota");

    notas.push(await respuesta.json());
    mostrar();
    input.value = "";
  } catch (error) {
    console.error(error);
  }
}

async function borrarNota(id) {
  try {
    const respuesta = await fetchConToken(`/notas/${id}`, { method: "DELETE" });
    if (!respuesta.ok) throw new Error("Error al borrar la nota");

    notas = notas.filter((nota) => nota.id !== id);
    mostrar();
  } catch (error) {
    console.error(error);
  }
}

// ---------- Eventos ----------
btnLogin.addEventListener("click", iniciarSesion);
btnRegistro.addEventListener("click", registrarse);
btnSalir.addEventListener("click", cerrarSesion);
boton.addEventListener("click", agregarNota);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") agregarNota();
});

inputPassword.addEventListener("keydown", (event) => {
  if (event.key === "Enter") iniciarSesion();
});

mostrarPantalla();