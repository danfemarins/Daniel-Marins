# DF-OS: portfólio de Daniel Felipe

Vite + Three.js + WebAudio. O site é uma sessão de terminal cyberpunk:

- **Boot** com escolha de som, log de inicialização e "ACESSO CONCEDIDO".
- **Rosto binário 3D**: ~9 mil dígitos 0/1 gerados a partir da foto (`public/img/face-map.png`), com mira de reconhecimento facial, varredura, glitch e repulsão do mouse. Clique no rosto para "escanear".
- **Coreografia por rolagem**: as partículas viram escudo, servidores, globo, `>_` e cadeado conforme a seção.
- **Console estilo Quake**: tecla `~` (ou o botão `>_`). Comandos: `help`, `whoami`, `projetos`, `nmap`, `hack`, `matrix`, `theme ciano|magenta|amber|verde`, `sudo hire daniel`…
- **Sons sintetizados** (sem arquivos de áudio), ligáveis no botão "som".
- **Contato** por formulário (Netlify Forms). O e-mail não aparece no site.

## Rodar localmente
```
npm install
npm run dev
```

## Publicar no Netlify
O `netlify.toml` já define `npm run build` e a pasta `dist`. Depois do deploy:
1. Netlify → Site → **Forms**: o formulário "contato" aparece sozinho.
2. Forms → **Form notifications** → *Email notification*: coloque seu e-mail para receber as mensagens.

## Onde editar
- Textos e seções: `index.html`
- Comandos do terminal: `src/terminal.js`
- Formas 3D e efeitos: `src/scene.js`
- Posição/forma do 3D por seção: `KEYS` em `src/main.js`
- Sons: `src/sound.js`
- Cores e temas: topo de `src/style.css`
