# AGENTS.md

## Ramas

Nunca se trabaja directamente en `main`: cada push a `main` actualiza el backend en producción (Railway).

1. Antes de cambiar archivos, crea una rama desde `main` actualizada: `feature/<LoQueEstamosCambiando>`, por ejemplo `feature/TareasDesdeClaude`. Una rama por funcionalidad.
2. Todos los commits de ese cambio van en su rama.
3. Se prueba en local desde la rama: tipos, lint, pruebas y la funcionalidad en pantalla.
4. El merge a `main` se hace solo cuando la funcionalidad está probada y el usuario la aprueba.
5. Después del merge se publica el frontend (Cloudflare Pages) desde `main` y se borra la rama.
