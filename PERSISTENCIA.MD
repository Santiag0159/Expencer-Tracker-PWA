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

---

## Pruebas Offline - US #6 (PWA)

| # | Prueba | Resultado en PWA | Evidencia |
| --- | --- | --- | --- |
| 1 | Sin conexión, crear un gasto. ¿Aparece en el listado? | Sí, aparece inmediatamente en el listado desde la caché local de Firestore (Optimistic UI). | ![Prueba 1](./capturas/prueba1.png) |
| 2 | Volver a conectar. ¿Aparece en Firestore y en la otra app? | Sí, al recuperar la conexión se sincroniza automáticamente con Firestore y aparece en tiempo real en otra sesión/app. | ![Prueba 2](./capturas/prueba2.png) |
| 3 | Sin conexión, crear un gasto, cerrar la app y volver a abrirla con conexión. ¿Se conservó? | Sí, el gasto se conserva tras cerrar la pestaña y se sincroniza automáticamente al volver a abrir la app con conexión. | ![Prueba 3](./capturas/prueba3.png) / [Ver video Prueba 3](./capturas/prueba3.mp4) |
| 4 | Sin conexión, abrir la app desde cero (recargar en Offline). ¿Se ven los gastos? | Sí, el Service Worker (`vite-plugin-pwa`) sirve el App Shell desde caché y Firestore recupera los gastos persistidos en IndexedDB. | [Ver video Prueba 4](./capturas/prueba4.mp4) |

### Análisis técnico: ¿Por qué la Prueba 3 da resultados distintos entre PWA y React Native?

En la **PWA**, Firestore está inicializado con `persistentLocalCache({})`, lo que guarda tanto la caché de lectura como la cola de escrituras pendientes (*Sync Queue*) en **IndexedDB** dentro del disco del navegador. Por eso, al cerrar la pestaña sin conexión, el gasto pendiente sobrevive y se sincroniza automáticamente en cuanto se vuelve a abrir la app con internet.

En **React Native**, en cambio, el SDK web de Firebase inicializado con `getFirestore(app)` utiliza **caché en memoria (RAM)** por defecto (ya que IndexedDB no existe en ese entorno). Mientras la app permanece abierta (Pruebas 1 y 2) los cambios offline se mantienen y sincronizan, pero al cerrarla por completo desde el selector de apps (Prueba 3) la memoria se libera y cualquier escritura que no alcanzó a enviarse se pierde.