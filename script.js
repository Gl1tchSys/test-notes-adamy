
/* =========================================
   CONEXIÓN CON SUPABASE
========================================= */

import { supabase } from "./supabase.js";


/* =========================================
   ELEMENTOS DEL HTML
========================================= */

// Pantallas
const loginView = document.getElementById("loginView");
const notesView = document.getElementById("notesView");
const noteEditor = document.getElementById("noteEditor");
const noteDetail = document.getElementById("noteDetail");

// Inicio de sesión
const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginMessage = document.getElementById("loginMessage");

// Botones principales
const newNoteButton = document.getElementById("newNoteButton");
const cancelNoteButton = document.getElementById("cancelNoteButton");
const saveNoteButton = document.getElementById("saveNoteButton");

// Campos del editor
const noteTitle = document.getElementById("noteTitle");
const noteContent = document.getElementById("noteContent");

// Contenedor de notas
const notesContainer = document.getElementById("notesContainer");

// Vista individual
const backToNotesButton = document.getElementById("backToNotesButton");
const openedNoteTitle = document.getElementById("openedNoteTitle");
const openedNoteContent = document.getElementById("openedNoteContent");
const editNoteButton = document.getElementById("editNoteButton");
const deleteNoteButton = document.getElementById("deleteNoteButton");

// Documento individual
const noteDocument = document.querySelector(".note-document");


/* =========================================
   VARIABLES DEL PROGRAMA
========================================= */

let notes = [];

let editingNoteId = null;
let currentNoteId = null;
let currentUser = null;


/* =========================================
   CAMBIAR ENTRE PANTALLAS
========================================= */

function showScreen(screen) {

    loginView.hidden = true;
    notesView.hidden = true;
    noteEditor.hidden = true;
    noteDetail.hidden = true;

    screen.hidden = false;

}


/* =========================================
   INICIAR SESIÓN
========================================= */

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    loginMessage.textContent = "Iniciando sesión...";
    loginMessage.style.color = "#356A8A";

    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {

        loginMessage.textContent =
            "No se pudo iniciar sesión. Revisa tu correo y contraseña.";

        loginMessage.style.color = "#B94A68";

        console.error("Error al iniciar sesión:", error);

        return;

    }

    currentUser = data.user;

    loginPassword.value = "";
    loginMessage.textContent = "";

    await loadNotesFromSupabase();

});


/* =========================================
   RECUPERAR NOTAS DESDE SUPABASE
========================================= */

async function loadNotesFromSupabase() {

    if (!currentUser) {
        return;
    }

    notesContainer.textContent = "Cargando notas...";

    const { data, error } = await supabase
        .from("notes")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Error al recuperar las notas:", error);

        alert("No se pudieron cargar las notas.");

        return;

    }

    notes = data;

    renderNotes();

    showScreen(notesView);

}


/* =========================================
   ABRIR EL EDITOR PARA UNA NOTA NUEVA
========================================= */

newNoteButton.addEventListener("click", function() {

    editingNoteId = null;

    noteTitle.value = "";
    noteContent.value = "";

    noteEditor.querySelector("h3").textContent = "Nueva nota";

    saveNoteButton.textContent = "Guardar nota";

    showScreen(noteEditor);

    noteTitle.focus();

});


/* =========================================
   CANCELAR LA CREACIÓN O EDICIÓN
========================================= */

cancelNoteButton.addEventListener("click", function() {

    if (editingNoteId !== null) {

        showScreen(noteDetail);

    } else {

        showScreen(notesView);

    }

    noteTitle.value = "";
    noteContent.value = "";

    editingNoteId = null;

});


/* =========================================
   GUARDAR UNA NOTA EN SUPABASE
========================================= */

saveNoteButton.addEventListener("click", async function() {

    const title = noteTitle.value.trim();
    const content = noteContent.value.trim();

    if (title === "" || content === "") {

        alert("Por favor, completa el título y el contenido.");

        return;

    }

    if (!currentUser) {

        alert("Debes iniciar sesión para guardar notas.");

        return;

    }

    const wasEditing = editingNoteId !== null;

    saveNoteButton.disabled = true;
    saveNoteButton.textContent = "Guardando...";

    try {

        // SI ESTAMOS EDITANDO UNA NOTA

        if (wasEditing) {

            const { error } = await supabase
                .from("notes")
                .update({
                    title: title,
                    content: content
                })
                .eq("id", editingNoteId)
                .eq("user_id", currentUser.id);

            if (error) {
                throw error;
            }

            const savedNoteId = editingNoteId;

            editingNoteId = null;

            await loadNotesFromSupabase();

            openNote(savedNoteId);

        } else {

            // SI ESTAMOS CREANDO UNA NOTA NUEVA

            const { error } = await supabase
                .from("notes")
                .insert({
                    title: title,
                    content: content,
                    user_id: currentUser.id
                });

            if (error) {
                throw error;
            }

            await loadNotesFromSupabase();

        }

        noteTitle.value = "";
        noteContent.value = "";

        editingNoteId = null;

    } catch (error) {

        console.error("Error al guardar la nota:", error);

        alert("No se pudo guardar la nota. Inténtalo nuevamente.");

    } finally {

        saveNoteButton.disabled = false;

        saveNoteButton.textContent = wasEditing
            ? "Guardar cambios"
            : "Guardar nota";

    }

});


/* =========================================
   MOSTRAR LAS NOTAS EN LA PANTALLA
========================================= */

function renderNotes() {

    notesContainer.innerHTML = "";

    if (notes.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "Todavía no hay notas. ¡Crea tu primera idea! ♡";

        notesContainer.appendChild(emptyMessage);

        return;

    }

    notes.forEach(function(note, index) {

        const noteCard = document.createElement("article");

        noteCard.classList.add("note-card");

        // Alternar colores

        if (index % 2 === 0) {

            noteCard.classList.add("note-blue");

        } else {

            noteCard.classList.add("note-pink");

        }

        noteCard.setAttribute("tabindex", "0");
        noteCard.setAttribute("role", "button");
        noteCard.setAttribute("aria-label", "Abrir nota: " + note.title);

        // Título

        const titleElement = document.createElement("h3");

        titleElement.textContent = note.title;

        // Contenido

        const contentElement = document.createElement("p");

        contentElement.textContent = note.content;

        noteCard.appendChild(titleElement);
        noteCard.appendChild(contentElement);

        // Abrir con clic

        noteCard.addEventListener("click", function() {

            openNote(note.id);

        });

        // Abrir con teclado

        noteCard.addEventListener("keydown", function(event) {

            if (event.key === "Enter" || event.key === " ") {

                event.preventDefault();

                openNote(note.id);

            }

        });

        notesContainer.appendChild(noteCard);

    });

}


/* =========================================
   ABRIR UNA NOTA INDIVIDUAL
========================================= */

function openNote(noteId) {

    const selectedNote = notes.find(function(note) {

        return note.id === noteId;

    });

    if (!selectedNote) {
        return;
    }

    currentNoteId = noteId;

    openedNoteTitle.textContent = selectedNote.title;

    openedNoteContent.textContent = selectedNote.content;

    // Determinar el color de la nota

    const noteIndex = notes.indexOf(selectedNote);

    noteDocument.classList.remove("note-blue", "note-pink");

    if (noteIndex % 2 === 0) {

        noteDocument.classList.add("note-blue");

    } else {

        noteDocument.classList.add("note-pink");

    }

    showScreen(noteDetail);

}


/* =========================================
   VOLVER A LA LISTA DE NOTAS
========================================= */

backToNotesButton.addEventListener("click", function() {

    showScreen(notesView);

    currentNoteId = null;

});


/* =========================================
   EDITAR UNA NOTA
========================================= */

editNoteButton.addEventListener("click", function() {

    const selectedNote = notes.find(function(note) {

        return note.id === currentNoteId;

    });

    if (!selectedNote) {
        return;
    }

    editingNoteId = selectedNote.id;

    noteTitle.value = selectedNote.title;
    noteContent.value = selectedNote.content;

    noteEditor.querySelector("h3").textContent = "Editar nota";

    saveNoteButton.textContent = "Guardar cambios";

    showScreen(noteEditor);

    noteTitle.focus();

});


/* =========================================
   ELIMINAR UNA NOTA DE SUPABASE
========================================= */

deleteNoteButton.addEventListener("click", async function() {

    const selectedNote = notes.find(function(note) {

        return note.id === currentNoteId;

    });

    if (!selectedNote) {
        return;
    }

    const confirmation = confirm(
        "¿Estás seguro de que quieres eliminar la nota '" +
        selectedNote.title +
        "'?"
    );

    if (!confirmation) {
        return;
    }

    deleteNoteButton.disabled = true;

    try {

        const { error } = await supabase
            .from("notes")
            .delete()
            .eq("id", currentNoteId)
            .eq("user_id", currentUser.id);

        if (error) {
            throw error;
        }

        currentNoteId = null;

        await loadNotesFromSupabase();

    } catch (error) {

        console.error("Error al eliminar la nota:", error);

        alert("No se pudo eliminar la nota.");

    } finally {

        deleteNoteButton.disabled = false;

    }

});


/* =========================================
   COMPROBAR SI YA EXISTE UNA SESIÓN
========================================= */

async function initializeApp() {

    showScreen(loginView);

    const { data, error } = await supabase.auth.getSession();

    if (error) {

        console.error("Error al comprobar la sesión:", error);

        return;

    }

    if (data.session) {

        currentUser = data.session.user;

        await loadNotesFromSupabase();

    } else {

        showScreen(loginView);

    }

}


// Detectar si la sesión se cierra desde otro lugar

supabase.auth.onAuthStateChange(function(event) {

    if (event === "SIGNED_OUT") {

        currentUser = null;
        notes = [];

        showScreen(loginView);

    }

});


/* =========================================
   INICIAR LA APLICACIÓN
========================================= */

initializeApp();
