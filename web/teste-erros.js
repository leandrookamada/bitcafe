addEventListener('error', e => { document.getElementById('r').textContent = `FALHOU\n${e.message} (${e.filename}:${e.lineno})`; });
addEventListener('unhandledrejection', e => { document.getElementById('r').textContent = `FALHOU\n${e.reason?.stack}`; });
