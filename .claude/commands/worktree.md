---
description: Crea un worktree en .trees/ y ejecuta en él las instrucciones recibidas
argument-hint: <instrucciones a ejecutar en el worktree>
disable-model-invocation: true
allowed-tools: Bash(git worktree add:*), Bash(git worktree list:*), Bash(git branch --list:*), Bash(git status:*)
---

Instrucciones recibidas:

<instrucciones>
$ARGUMENTS
</instrucciones>

Si están vacías, pregunta qué hay que hacer y no crees nada todavía.

1. **Nombre.** Dedúcelo del requerimiento: kebab-case, de 1 a 3 palabras, sin
   acentos ni ñ, y descriptivo (p. ej. `pause`, `table-records`). Comprueba con
   `git worktree list` y `git branch --list` que no exista ya un worktree o una
   rama con ese nombre. Si existe, elige otro más específico.
2. **Creación.** Desde la raíz del checkout principal, ejecuta
   `git worktree add .trees/<nombre>`. Esto crea la rama `<nombre>` desde el HEAD
   actual. Si falla, muestra el error y detente: no uses `--force` ni borres nada.
   Si hay cambios sin commitear en el checkout principal, avisa de que no
   estarán en el worktree.
3. **Entrada.** Cambia la sesión al worktree con la herramienta EnterWorktree,
   pasando `path: .trees/<nombre>` (no `name`, que crearía otro). Si no está
   disponible o falla, trabaja con rutas absolutas dentro del worktree.
4. **Ejecución.** Empieza de inmediato con las instrucciones, sin pedir
   confirmación. Lee y modifica solo archivos del worktree, nunca los del
   checkout principal.
5. **Cierre.** Resume los cambios e indica la ruta y la rama. No hagas commit,
   merge ni push, ni elimines el worktree, salvo que las instrucciones lo pidan.
