// Configuración de la app. Se carga antes que app.js.
// La clave es la pública (anon). Si supabaseUrl queda vacío, la app funciona en "modo local": los datos se
// guardan solo en este navegador (sirve para probar, no para compartir).
window.CONFIG = {
  supabaseUrl: "https://ievkuapllwsfciuyzmrb.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlldmt1YXBsbHdzZmNpdXl6bXJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NjMyNDMsImV4cCI6MjExMTUzOTI0M30.SqUblmM-w1JW1MP53hyZ76gKPleaqb625vRFbeAsD6o",

  // Código de dos dígitos de cada uno. Cambiarlos acá si hace falta.
  personas: [
    { id: "julian", nombre: "Julián Vera", codigo: "47" },
    { id: "matias-o", nombre: "Matías Ottavi", codigo: "82" },
    { id: "martin", nombre: "Martín Ottavi", codigo: "19" },
    { id: "andres", nombre: "Andrés Villaverde", codigo: "63" },
    { id: "javier", nombre: "Javier Ricco", codigo: "35" },
    { id: "matias-p", nombre: "Matías Palermo", codigo: "22" },
  ],

  // El que se fue antes: solo entra en los gastos que lo incluyen a mano.
  opcional: "martin",
};
