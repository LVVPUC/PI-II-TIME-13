const campoComentario = document.querySelector('#campo-comentario');
const aviso = document.querySelector('#aviso');

// Seleciona os elementos do HTML
campoComentario.addEventListener('input', () => {
    const valor = campoComentario.value;

    // Condição 1: Se estiver vazio
    if (valor.length === 0) {
        aviso.textContent = "O campo não pode ficar vazio.";
        aviso.className = "mensagem erro";
    } 
    // Condição 2: Se não cumprir o requisito (menos de 8 caracteres)
    else if (valor.length < 20) {
        aviso.textContent = `Faltam ${20 - valor.length} caracteres.`;
        aviso.className = "mensagem erro";
    } 
    // Condição 3: Requisito cumprido!
    else if (valor.length > 300) {
        aviso.textContent = `Número de caracteres se excedeu por ${valor.length - 300}`;
    }
    else {
        aviso.textContent = "";
    }
});