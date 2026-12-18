const input = document.querySelector("#nota");
const boton = document.querySelector("#agregar");
const lista = document.querySelector("#lista");

let notas = JSON.parse(localStorage.getItem("notas")) || [];

function guardar() {
  localStorage.setItem("notas", JSON.stringify(notas));
}

function mostrar() {
  lista.innerHTML = "";

  notas.forEach((texto, indice) => {
    const li = document.createElement("li");
    li.textContent = texto + " ";

    const btnBorrar = document.createElement("button");
    btnBorrar.textContent = "Borrar";

    btnBorrar.addEventListener("click", () => {
      notas.splice(indice, 1);
      guardar();
      mostrar();
    });

    li.appendChild(btnBorrar);
    lista.appendChild(li);
  });
}

function agregarNota() {
  const texto = input.value;

  if (texto === "") {
    alert("Escribe algo primero");
    return;
  }

  notas.push(texto);
  guardar();
  mostrar();
  input.value = "";
}

boton.addEventListener("click", agregarNota);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    agregarNota();
  }
});

mostrar();