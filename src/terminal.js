import { sfx } from './sound.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROJECTS = [
  ['Genesis Recon', 'PROD', 'IA em tempo real que detecta armas em vídeo', 'https://genesisrecon.com.br/'],
  ['Painel Recon', 'DEV ', 'gestão dos dispositivos IoT do Genesis Recon', ''],
  ['Genesis Chatbot IA', 'PROD', 'atendimento no WhatsApp com n8n + Gemini', ''],
  ['Portal Genesis RS', 'PROD', 'portal com vitrine, blog, console de APIs e IA', 'https://portalgenesisrs.com.br/'],
];
const PERSONAL = [
  ['Radar Ciber Brasil', 'notícias de ataques, CVEs e ferramentas de segurança', 'https://radar-ciber-brasil.web.app'],
  ['Igreja On', 'plataforma com cultos, estudos e discipulado', 'https://igrejaon.com.br/'],
  ['Igreja PDD', 'site da Igreja Projeto de Deus', 'https://igrejaprojetodedeus.com/'],
  ['Spitch', 'assistente de voz para Windows', ''],
  ['Kort', 'editor de vídeo com IA', ''],
  ['Aurora', 'assistente de IA para VRChat', ''],
  ['Hikari', 'catálogo de animes e mangás', ''],
  ['Voice AWS', 'comandos de voz para a AWS', 'https://github.com/danfemarins/command_voice_aws_service'],
];
const CERTS = {
  cloud_security: 'Azure: operações de segurança, identidade e acesso, rede e aplicativos (Escola do Trabalhador 4.0 | Microsoft)',
  ofensiva_defensiva: 'CTF Operação Curupira 3.0, Ethical Hacker, Network Defense, Endpoint Security',
  governanca: 'ISO/IEC 27001 Associate, Analista de Cibersegurança (Governança), Cybersecurity Awareness',
  devops_ia: 'Engenharia de Prompt & Agents e Skills, DevOps & Agile Culture, Cybersecurity (FIAP)',
};
const SKILLS = {
  seguranca: 'pentest, kali, metasploit, burp suite, wireshark, nmap, osint, hardening, lgpd/iso 27001',
  cloud_devops: 'azure, aws, google cloud, docker, kubernetes, github actions, ci/cd, linux',
  dev: 'python, fastapi, django, typescript, node.js, react, next.js, vue, mysql, mongodb',
  ia_automacao: 'opencv, tensorflow, n8n, gemini, supabase',
};
const SECTIONS = { inicio: 'inicio', home: 'inicio', sobre: 'sobre', about: 'sobre', experiencia: 'experiencia', exp: 'experiencia', projetos: 'projetos', projects: 'projetos', github: 'github', skills: 'competencias', competencias: 'competencias', certificacoes: 'certificacoes', certs: 'certificacoes', terminal: 'terminal', contato: 'contato', contact: 'contato' };

export function createTerminal({ body, form, input, shortcuts, hooks, prompt = 'visitante@df-os:~$' }) {
  const history = [];
  let hIdx = -1;
  let busy = false;
  let booted = false;

  const print = (html, cls = 'out') => {
    const p = document.createElement('p');
    p.className = `ln ${cls}`;
    p.innerHTML = html;
    body.appendChild(p);
    body.scrollTop = body.scrollHeight;
    return p;
  };
  const lines = async (arr, delay = 40) => {
    for (const l of arr) {
      if (Array.isArray(l)) print(l[0], l[1]); else print(l);
      sfx.line();
      if (delay) await sleep(delay);
    }
  };
  const bar = async (label, ms = 900) => {
    const p = print('');
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      p.innerHTML = `${esc(label)} <span class="c1">[${'█'.repeat(i)}${'░'.repeat(steps - i)}]</span> ${Math.round((i / steps) * 100)}%`;
      sfx.key();
      await sleep(ms / steps);
    }
  };

  const cmds = {
    help: { d: 'lista os comandos', run: () => lines([
      ['<span class="c1">comandos disponíveis</span>'],
      ...Object.entries(cmds).filter(([, c]) => c.d).map(([k, c]) => `  <span class="c2">${k.padEnd(14)}</span><span class="dim">${c.d}</span>`),
      ['<span class="dim">↑ ↓ histórico · tab autocompleta · ctrl+l limpa · ~ abre/fecha o console</span>'],
    ], 12) },
    whoami: { d: 'quem é o Daniel', run: () => lines([
      '<span class="c1">Daniel Felipe</span> · DevSecOps Engineer · Rio de Janeiro, BR',
      'formação em Defesa Cibernética. segurança ofensiva + defensiva, cloud, CI/CD e automação com IA.',
      '<span class="dim">atual: Gerente de Suporte Técnico @ GPS Rotas · Comitê Público @ IDCiber</span>',
    ]) },
    projetos: { d: 'projetos da empresa e pessoais', run: () => lines([
      '<span class="dim">STATUS  NOME                 DESCRIÇÃO</span>',
      ...PROJECTS.map(([n, st, d, u]) => `<span class="${st === 'PROD' ? 'ok' : 'warn'}">[${st}]</span>  <span class="c2">${esc(n.padEnd(20))}</span> ${esc(d)}${u ? ` <a href="${u}" target="_blank" rel="noopener">↗</a>` : ''}`),
      '<span class="dim">PESSOAIS</span>',
      ...PERSONAL.map(([n, d, u]) => `<span class="c1">[LAB ]</span>  <span class="c2">${esc(n.padEnd(20))}</span> ${esc(d)}${u ? ` <a href="${u}" target="_blank" rel="noopener">↗</a>` : ''}`),
    ], 70) },
    certificacoes: { d: 'certificações', run: () => lines(Object.entries(CERTS).map(([k, v]) => `<span class="c1">${k}:</span> ${esc(v)}`), 60) },
    skills: { d: 'stack técnica', run: () => lines(Object.entries(SKILLS).map(([k, v]) => `<span class="c1">${k}:</span> ${esc(v)}`), 60) },
    experiencia: { d: 'histórico profissional', run: () => lines([
      '<span class="c3">*</span> <span class="c1">a3f9c21</span> <span class="c2">(HEAD)</span> Gerente de Suporte Técnico @ GPS Rotas <span class="dim">2024–hoje</span>',
      '<span class="c3">*</span> <span class="c1">7be1d04</span> Membro do Comitê Público @ IDCiber <span class="dim">2025–hoje</span>',
      '<span class="c3">*</span> <span class="c1">19c0e8f</span> Analista Cloud @ GPS Rotas Seguras <span class="dim">2023–2024</span>',
      '<span class="c3">*</span> <span class="c1">0d3f001</span> Formação em Defesa Cibernética',
    ], 80) },
    github: { d: 'repositórios públicos', run: () => lines([
      'github.com/<a href="https://github.com/danfemarins" target="_blank" rel="noopener">danfemarins</a>',
      '  OSINT · face_recognition · command_voice_aws_service · translate · imobi-site',
    ]) },
    contato: { d: 'abre o canal seguro', run: async () => { await lines(['<span class="ok">[✓]</span> abrindo canal seguro…']); hooks.goto?.('contato'); } },
    cv: { d: 'currículo completo', run: () => lines(['currículo completo e recomendações no LinkedIn:', '<a href="https://www.linkedin.com/in/daniel-felipe-8122711b9" target="_blank" rel="noopener">linkedin.com/in/daniel-felipe</a>']) },
    nmap: { d: 'escaneia o host (simulado)', run: async () => {
      await lines(['Starting Nmap 7.94', 'Nmap scan report for df-os.local (10.0.13.37)'], 220);
      await lines([
        '<span class="dim">PORT      STATE   SERVICE</span>',
        '22/tcp    <span class="ok">open</span>    ssh      <span class="dim">key-only · fail2ban</span>',
        '80/tcp    <span class="err">closed</span>  http     <span class="dim">redirect → 443</span>',
        '443/tcp   <span class="ok">open</span>    https    <span class="dim">TLS 1.3 · HSTS</span>',
        '5678/tcp  <span class="ok">open</span>    n8n      <span class="dim">atrás do WAF</span>',
        '<span class="c1">1 host up. 0 vulnerabilidades críticas.</span>',
      ], 110);
    } },
    hack: { d: 'invade o mainframe', run: async () => {
      hooks.glitch?.();
      await lines(['<span class="dim">[*] iniciando ataque de força bruta…</span>'], 200);
      await bar('quebrando hash', 1100);
      await bar('escalando privilégios', 800);
      sfx.granted();
      await lines(['<span class="ok">[✓] ACESSO ROOT CONCEDIDO</span>', '<span class="dim">brincadeira. aqui é só ética. para pentest de verdade, digite</span> <span class="c2">contato</span>'], 120);
    } },
    scan: { d: 'escaneia o núcleo 3D', run: () => { hooks.burst?.(); sfx.scan(); print('<span class="c2">[*] pulso enviado ao núcleo de partículas.</span>'); } },
    matrix: { d: '???', run: async () => {
      hooks.preloadVoices?.();
      hooks.glitch?.();
      await lines([
        '<span class="c1">[ conexão interceptada ]</span>',
        'você está diante de uma escolha, visitante.',
        '<span class="dim">não existe volta.</span>',
      ], 420);
      print('<span class="pills"><button type="button" class="pill red" data-pill="red">● pílula vermelha</button><button type="button" class="pill blue" data-pill="blue">● pílula azul</button></span>');
      print('<span class="dim">clique numa pílula ou digite</span> <span class="err">vermelha</span> <span class="dim">/</span> <span class="c1">azul</span>');
    } },
    vermelha: { run: () => { print('<span class="err">[!] você escolheu a verdade.</span>'); hooks.pill?.('red'); } },
    azul: { run: () => { print('<span class="c1">[✓] você escolheu ficar.</span>'); hooks.pill?.('blue'); } },
    theme: { d: 'theme ciano | magenta | amber | verde', run: (a) => {
      const ok = hooks.theme?.(a[0]);
      if (ok) { sfx.ok(); print(`tema <span class="c1">${esc(a[0])}</span> aplicado.`); }
      else print('uso: theme ciano | magenta | amber | verde', 'err');
    } },
    som: { d: 'som on | off', run: (a) => { const on = hooks.sound?.(a[0] === undefined ? null : a[0] !== 'off'); print(`som ${on ? '<span class="ok">ligado</span>' : '<span class="dim">desligado</span>'}`); } },
    cd: { d: 'navega: cd projetos', run: (a) => {
      const s = SECTIONS[(a[0] || 'inicio').toLowerCase()];
      if (!s) { sfx.denied(); return print(`cd: ${esc(a[0])}: diretório não encontrado`, 'err'); }
      print(`<span class="dim">→ /${s}</span>`);
      hooks.goto?.(s);
    } },
    ls: { d: 'lista arquivos', run: () => print('<span class="c2">sobre/  experiencia/  projetos/  github/  competencias/  certificacoes/  contato/</span>  curriculo.txt  .segredo') },
    cat: { d: 'lê um arquivo', run: (a) => {
      const f = (a[0] || '').toLowerCase();
      if (f.startsWith('curriculo')) return cmds.whoami.run();
      if (f === '.segredo') return print('<span class="c3">tente:</span> <span class="c2">sudo hire daniel</span> · <span class="c2">matrix</span> · código konami ↑↑↓↓←→←→BA');
      sfx.denied();
      print(`cat: ${esc(a[0] || '')}: arquivo não encontrado`, 'err');
    } },
    clear: { d: 'limpa a tela', run: () => { body.innerHTML = ''; } },
    sudo: { run: async (a) => {
      if (a.join(' ').toLowerCase() === 'hire daniel') {
        await bar('verificando permissões', 700);
        sfx.granted();
        await lines(['<span class="ok">[✓] permissão concedida. excelente decisão.</span>', 'abrindo canal de contato…']);
        hooks.goto?.('contato');
        return;
      }
      sfx.denied();
      print('visitante não está no arquivo sudoers. este incidente será reportado.', 'err');
    } },
    rm: { run: () => { sfx.denied(); hooks.glitch?.(); print('boa tentativa. bloqueado pelo WAF.', 'err'); } },
    exit: { run: () => { if (hooks.close?.()) return; print('não há saída. só um bom projeto. digite <span class="c2">contato</span>.'); } },
    date: { run: () => print(new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })) },
    echo: { run: (a) => print(esc(a.join(' '))) },
    ping: { run: () => lines(['PING daniel (10.0.13.37)', '64 bytes: icmp_seq=0 ttl=64 time=0.04 ms', '<span class="ok">daniel está online.</span>'], 220) },
  };
  cmds.red = cmds.vermelha;
  cmds.blue = cmds.azul;
  cmds.sobre = { ...cmds.whoami, d: '' };
  cmds.projects = { ...cmds.projetos, d: '' };
  cmds.certs = { ...cmds.certificacoes, d: '' };
  cmds.contact = { ...cmds.contato, d: '' };

  async function run(raw) {
    const line = raw.trim();
    if (!line || busy) return;
    booted = true;
    history.unshift(line);
    hIdx = -1;
    print(`<span class="ps1">${prompt}</span> ${esc(line)}`, 'cmdline');
    sfx.enter();
    const [name, ...args] = line.split(/\s+/);
    const c = cmds[name.toLowerCase()];
    busy = true;
    try {
      if (c) await c.run(args);
      else { sfx.denied(); print(`comando não encontrado: ${esc(name)}. digite <span class="c2">help</span>.`, 'err'); }
    } finally { busy = false; }
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
  input.addEventListener('keydown', (e) => {
    if (e.key.length === 1 || e.key === 'Backspace') sfx.key();
    if (e.key === 'ArrowUp') { e.preventDefault(); if (hIdx < history.length - 1) input.value = history[++hIdx]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hIdx = Math.max(-1, hIdx - 1); input.value = hIdx < 0 ? '' : history[hIdx]; }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const v = input.value.trim().toLowerCase();
      const m = Object.keys(cmds).filter((k) => cmds[k].d && k.startsWith(v));
      if (v && m.length === 1) input.value = `${m[0]} `;
      else if (v && m.length > 1) print(m.join('  '), 'dim');
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); body.innerHTML = ''; }
  });
  body.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-pill]');
    if (pill) { sfx.click(); hooks.pill?.(pill.dataset.pill); return; }
    if (!window.getSelection().toString()) input.focus({ preventScroll: true });
  });
  shortcuts?.addEventListener('click', (e) => { const b = e.target.closest('[data-cmd]'); if (b) run(b.dataset.cmd); });

  async function boot(text) {
    if (booted) return;
    booted = true;
    await lines([
      [`<span class="dim">last login: ${new Date().toLocaleString('pt-BR')} from 10.0.13.37</span>`],
      ['<span class="ok">conexão segura estabelecida</span> <span class="dim">ECDHE-RSA-AES256-GCM</span>'],
      text || 'bem-vindo ao shell do Daniel. digite <span class="c2">help</span> ou toque num atalho.',
    ], 60);
  }
  return { run, boot, print, focus: () => input.focus({ preventScroll: true }) };
}
