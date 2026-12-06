# Persistencia Local - Expense Tracker

## Claves de almacenamiento unificadas

Tanto la PWA (`localStorage`) como la aplicación móvil (`AsyncStorage`) utilizan las mismas claves para mantener consistencia entre plataformas:

* `@expensetracker/expenses`: listado serializado de gastos.
* `@expensetracker/settings`: preferencias del usuario en la pantalla de Ajustes.

## ¿Por qué la inicialización síncrona funciona en `localStorage` y no en `AsyncStorage`?

En la **PWA**, `window.localStorage` ofrece una **API síncrona**: `localStorage.getItem()` bloquea la ejecución unos microsegundos y devuelve el string almacenado de forma inmediata. Gracias a eso, en React se puede pasar una función inicializadora a `useState(loadInitialExpenses)`:

* El estado nace ya hidratado en el **primer render**, sin parpadeos ni estados vacíos intermedios.
* `isLoaded` puede mantenerse en `true` desde el inicio.
* No existe riesgo de que un `useEffect` de guardado sobrescriba los datos reales con un estado inicial vacío antes de terminar la lectura.
* Al envolver `JSON.parse()` en un bloque `try/catch`, si el navegador contiene JSON corrupto la aplicación no se rompe y vuelve de forma segura a los valores por defecto.

En **React Native**, en cambio, `AsyncStorage` tiene una **API asíncrona basada en Promesas** (`await AsyncStorage.getItem()`), ya que se comunica con el almacenamiento nativo del dispositivo a través del puente nativo sin bloquear el hilo de interfaz:

* `useState` **no acepta funciones `async`** (si se le pasa una, guardaría una `Promise` en lugar de los datos).
* Por eso la hidratación debe hacerse dentro de un `useEffect` después del primer render, arrancando con `isLoaded = false` (mostrando un `ActivityIndicator`) y bloqueando el `useEffect` de escritura hasta que `isLoaded` pase a `true`, evitando así pisar los datos guardados con el arreglo inicial.