/* BANCO UNIFICADO DE DESAFÍOS (alarma + English Quest).
   Cada desafío:
     id  identificador estable (no lo cambies: el progreso se guarda con él)
     p   podcast 1, 2 o 3
     t   tipo: mc (alternativas) · fix (elegir la versión correcta) · gap (completar escribiendo) · order (ordenar palabras)
     d   dificultad 1-3
     k   palabras/estructuras objetivo (coinciden con las claves del diccionario)
     q   enunciado · o alternativas · a índice de la correcta · ok respuestas aceptadas (gap/order) · w palabras en orden (order)
     tr  traducción · x explicación (español) · c confusión típica
     ad  true = ejemplo adaptado (no es cita textual del podcast) · daily true = transferencia a la vida cotidiana
   Para ampliar el banco agrega objetos con EQ.add([...]) en cualquier archivo content-bank-*.js. */
(function (G) {
  'use strict';
  const EQ = G.EQ = G.EQ || {};
  EQ.bank = EQ.bank || [];
  EQ.add = list => { list.forEach(c => EQ.bank.push(c)); };
})(window);
