'use strict';
/* =====================================================================
   MINISTÉRIO DE LOUVOR — app.js

   Organização pensada para migrar para React:
   1) DADOS    → buildSeed() + Store (state + localStorage)     ≈ Context/Redux/Zustand
   2) LÓGICA   → Logic, Song, Actions (regras de negócio puras)  ≈ hooks e utils
   3) UI       → Components + Pages (funções que devolvem HTML)  ≈ componentes React
   4) CONTROLE → router, render(), handlers de eventos           ≈ App.jsx + handlers
   Regra: Pages/Components só LEEM o estado; só Actions o alteram (Store.commit).
   ===================================================================== */

/* =====================================================================
   0. CONSTANTES E UTILITÁRIOS
   ===================================================================== */
const STORAGE_KEY = 'louvor.app.v1';
const SCHEMA = 1;
const ROLES = ['Vocal', 'Back Vocal', 'Violão', 'Guitarra', 'Baixo', 'Bateria', 'Teclado', 'Mídia'];
const ROLE_ICON = { 'Vocal': '🎤', 'Back Vocal': '🎙️', 'Violão': '🎸', 'Guitarra': '⚡', 'Baixo': '〰️', 'Bateria': '🥁', 'Teclado': '🎹', 'Mídia': '🖥️' };
const PROFILES = { admin: 'Administrador', ministro: 'Ministro de Louvor', musico: 'Músico / Integrante' };
const THEMES = [
  { id: 'light', name: 'Claro — Light Clean' },
  { id: 'oled', name: 'Escuro 1 — Palco OLED' },
  { id: 'slate', name: 'Escuro 2 — Grafite Estúdio' },
  { id: 'midnight', name: 'Escuro 3 — Noite Profunda' },
  { id: 'carbon', name: 'Escuro 4 — Carbono Contraste' },
  { id: 'olive', name: 'Verde Oliva' },
  { id: 'ocean', name: 'Azul Oceano' },
];
const QUICK = [
  { id: 'u1', label: '🛡️ Administrador', sub: 'Marcos' },
  { id: 'u2', label: '🎙️ Ministro', sub: 'Rafael' },
  { id: 'u4', label: '🎸 Músico (Violão)', sub: 'Bruno' },
  { id: 'u3', label: '🎤 Músico (Vocal)', sub: 'Ana' },
];
const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B',
  'Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];

const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayISO = () => toISO(new Date());
const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const diffDays = (a, b) => Math.round((fromISO(a) - fromISO(b)) / 86400000);
const nextWeekday = wd => { const d = new Date(); d.setDate(d.getDate() + ((wd - d.getDay() + 7) % 7)); return toISO(d); };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDate = iso => cap(fromISO(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }));
const fmtShort = iso => fromISO(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const fmtDur = sec => `${Math.floor(sec / 60)}:${pad(sec % 60)}`;
const fmtTotal = sec => { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? `${h}h${pad(m)}` : `${m} min`; };
const parseDur = str => { const m = String(str).match(/^(\d+):(\d{1,2})$/); return m ? (+m[1]) * 60 + (+m[2]) : (parseInt(str, 10) || 0) * 60; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Math.random().toString(36).slice(2, 8);
const first = u => u.name.split(' ')[0];
const byDateTime = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
const da = o => Object.entries(o).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

/* =====================================================================
   1. DADOS DE EXEMPLO (seed) — Letras/cifras originais para exemplo.
   Formato "ChordPro simplificado": [acorde] inline, "# Seção",
   "@din/@vox/@deixa: ..." por seção e "@geral/@bat/@baixo/@tec/@violao/
   @estrutura: ..." no cabeçalho da música.
   ===================================================================== */
const SONGS_SEED = [
  {
    id: 's1', title: 'Tua Presença Me Basta', artist: 'Exemplo (composição própria)', key: 'G', bpm: 72, dur: 330, capo: 0,
    chordpro: `@geral: Abertura contemplativa. Começa só com teclado e voz; banda inteira entra no Verso 2.
@estrutura: Intro · Verso 1 · Pré-Refrão · Refrão · Verso 2 · Pré-Refrão · Refrão · Ponte (3x) · Refrão final · Final
@bat: Verso 1 sem bateria. Verso 2 com aro (cross-stick). Refrão: pratos abertos, pulso em 4. Ponte: crescendo em tons.
@baixo: Notas longas (semibreves) no Verso 2; no Refrão alterna tônica e quinta, sem preencher demais.
@tec: Pad de cordas na Intro; piano com acordes abertos no Refrão.
@violao: Dedilhado suave no Verso 1; batida aberta só no Refrão.
# Intro
@din: suave
@deixa: Teclado inicia sozinho; vocal entra no 5º compasso.
[G] [D/F#] [Em7] [Csus2]
# Verso 1
@din: suave
@vox: Vocal solo
[G]Quando o dia [D/F#]chega e o peito [Em7]pesa
[Csus2]Eu me volto a Ti, [G]Senhor
[G]Não preciso de [D/F#]resposta pronta
[Em7]Basta estar [Csus2]aqui [D]
# Pré-Refrão
@din: crescendo
@vox: Back em uníssono com o vocal
@deixa: Bateria faz virada no último tempo.
[Em7]Tudo passa, [D]Tu ficas
[Csus2]Tudo muda, [D]Tu és fiel
# Refrão
@din: explosão
@vox: 1ª voz melodia · 2ª voz terça acima · 3ª voz oitava acima (só na última vez)
[G]Tua presença me [D/F#]basta
[Em7]Tua voz me [Csus2]acalma
[G]Em Ti eu descanso, [D/F#]em Ti eu me [Em7]firmo
[Csus2]Tua presença me [G]basta
# Verso 2
@din: média
@vox: Vocal solo; back entra na 3ª linha
[G]Se a noite é longa, [D/F#]Tu és luz
[Em7]Se o caminho é incerto, [Csus2]Tu és guia
[G]Entrego o que não [D/F#]consigo carregar
[Em7]Fico em Teu [Csus2]colo [D]
# Ponte
@din: em onda (suave → forte)
@vox: Todos juntos, sem harmonia na 1ª vez
@deixa: Na 3ª vez, parar tudo e cantar só voz antes do refrão final.
[Em7]Eu confio, [D]eu me rendo
[Csus2]Eu descanso, [G]eu espero
# Final
@din: suave
@deixa: Terminar em G; pad segura 4 compassos.
[G] [Csus2] [G]`
  },
  {
    id: 's2', title: 'Aquieta a Minha Alma', artist: 'Exemplo (composição própria)', key: 'D', bpm: 66, dur: 285, capo: 0,
    chordpro: `@geral: Adoração lenta. Muito espaço entre as frases; ninguém toca por cima da voz.
@estrutura: Intro · Verso 1 · Refrão · Verso 2 · Refrão · Ponte (2x) · Refrão suave · Final
@bat: Baquetas leves no aro e pratos em swell. Sem preenchimentos até a Ponte.
@baixo: Tônica sustentada; só na Ponte caminha em colcheias.
@tec: Pad quente; arpejos de piano no Verso.
@violao: Dedilhado em 6/8 (polegar–indicador–médio) no Verso.
# Intro
@din: suave
@deixa: Violão começa dedilhando; teclado entra no 3º compasso.
[D] [A/C#] [Bm7] [G]
# Verso 1
@din: suave
@vox: Vocal solo
[D]Silêncio no meu [A/C#]coração
[Bm7]Eu escuto a Tua [G]voz
[D]Tu me chamas pelo [A/C#]nome
[Bm7]E eu respondo: [G]estou aqui
# Refrão
@din: média
@vox: Vocal + back em terças
[G]Aquieta a minha [D]alma
[A]Aquieta o meu [Bm7]ser
[G]Eu descanso em Teus [D]braços
[A]Tu cuidas de [D]mim
# Verso 2
@din: média
@vox: Vocal solo; back entra na 3ª linha
[D]Sem pressa, sem [A/C#]medo
[Bm7]Aprendo a esperar
[D]Cada passo é [A/C#]Teu
[Bm7]Cada dia é [G]graça
# Ponte
@din: crescendo
@vox: Todos em uníssono; 3ª voz abre na 2ª vez
@deixa: Bateria entra com toms na 2ª vez da Ponte.
[Bm7]Tu és paz, [A]Tu és lar
[G]Tu és tudo que eu [A]preciso
# Final
@din: suave
@deixa: Último acorde em D, deixar soar.
[G] [D]`
  },
  {
    id: 's3', title: 'Santo Fogo', artist: 'Exemplo (composição própria)', key: 'E', bpm: 128, dur: 250, capo: 2,
    chordpro: `@geral: Celebração. Energia alta do início ao fim; cuidado para não correr o andamento (128 BPM).
@estrutura: Intro · Verso 1 · Pré-Refrão · Refrão · Verso 2 · Pré-Refrão · Refrão · Ponte · Refrão (2x) · Final
@bat: Colcheias no chimbal; refrão em pratos de ataque. Ponte: toms em semínimas.
@baixo: Colcheias na tônica no Verso; no Refrão acompanha o bumbo.
@tec: Stabs de synth no Verso; órgão no Refrão.
@violao: Batida pulsada com abafados; no Refrão, batida aberta. Capo na casa 2 (formas de D).
# Intro
@din: forte
@deixa: Banda toda entra junto, após 4 tempos de contagem da bateria.
[E] [B] [C#m] [A]
# Verso 1
@din: média
@vox: Vocal solo
[E]Acende em nós o [B]Teu fogo, Senhor
[C#m]Queima o que é velho, [A]traz novidade
[E]Levanta um povo que [B]canta de pé
[C#m]Com a alegria [A]que vem do céu
# Pré-Refrão
@din: crescendo
@vox: Back responde: "acende, acende"
[C#m]Vem, vem, [B]vem
[A]Vem e enche esta [B]casa
# Refrão
@din: explosão
@vox: 1ª voz melodia · 2ª voz terça abaixo · 3ª voz oitava acima
[E]Santo, santo [B]fogo
[C#m]Desce sobre [A]nós
[E]Nós Te adoramos, [B]nós Te exaltamos
[A]Santo fogo, [E]vem
# Verso 2
@din: média
@vox: Vocal solo; back dobra a última frase
[E]Não há nada que [B]apague esta chama
[C#m]Ela cresce quando [A]cantamos juntos
[E]Cada coração é [B]altar
[C#m]Cada voz é in[A]censo
# Ponte
@din: suave → explosão
@vox: Todos; homens e mulheres alternam as frases
@deixa: Parada total no 4º compasso; volta com bumbo e refrão.
[A]Fogo, fogo, [E]fogo
[B]Toma conta [C#m]de nós
[A]Fogo, fogo, [B]fogo
# Final
@din: forte
@deixa: Finalizar juntos em E, com parada seca.
[A] [B] [E]`
  },
  {
    id: 's4', title: 'Rocha Firme', artist: 'Exemplo (composição própria)', key: 'A', bpm: 84, dur: 300, capo: 2,
    chordpro: `@geral: Declaração de confiança. Andamento médio, pulso firme e cheio.
@estrutura: Intro · Verso 1 · Refrão · Verso 2 · Refrão · Ponte · Refrão (2x) · Final
@bat: Bumbo e caixa marcados (2 e 4). Refrão com chimbal aberto no "e" do 4.
@baixo: Tônicas em semínimas; no Refrão vai para colcheias.
@tec: Piano em acordes cheios; pad leve na Ponte.
@violao: Capo casa 2 (formas de G). Batida: baixo-baixo-cima-cima-baixo-cima.
# Intro
@din: média
@deixa: Violão e baixo juntos, 2 compassos; banda entra no 3º.
[A] [E] [F#m] [D]
# Verso 1
@din: média
@vox: Vocal solo
[A]Quando o chão se [E]abre sob os meus pés
[F#m]Eu sei onde pisar: [D]em Ti
[A]Quando a tempestade [E]faz barulho demais
[F#m]Eu escuto a Tua [D]calma
# Refrão
@din: forte
@vox: 1ª voz melodia · 2ª voz terça acima
[A]Tu és a rocha [E]firme
[F#m]Nada me abala [D]em Ti
[A]Minha esperança, [E]meu abrigo
[D]Tu és a rocha [A]firme
# Verso 2
@din: média
@vox: Vocal solo; back entra na 3ª linha
[A]Os montes podem [E]se mover
[F#m]E o mar pode se [D]levantar
[A]Mas o Teu amor [E]não vai mudar
[F#m]Teu nome é o meu [D]chão
# Ponte
@din: suave → crescendo
@vox: Back em uníssono, depois todos
@deixa: Só voz e pad na 1ª vez; banda volta na 2ª.
[F#m]Eu me firmo, [E]eu me firmo
[D]Em Ti eu me [A]firmo
# Final
@din: média
@deixa: Terminar em A com batida única do violão.
[D] [E] [A]`
  },
  {
    id: 's5', title: 'Reina em Nós', artist: 'Exemplo (composição própria)', key: 'C', bpm: 76, dur: 280, capo: 0,
    chordpro: `@geral: Música de entrega e clamor. Muita dinâmica: começa quase sussurrada e termina com tudo.
@estrutura: Intro · Verso 1 · Refrão · Verso 2 · Refrão · Ponte (3x) · Refrão (2x) · Final
@bat: Verso: só chimbal fechado. Refrão: pulso em 4 com caixa. Ponte: crescendo em rulos de caixa.
@baixo: Entra no Refrão. Na Ponte, tônicas longas e subida cromática antes do refrão final.
@tec: Piano solo na Intro; strings no Refrão; órgão sustentando na Ponte.
@violao: Capo 0. Arpejo no Verso; batida aberta no Refrão.
# Intro
@din: suave
@deixa: Piano abre sozinho (4 compassos).
[C] [G/B] [Am7] [F]
# Verso 1
@din: suave
@vox: Vocal solo
[C]Entra, Rei, em [G/B]cada canto
[Am7]Cada sala do meu [F]ser
[C]Toma o lugar de [G/B]tudo que eu amo
[Am7]Mais do que Te [F]amar
# Refrão
@din: média → forte
@vox: 1ª voz melodia · 2ª voz terça acima · eco do back: "reina, reina"
[C]Reina em nós, [G]reina em nós
[Am7]Seja feita a [F]Tua vontade
[C]Reina em nós, [G]reina em nós
[F]Para sempre, [C]Senhor
# Verso 2
@din: média
@vox: Vocal solo; back entra no final da estrofe
[C]Que as nações se [G/B]ajoelhem
[Am7]Que os povos Te [F]conheçam
[C]Que a Tua glória en[G/B]cha a terra
[Am7]Como as águas [F]cobrem o mar
# Ponte
@din: em onda → explosão
@vox: Todos; na 3ª vez, a cappella e depois banda inteira
@deixa: Na 3ª vez, parar tudo 1 compasso; voltar em explosão no refrão.
[Am7]Tu és digno, [F]Tu és digno
[C]Tu és digno, [G]Rei dos reis
# Final
@din: suave
@deixa: Só piano e voz nas últimas frases do refrão.
[F] [G] [C]`
  },
];

function buildSeed() {
  const t = todayISO();
  const inv = (userId, status = 'pending', reason = '') => ({ userId, status, reason });
  const slot = (role, needed, invited) => ({ role, needed, invited });

  const users = [
    { id: 'u1', name: 'Marcos Andrade', email: 'admin@louvor.app', password: '123456', profile: 'admin', active: true, roles: ['Teclado'] },
    { id: 'u2', name: 'Rafael Lima', email: 'ministro@louvor.app', password: '123456', profile: 'ministro', active: true, roles: ['Vocal', 'Violão'] },
    { id: 'u3', name: 'Ana Souza', email: 'ana@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Vocal', 'Back Vocal'] },
    { id: 'u4', name: 'Bruno Costa', email: 'bruno@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Violão', 'Guitarra'] },
    { id: 'u5', name: 'Carla Mendes', email: 'carla@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Back Vocal', 'Vocal'] },
    { id: 'u6', name: 'Diego Ferreira', email: 'diego@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Baixo'] },
    { id: 'u7', name: 'Eduardo Silva', email: 'eduardo@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Bateria'] },
    { id: 'u8', name: 'Fernanda Alves', email: 'fernanda@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Teclado', 'Back Vocal'] },
    { id: 'u9', name: 'Gabriel Rocha', email: 'gabriel@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Guitarra', 'Violão'] },
    { id: 'u10', name: 'Helena Dias', email: 'helena@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Mídia'] },
    { id: 'u11', name: 'Igor Nunes', email: 'igor@louvor.app', password: '123456', profile: 'musico', active: true, roles: ['Baixo', 'Violão'] },
    { id: 'u12', name: 'Larissa Prado', email: 'larissa@louvor.app', password: '123456', profile: 'musico', active: false, roles: ['Back Vocal', 'Vocal'] },
  ];

  const past = (id, title, days, time, min, asg, songs) => ({
    id, title, date: addDays(t, days), time, ministerId: min, schedule: [],
    slots: Object.entries(asg).map(([role, ids]) => slot(role, ids.length, ids.map(u => inv(u, 'confirmed')))),
    setlist: songs.map(([songId, key]) => ({ songId, key })),
  });
  const full = { Vocal: ['u2'], 'Back Vocal': ['u3', 'u8'], Violão: ['u4'], Guitarra: ['u9'], Baixo: ['u6'], Bateria: ['u7'], Teclado: ['u1'], Mídia: ['u10'] };

  const events = [
    {
      id: 'e1', title: 'Culto de Quinta — Oração e Louvor', date: nextWeekday(4), time: '19:30', ministerId: 'u2',
      schedule: [{ time: '18:00', label: 'Passagem de som' }, { time: '18:45', label: 'Ensaio rápido das músicas' }, { time: '19:15', label: 'Oração da equipe' }, { time: '19:30', label: 'Início do culto' }],
      slots: [
        slot('Vocal', 1, [inv('u2', 'confirmed')]),
        slot('Back Vocal', 2, [inv('u3'), inv('u5', 'confirmed'), inv('u8')]),
        slot('Violão', 1, [inv('u4', 'confirmed'), inv('u9')]),
        slot('Guitarra', 0, []),
        slot('Baixo', 1, [inv('u6')]),
        slot('Bateria', 1, [inv('u7', 'confirmed')]),
        slot('Teclado', 1, [inv('u1', 'confirmed')]),
        slot('Mídia', 1, [inv('u10', 'confirmed')]),
      ],
      setlist: [{ songId: 's2', key: 'D' }, { songId: 's4', key: 'A' }, { songId: 's1', key: 'G' }],
    },
    {
      id: 'e2', title: 'Culto de Domingo à Noite — Celebração', date: nextWeekday(0), time: '18:30', ministerId: 'u2',
      schedule: [{ time: '16:30', label: 'Passagem de som' }, { time: '17:30', label: 'Ensaio geral' }, { time: '18:00', label: 'Oração da equipe' }, { time: '18:30', label: 'Início do culto' }],
      slots: [
        slot('Vocal', 2, [inv('u2', 'confirmed'), inv('u3')]),
        slot('Back Vocal', 2, [inv('u5'), inv('u8')]),
        slot('Violão', 1, [inv('u4')]),
        slot('Guitarra', 1, [inv('u9', 'confirmed')]),
        slot('Baixo', 1, [inv('u6', 'declined', 'Viagem a trabalho no fim de semana')]),
        slot('Bateria', 1, [inv('u7')]),
        slot('Teclado', 1, [inv('u1'), inv('u8')]),
        slot('Mídia', 1, [inv('u10')]),
      ],
      setlist: [{ songId: 's3', key: 'E' }, { songId: 's1', key: 'A' }, { songId: 's5', key: 'C' }, { songId: 's2', key: 'D' }],
    },
    past('p1', 'Culto de Quinta', -4, '19:30', 'u3', { Vocal: ['u3'], 'Back Vocal': ['u5'], Violão: ['u4'], Baixo: ['u6'], Bateria: ['u7'], Teclado: ['u1'], Mídia: ['u10'] }, [['s2', 'D'], ['s4', 'A']]),
    past('p2', 'Culto de Domingo à Noite', -7, '18:30', 'u2', full, [['s3', 'E'], ['s5', 'C'], ['s1', 'G']]),
    past('p3', 'Culto de Quinta', -11, '19:30', 'u3', { Vocal: ['u3'], 'Back Vocal': ['u5'], Violão: ['u9'], Baixo: ['u11'], Bateria: ['u7'], Teclado: ['u8'] }, [['s1', 'G'], ['s4', 'A']]),
    past('p4', 'Culto de Domingo à Noite', -14, '18:30', 'u2', { Vocal: ['u2'], 'Back Vocal': ['u5', 'u8'], Violão: ['u4'], Baixo: ['u6'], Bateria: ['u7'], Teclado: ['u1'], Mídia: ['u10'] }, [['s5', 'C'], ['s2', 'D'], ['s3', 'E']]),
    past('p5', 'Culto de Quinta', -18, '19:30', 'u2', { Vocal: ['u2'], 'Back Vocal': ['u3', 'u5'], Violão: ['u9'], Guitarra: ['u4'], Baixo: ['u6'], Bateria: ['u7'], Teclado: ['u8'] }, [['s4', 'A'], ['s1', 'G'], ['s2', 'D']]),
    past('p6', 'Culto de Domingo à Noite', -21, '18:30', 'u3', { Vocal: ['u3'], 'Back Vocal': ['u8'], Violão: ['u4'], Baixo: ['u11'], Bateria: ['u7'], Teclado: ['u1'] }, [['s3', 'E'], ['s4', 'A']]),
    past('p7', 'Culto de Domingo à Noite', -56, '18:30', 'u2', { Vocal: ['u2'], 'Back Vocal': ['u3', 'u5'], Violão: ['u4'], Baixo: ['u6'], Bateria: ['u7'], Teclado: ['u8'], Mídia: ['u10'] }, [['s5', 'C'], ['s1', 'G']]),
    past('p8', 'Culto de Domingo à Noite', -120, '18:30', 'u2', full, [['s1', 'G'], ['s3', 'E'], ['s2', 'D']]),
  ];

  return {
    version: SCHEMA,
    ministry: { name: 'Ministério de Louvor · Igreja Vida Nova' },
    theme: 'light',
    session: { userId: null },
    prefs: { fs: 22, speed: 3, stage: false },
    users, events,
    songs: JSON.parse(JSON.stringify(SONGS_SEED)),
    avisos: [
      { id: 'a1', text: 'Ensaio começa pontualmente às 17h30 no domingo. Cheguem 15 min antes para afinar.', authorId: 'u2', date: t },
      { id: 'a2', text: 'Estudar "Santo Fogo": arranjo novo na ponte (parada total no 4º compasso).', authorId: 'u2', date: t },
      { id: 'a3', text: 'Reunião do ministério logo após o culto de domingo (10 min).', authorId: 'u1', date: t },
    ],
    studied: {},   // { 'userId|eventId|songId': true }
    view: {},      // { 'userId:songId': { t, capo } } — transposição pessoal por música
  };
}

/* =====================================================================
   1b. STORE — estado global + persistência (localStorage)
   ===================================================================== */
const Store = {
  state: null,
  listeners: [],
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { const s = JSON.parse(raw); if (s && s.version === SCHEMA && s.users) { this.state = s; return; } }
    } catch (e) { /* segue para o seed */ }
    this.state = buildSeed();
    this.persist();
  },
  persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch (e) { /* storage cheio/bloqueado */ } },
  commit(mutator) { mutator(this.state); this.persist(); this.listeners.forEach(fn => fn()); },
  subscribe(fn) { this.listeners.push(fn); },
  reset() {
    const keep = { theme: this.state.theme, userId: this.state.session.userId, prefs: this.state.prefs };
    this.state = buildSeed();
    this.state.theme = keep.theme; this.state.prefs = keep.prefs;
    if (this.state.users.some(u => u.id === keep.userId)) this.state.session.userId = keep.userId;
    this.persist(); this.listeners.forEach(fn => fn());
  },
};
const S = () => Store.state;

/* =====================================================================
   2. LÓGICA DE NEGÓCIO
   ===================================================================== */
const PERMS = {
  admin: ['users', 'events', 'schedule', 'setlist', 'avisos', 'songs'],
  ministro: ['schedule', 'setlist', 'avisos', 'songs'],
  musico: [],
};

const Logic = {
  user(s) { return s.users.find(u => u.id === s.session.userId) || null; },
  userById(s, id) { return s.users.find(u => u.id === id); },
  can(user, perm) { return !!user && PERMS[user.profile].includes(perm); },
  upcoming(s) { const t = todayISO(); return s.events.filter(e => e.date >= t).sort(byDateTime); },
  past(s) { const t = todayISO(); return s.events.filter(e => e.date < t).sort((a, b) => b.date.localeCompare(a.date)); },
  event(s, id) { return s.events.find(e => e.id === id); },
  song(s, id) { return s.songs.find(x => x.id === id); },

  /** Estatísticas de escala de um integrante (para os badges do ministro) */
  memberStats(s, userId) {
    const t = todayISO(), ym = t.slice(0, 7);
    let last = null, monthCount = 0;
    s.events.forEach(e => {
      const involved = e.slots.some(sl => sl.invited.some(i => i.userId === userId && (e.date < t ? i.status === 'confirmed' : i.status !== 'declined')));
      if (!involved) return;
      if (e.date < t && (!last || e.date > last)) last = e.date;
      if (e.date.slice(0, 7) === ym) monthCount++;
    });
    return { last, daysAgo: last ? diffDays(t, last) : null, monthCount };
  },

  /** Conflitos: mesmo dia em outro culto, ou já marcado em outra função neste culto */
  conflicts(s, userId, ev, role) {
    const out = [];
    s.events.forEach(e => {
      if (e.id === ev.id || e.date !== ev.date) return;
      e.slots.forEach(sl => sl.invited.forEach(i => {
        if (i.userId === userId && i.status !== 'declined') out.push(`Já marcado em "${e.title}" no mesmo dia (${sl.role})`);
      }));
    });
    ev.slots.forEach(sl => {
      if (sl.role !== role && sl.invited.some(i => i.userId === userId && i.status !== 'declined')) out.push(`Também marcado em ${sl.role} neste culto`);
    });
    return out;
  },

  /** Painel inteligente: elegíveis para a função, ordenados por "há mais tempo sem ser escalado" e sem conflitos */
  suggestions(s, ev, role) {
    const slot = ev.slots.find(x => x.role === role);
    const taken = new Set(slot.invited.map(i => i.userId));
    return s.users
      .filter(u => u.active && u.roles.includes(role) && !taken.has(u.id))
      .map(u => ({ user: u, stats: this.memberStats(s, u.id), conflicts: this.conflicts(s, u.id, ev, role) }))
      .sort((a, b) => {
        if (!!a.conflicts.length !== !!b.conflicts.length) return a.conflicts.length ? 1 : -1;
        const da_ = a.stats.daysAgo == null ? 99999 : a.stats.daysAgo, db_ = b.stats.daysAgo == null ? 99999 : b.stats.daysAgo;
        if (da_ !== db_) return db_ - da_;
        return a.stats.monthCount - b.stats.monthCount;
      });
  },

  /** Convites do usuário em cultos futuros */
  myInvites(s, userId) {
    const out = [];
    this.upcoming(s).forEach(ev => ev.slots.forEach(sl => sl.invited.forEach(i => { if (i.userId === userId) out.push({ ev, slot: sl, invite: i }); })));
    return out;
  },

  /** Função do usuário num culto (confirmada > convidada > primeira função cadastrada) */
  roleIn(s, user, ev) {
    if (ev) {
      for (const sl of ev.slots) if (sl.invited.some(i => i.userId === user.id && i.status === 'confirmed')) return sl.role;
      for (const sl of ev.slots) if (sl.invited.some(i => i.userId === user.id)) return sl.role;
    }
    return user.roles[0] || 'Vocal';
  },

  confirmedCount(sl) { return sl.invited.filter(i => i.status === 'confirmed').length; },
  setlistSeconds(s, ev) { return ev.setlist.reduce((a, it) => a + ((this.song(s, it.songId) || {}).dur || 0), 0); },

  songStats(s, songId) {
    const t = todayISO(), yr = t.slice(0, 4);
    let last = null, lastMinister = null, yearCount = 0, total = 0;
    const ministers = new Set();
    s.events.filter(e => e.date < t).forEach(e => {
      if (!e.setlist.some(x => x.songId === songId)) return;
      total++;
      if (e.date.slice(0, 4) === yr) yearCount++;
      const m = this.userById(s, e.ministerId);
      if (m) ministers.add(m.name);
      if (!last || e.date > last) { last = e.date; lastMinister = m ? m.name : null; }
    });
    return { last, daysAgo: last ? diffDays(t, last) : null, yearCount, total, ministers: [...ministers], lastMinister };
  },

  attention(s) {
    const items = [];
    this.upcoming(s).forEach(ev => ev.slots.forEach(sl => {
      const missing = sl.needed - this.confirmedCount(sl);
      const declined = sl.invited.filter(i => i.status === 'declined');
      if (declined.length) items.push({ kind: 'danger', ev, text: `${sl.role}: ${declined.map(d => first(this.userById(s, d.userId))).join(', ')} recusou — convocar substituto` });
      else if (sl.needed > 0 && sl.invited.length < sl.needed) items.push({ kind: 'warn', ev, text: `${sl.role}: faltam ${sl.needed - sl.invited.length} pessoa(s) para marcar` });
      else if (missing > 0) items.push({ kind: 'info', ev, text: `${sl.role}: ${missing} confirmação(ões) pendente(s)` });
    }));
    return items;
  },
};

/* ---------- Transposição / cifras ---------- */
const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const IDX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

const Song = {
  txRoot(root, semis, flats) { const i = IDX[root]; return i === undefined ? root : (flats ? FLATS : SHARPS)[(((i + semis) % 12) + 12) % 12]; },
  txChord(ch, semis, flats) {
    const m = ch.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);
    if (!m) return ch;
    return this.txRoot(m[1], semis, flats) + m[2] + (m[3] ? '/' + this.txRoot(m[3], semis, flats) : '');
  },
  txKey(key, semis) {
    const m = key.match(/^([A-G][#b]?)(m?)$/);
    if (!m) return key;
    const i = (((IDX[m[1]] + semis) % 12) + 12) % 12;
    return FLAT_KEYS.has(FLATS[i] + m[2]) ? FLATS[i] + m[2] : SHARPS[i] + m[2];
  },
  semisBetween(from, to) {
    const a = from.match(/^([A-G][#b]?)/), b = to.match(/^([A-G][#b]?)/);
    if (!a || !b) return 0;
    let d = (IDX[b[1]] - IDX[a[1]] + 12) % 12;
    return d > 6 ? d - 12 : d;
  },
  bassNote(ch) {
    const m = ch.match(/^([A-G][#b]?)[^/]*(?:\/([A-G][#b]?))?$/);
    return m ? (m[2] || m[1]) : ch;
  },
  parseLine(line) {
    const segs = [];
    line.split(/(\[[^\]]+\])/).forEach(p => {
      if (!p) return;
      const cm = p.match(/^\[([^\]]+)\]$/);
      if (cm) segs.push({ chord: cm[1], text: '' });
      else if (segs.length && segs[segs.length - 1].chord && segs[segs.length - 1].text === '') segs[segs.length - 1].text = p;
      else segs.push({ chord: null, text: p });
    });
    const plain = segs.map(g => g.text).join('');
    return { segs, plain, hasChords: segs.some(g => g.chord), instrumental: plain.trim() === '' };
  },
  parse(text) {
    const out = { meta: {}, sections: [] };
    let cur = null;
    String(text || '').split('\n').forEach(raw => {
      const line = raw.replace(/\s+$/, '');
      if (/^#\s*\S/.test(line)) { cur = { name: line.replace(/^#\s*/, '').trim(), meta: {}, lines: [] }; out.sections.push(cur); return; }
      const m = line.match(/^@(\w+):\s*(.*)$/);
      if (m) { (cur ? cur.meta : out.meta)[m[1]] = m[2]; return; }
      if (!line.trim()) return;
      if (!cur) { cur = { name: '', meta: {}, lines: [] }; out.sections.push(cur); }
      cur.lines.push(this.parseLine(line));
    });
    return out;
  },
};

/* ---------- Ações (únicas funções que alteram o estado) ---------- */
const Actions = {
  login(email, password) {
    const u = S().users.find(x => x.email.toLowerCase() === String(email).trim().toLowerCase() && x.password === password);
    if (!u) return 'E-mail ou senha incorretos.';
    if (!u.active) return 'Seu acesso está desativado. Fale com o administrador.';
    Store.commit(s => { s.session.userId = u.id; });
    return null;
  },
  loginAs(id) { Store.commit(s => { s.session.userId = id; }); },
  logout() { Store.commit(s => { s.session.userId = null; }); },
  setTheme(id) { Store.commit(s => { s.theme = id; }); },
  setPrefs(p) { Store.commit(s => { Object.assign(s.prefs, p); }); },

  respond(evId, role, userId, status, reason) {
    Store.commit(s => {
      const sl = Logic.event(s, evId).slots.find(x => x.role === role);
      const i = sl.invited.find(x => x.userId === userId);
      if (i) { i.status = status; i.reason = status === 'declined' ? (reason || 'Sem motivo informado') : ''; }
    });
  },
  invite(evId, role, userId) {
    Store.commit(s => {
      const sl = Logic.event(s, evId).slots.find(x => x.role === role);
      if (!sl.invited.some(i => i.userId === userId)) sl.invited.push({ userId, status: 'pending', reason: '' });
    });
  },
  uninvite(evId, role, userId) {
    Store.commit(s => { const sl = Logic.event(s, evId).slots.find(x => x.role === role); sl.invited = sl.invited.filter(i => i.userId !== userId); });
  },
  setNeeded(evId, role, delta) {
    Store.commit(s => { const sl = Logic.event(s, evId).slots.find(x => x.role === role); sl.needed = Math.max(0, Math.min(9, sl.needed + delta)); });
  },
  addSchedule(evId, time, label) { Store.commit(s => { Logic.event(s, evId).schedule.push({ time, label }); }); },
  removeSchedule(evId, i) { Store.commit(s => { Logic.event(s, evId).schedule.splice(i, 1); }); },

  addToSetlist(evId, songId) {
    Store.commit(s => {
      const ev = Logic.event(s, evId), song = Logic.song(s, songId);
      if (ev && song && !ev.setlist.some(x => x.songId === songId)) ev.setlist.push({ songId, key: song.key });
    });
  },
  moveSetlist(evId, from, to) {
    Store.commit(s => {
      const l = Logic.event(s, evId).setlist;
      if (from < 0 || to < 0 || from >= l.length || to >= l.length || from === to) return;
      const [it] = l.splice(from, 1); l.splice(to, 0, it);
    });
  },
  removeFromSetlist(evId, i) { Store.commit(s => { Logic.event(s, evId).setlist.splice(i, 1); }); },
  setSetlistKey(evId, i, key) { Store.commit(s => { Logic.event(s, evId).setlist[i].key = key; }); },
  toggleStudied(userId, evId, songId, val) {
    Store.commit(s => { const k = `${userId}|${evId}|${songId}`; if (val) s.studied[k] = true; else delete s.studied[k]; });
  },

  addAviso(text, authorId) { Store.commit(s => { s.avisos.unshift({ id: uid('a'), text, authorId, date: todayISO() }); }); },
  removeAviso(id) { Store.commit(s => { s.avisos = s.avisos.filter(a => a.id !== id); }); },

  saveEvent(d) {
    Store.commit(s => {
      if (d.id) { const ev = Logic.event(s, d.id); Object.assign(ev, { title: d.title, date: d.date, time: d.time, ministerId: d.ministerId }); }
      else {
        s.events.push({
          id: uid('e'), title: d.title, date: d.date, time: d.time, ministerId: d.ministerId,
          schedule: [{ time: d.time, label: 'Início do culto' }],
          slots: [['Vocal', 1], ['Back Vocal', 2], ['Violão', 1], ['Guitarra', 1], ['Baixo', 1], ['Bateria', 1], ['Teclado', 1], ['Mídia', 1]].map(([role, needed]) => ({ role, needed, invited: [] })),
          setlist: [],
        });
      }
    });
  },
  deleteEvent(id) { Store.commit(s => { s.events = s.events.filter(e => e.id !== id); }); },

  saveUser(d) {
    Store.commit(s => {
      if (d.id) { const u = Logic.userById(s, d.id); Object.assign(u, { name: d.name, email: d.email, profile: d.profile, roles: d.roles }); if (d.password) u.password = d.password; }
      else s.users.push({ id: uid('u'), name: d.name, email: d.email, password: d.password || '123456', profile: d.profile, active: true, roles: d.roles });
    });
  },
  patchUser(id, patch) { Store.commit(s => { Object.assign(Logic.userById(s, id), patch); }); },
  toggleUserRole(id, role) {
    Store.commit(s => { const u = Logic.userById(s, id); u.roles = u.roles.includes(role) ? u.roles.filter(r => r !== role) : [...u.roles, role]; });
  },
  deleteUser(id) {
    Store.commit(s => { s.users = s.users.filter(u => u.id !== id); s.events.forEach(e => e.slots.forEach(sl => { sl.invited = sl.invited.filter(i => i.userId !== id); })); });
  },

  saveSong(d) {
    Store.commit(s => {
      const data = { title: d.title, artist: d.artist, key: d.key, bpm: +d.bpm || 0, dur: parseDur(d.dur), capo: +d.capo || 0, chordpro: d.chordpro };
      if (d.id) Object.assign(Logic.song(s, d.id), data); else s.songs.push({ id: uid('s'), ...data });
    });
  },
  deleteSong(id) { Store.commit(s => { s.songs = s.songs.filter(x => x.id !== id); s.events.forEach(e => { e.setlist = e.setlist.filter(x => x.songId !== id); }); }); },
  setView(userId, songId, patch) {
    Store.commit(s => { const k = `${userId}:${songId}`; s.view[k] = Object.assign({ t: 0, capo: null }, s.view[k], patch); });
  },
  setMinistryName(name) { Store.commit(s => { s.ministry.name = name; }); },
};

/* =====================================================================
   3. UI — Componentes e Páginas (funções puras: estado → HTML)
   ===================================================================== */
const UI = { modal: null, loginError: '', songTab: null, musicTab: 'historico', fq: '', fperiod: 'all', fsort: 'recent', addTarget: '', open: {}, songKey: '' };

const AVATAR_COLORS = ['#3556d8', '#0f766e', '#9333ea', '#c2410c', '#be185d', '#4d7c0f', '#0369a1', '#a16207'];
const Avatar = u => `<div class="avatar" style="background:${AVATAR_COLORS[[...u.id].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length]}">${esc(u.name.split(' ').map(p => p[0]).slice(0, 2).join(''))}</div>`;
const Badge = (text, kind = '') => `<span class="badge ${kind}">${text}</span>`;
const StatusBadge = st => ({ pending: Badge('⏳ Aguardando', 'warn'), confirmed: Badge('✓ Confirmou', 'ok'), declined: Badge('✕ Recusou', 'danger') }[st]);
const StatBadges = st =>
  (st.daysAgo == null ? Badge('Nunca escalado', 'info') : Badge(`Última vez: há ${st.daysAgo} dia${st.daysAgo === 1 ? '' : 's'}`, st.daysAgo <= 7 ? 'warn' : 'ok'))
  + (st.monthCount > 0 ? Badge(`Escalado ${st.monthCount}x este mês`, st.monthCount >= 3 ? 'warn' : '') : '');
const Opts = (list, sel) => list.map(o => { const v = typeof o === 'object' ? o.id : o, l = typeof o === 'object' ? o.name : o; return `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
const ThemeSelect = () => `<select class="select inline" data-change="theme" aria-label="Tema visual" title="Tema visual">${Opts(THEMES, S().theme)}</select>`;
const RestoreLink = () => `<div class="footer-note">Dados salvos neste navegador. <button data-action="restore">Restaurar dados de exemplo</button></div>`;

const NAV = [
  { id: 'home', ico: '🏠', label: 'Início' },
  { id: 'escalas', ico: '📅', label: 'Escalas' },
  { id: 'setlist', ico: '🎼', label: 'Setlist' },
  { id: 'musicas', ico: '📚', label: 'Músicas' },
  { id: 'membros', ico: '👥', label: 'Membros', perm: 'users' },
  { id: 'ajustes', ico: '⚙️', label: 'Ajustes', perm: 'users' },
];

function Layout(inner, active) {
  const s = S(), u = Logic.user(s);
  return `<div class="shell">
    <header class="topbar">
      <div class="brand">🎵 <span>${esc(s.ministry.name)}</span></div>
      <div class="top-actions">
        ${ThemeSelect()}
        <span class="user-name small">${esc(first(u))} · ${PROFILES[u.profile]}</span>
        <button class="btn sm" data-action="logout">Sair</button>
      </div>
    </header>
    <nav class="nav" aria-label="Principal">
      ${NAV.filter(n => !n.perm || Logic.can(u, n.perm)).map(n => `<a href="#/${n.id}" class="${n.id === active ? 'active' : ''}"><span class="ico">${n.ico}</span><span>${n.id === 'escalas' && u.profile === 'musico' ? 'Minhas escalas' : n.label}</span></a>`).join('')}
    </nav>
    <main class="main">${inner}${RestoreLink()}</main>
  </div>${ModalHost()}`;
}

/* ---------- blocos reutilizáveis ---------- */
function Timeline(ev) {
  const items = [...ev.schedule].sort((a, b) => a.time.localeCompare(b.time));
  return items.length ? `<ol class="timeline">${items.map(i => `<li><b>${esc(i.time)}</b> ${esc(i.label)}</li>`).join('')}</ol>` : '<p class="muted small">Sem cronograma definido.</p>';
}
function SlotChips(ev) {
  return `<div class="badges">${ev.slots.filter(sl => sl.needed > 0 || sl.invited.length).map(sl => {
    const c = Logic.confirmedCount(sl), kind = c >= sl.needed ? 'ok' : (sl.invited.some(i => i.status === 'declined') ? 'danger' : 'warn');
    return Badge(`${ROLE_ICON[sl.role]} ${sl.role} ${c}/${sl.needed}`, kind);
  }).join('')}</div>`;
}
function RespondButtons(ev, role, status) {
  const d = da({ ev: ev.id, role });
  return `${status !== 'confirmed' ? `<button class="btn sm ok" data-action="respond-yes"${d}>✓ Participar</button>` : Badge('Você confirmou', 'ok')}
    ${status !== 'declined' ? `<button class="btn sm danger" data-action="respond-no"${d}>Não posso</button>` : ''}`;
}
function InviteRow({ ev, slot, invite }) {
  return `<div class="member-row mine"><div class="grow"><b>${esc(ev.title)}</b><div class="muted small">${fmtDate(ev.date)} · ${esc(ev.time)} · ${ROLE_ICON[slot.role]} ${esc(slot.role)}</div></div>
    <div class="row-actions">${RespondButtons(ev, slot.role, invite.status)}</div></div>`;
}
function StudyList(s, user, ev) {
  if (!ev.setlist.length) return '<p class="muted small">O ministro ainda não montou o repertório.</p>';
  const done = ev.setlist.filter(it => s.studied[`${user.id}|${ev.id}|${it.songId}`]).length, pct = Math.round(100 * done / ev.setlist.length);
  return `<div class="progress" aria-label="Progresso de estudo"><i style="width:${pct}%"></i></div><p class="small muted">${done} de ${ev.setlist.length} estudadas</p>
    ${ev.setlist.map((it, i) => { const song = Logic.song(s, it.songId); return song ? `<label class="member-row"><input type="checkbox" data-change="studied"${da({ ev: ev.id, song: song.id })}${s.studied[`${user.id}|${ev.id}|${song.id}`] ? ' checked' : ''}>
      <span class="grow"><b>${i + 1}. ${esc(song.title)}</b> <span class="muted small">· tom ${esc(it.key)}</span></span>
      <a class="btn sm" href="#/musica/${ev.id}/${i}">Abrir</a></label>` : ''; }).join('')}`;
}
function AvisosCard(s, user) {
  const can = Logic.can(user, 'avisos');
  return `<section class="card"><h2>📌 Mural de avisos</h2>
    ${s.avisos.length ? s.avisos.map(a => `<div class="member-row"><div class="grow">${esc(a.text)}<div class="muted small">${esc((Logic.userById(s, a.authorId) || { name: '—' }).name)} · ${fmtShort(a.date)}</div></div>
      ${can ? `<button class="btn sm ghost" data-action="aviso-rm"${da({ id: a.id })} aria-label="Remover aviso">✕</button>` : ''}</div>`).join('') : '<p class="empty">Nenhum aviso.</p>'}
    ${can ? `<form class="row" style="margin-top:12px" data-form="aviso"><input class="input grow" name="text" placeholder="Novo aviso para a equipe…" required><button class="btn primary">Publicar</button></form>` : ''}</section>`;
}

/* ---------- páginas ---------- */
const Pages = {
  login() {
    return `<div class="login-wrap"><div class="card login-card">
      <div class="login-logo">🎵</div><h1 style="text-align:center">${esc(S().ministry.name)}</h1>
      <p class="muted" style="text-align:center">Escalas, repertório, letras e cifras da equipe</p>
      <form data-form="login">
        <label class="field">E-mail<input class="input" type="email" name="email" autocomplete="username" placeholder="voce@igreja.com" required></label>
        <label class="field">Senha<input class="input" type="password" name="password" autocomplete="current-password" required></label>
        ${UI.loginError ? `<div class="err" role="alert">${esc(UI.loginError)}</div>` : ''}
        <button class="btn primary" style="width:100%">Entrar</button>
      </form>
      <hr style="border:none;border-top:1px solid var(--border);margin:16px 0">
      <div class="small muted" style="margin-bottom:8px"><b>Acesso rápido de teste</b></div>
      <div class="quick">${QUICK.map(q => `<button class="btn" data-action="quick-login"${da({ id: q.id })}>${q.label}<small class="muted">&nbsp;${q.sub}</small></button>`).join('')}</div>
      <p class="small muted" style="margin-top:12px">Contas de teste: <code>admin@louvor.app</code>, <code>ministro@louvor.app</code>, <code>bruno@louvor.app</code>… senha <code>123456</code>.</p>
      <div class="row between" style="margin-top:8px">${ThemeSelect()}<button class="btn sm ghost" data-action="restore">Restaurar dados de exemplo</button></div>
    </div></div>`;
  },

  home() {
    const s = S(), u = Logic.user(s), ups = Logic.upcoming(s), next = ups[0];
    const pend = Logic.myInvites(s, u.id).filter(x => x.invite.status === 'pending');
    let h = `<h1>Olá, ${esc(first(u))} 👋</h1><p class="muted">${PROFILES[u.profile]}${u.roles.length ? ' · ' + u.roles.map(r => ROLE_ICON[r] + ' ' + r).join(', ') : ''}</p>`;
    if (pend.length) h += `<section class="card highlight"><h2>📩 Convites aguardando sua resposta</h2>${pend.map(InviteRow).join('')}</section>`;
    if (next) {
      const mine = Logic.myInvites(s, u.id).find(x => x.ev.id === next.id && x.invite.status !== 'declined');
      h += `<section class="card"><div class="ev-head"><div><div class="muted small">PRÓXIMO CULTO</div><h2 style="margin:0">${esc(next.title)}</h2>
        <div class="muted">📅 ${fmtDate(next.date)} · 🕖 ${esc(next.time)}</div></div>
        <div class="row">${next.setlist.length ? `<a class="btn primary" href="#/musica/${next.id}/0">🎤 Abrir músicas</a>` : ''}<a class="btn" href="#/setlist/${next.id}">🎼 Setlist</a><a class="btn" href="#/escala/${next.id}">📅 Escala</a></div></div>
        <div class="grid2"><div><h3 style="margin-bottom:6px">Cronograma</h3>${Timeline(next)}</div>
        <div><h3 style="margin-bottom:6px">Equipe</h3>${SlotChips(next)}${mine ? `<p class="small muted" style="margin-top:10px">Você está como ${ROLE_ICON[mine.slot.role]} <b>${esc(mine.slot.role)}</b> (${esc(mine.invite.status === 'confirmed' ? 'confirmado' : 'aguardando')}).</p>` : ''}</div></div></section>`;
      if (mine) h += `<section class="card"><h2>✅ Checklist de preparo</h2><p class="muted small">Marque as músicas que você já estudou/tirou.</p>${StudyList(s, u, next)}</section>`;
    } else h += `<section class="card"><p class="empty">Nenhum culto programado.</p></section>`;

    if (ups.length > 1) h += `<section class="card"><h2>Próximos cultos</h2>${ups.slice(1).map(e => `<a class="member-row" style="text-decoration:none;color:inherit" href="#/escala/${e.id}"><div class="grow"><b>${esc(e.title)}</b><div class="muted small">${fmtDate(e.date)} · ${esc(e.time)}</div></div>→</a>`).join('')}</section>`;

    if (Logic.can(u, 'schedule')) {
      const att = Logic.attention(s);
      h += `<section class="card"><h2>👀 Pontos de atenção nas escalas</h2>${att.length ? att.map(a => `<a class="member-row" style="text-decoration:none;color:inherit" href="#/escala/${a.ev.id}">${Badge(fmtShort(a.ev.date), a.kind)} <span class="grow">${esc(a.text)}</span></a>`).join('') : '<p class="empty">Tudo certo: todas as vagas confirmadas 🎉</p>'}</section>`;
    }
    if (Logic.can(u, 'users')) {
      h += `<section class="card"><h2>📊 Resumo</h2><div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">
        <div class="stat"><b>${s.users.filter(x => x.active).length}</b><span class="muted small">membros ativos</span></div>
        <div class="stat"><b>${ups.length}</b><span class="muted small">cultos futuros</span></div>
        <div class="stat"><b>${s.songs.length}</b><span class="muted small">músicas</span></div>
        <div class="stat"><b>${Logic.past(s).length}</b><span class="muted small">cultos realizados</span></div></div></section>`;
    }
    h += AvisosCard(s, u);
    return Layout(h, 'home');
  },

  escalas() {
    const s = S(), u = Logic.user(s);
    const visible = e => u.profile !== 'musico' || e.slots.some(sl => sl.invited.some(i => i.userId === u.id));
    const ups = Logic.upcoming(s).filter(visible), past = Logic.past(s).filter(visible);
    let h = `<div class="row between"><h1>${u.profile === 'musico' ? 'Minhas escalas' : 'Escalas'}</h1>${Logic.can(u, 'events') ? `<button class="btn primary" data-action="event-new">+ Novo culto</button>` : ''}</div>`;
    if (u.profile === 'musico') h += `<p class="muted">Aqui aparecem os cultos em que o ministro marcou você. Você confirma ou recusa — não é possível se auto-escalar.</p>`;
    h += ups.length ? ups.map(ev => {
      const mine = Logic.myInvites(s, u.id).find(x => x.ev.id === ev.id);
      return `<section class="card"><div class="ev-head"><div><h2 style="margin:0">${esc(ev.title)}</h2><div class="muted">📅 ${fmtDate(ev.date)} · 🕖 ${esc(ev.time)} · Ministro: ${esc((Logic.userById(s, ev.ministerId) || { name: '—' }).name)}</div></div>
        <div class="row"><a class="btn primary" href="#/escala/${ev.id}">${Logic.can(u, 'schedule') ? 'Gerenciar escala' : 'Ver escala'}</a>${Logic.can(u, 'events') ? `<button class="btn danger sm" data-action="event-del"${da({ id: ev.id })}>Excluir</button>` : ''}</div></div>
        ${SlotChips(ev)}${mine ? `<div style="margin-top:10px">${InviteRow(mine)}</div>` : ''}</section>`;
    }).join('') : `<div class="card empty">Nenhuma escala futura${u.profile === 'musico' ? ' para você' : ''}.</div>`;
    if (past.length) h += `<section class="card"><h2>Cultos anteriores</h2>${past.map(e => `<a class="member-row" style="text-decoration:none;color:inherit" href="#/escala/${e.id}"><div class="grow"><b>${esc(e.title)}</b><div class="muted small">${fmtDate(e.date)}</div></div>→</a>`).join('')}</section>`;
    return Layout(h, 'escalas');
  },

  escala(id) {
    const s = S(), u = Logic.user(s), ev = Logic.event(s, id);
    if (!ev) return Layout('<div class="card empty">Culto não encontrado. <a href="#/escalas">Voltar</a></div>', 'escalas');
    const canSched = Logic.can(u, 'schedule'), canEv = Logic.can(u, 'events'), isPast = ev.date < todayISO();
    let h = `<p><a href="#/escalas">← Escalas</a></p>
      <div class="card"><div class="ev-head"><div><h1>${esc(ev.title)}</h1><div class="muted">📅 ${fmtDate(ev.date)} · 🕖 ${esc(ev.time)} · Ministro: ${esc((Logic.userById(s, ev.ministerId) || { name: '—' }).name)}</div>${isPast ? `<div style="margin-top:6px">${Badge('Culto já realizado', '')}</div>` : ''}</div>
        <div class="row"><a class="btn" href="#/setlist/${ev.id}">🎼 Setlist</a>${canEv ? `<button class="btn" data-action="event-edit"${da({ id: ev.id })}>✏️ Editar</button>` : ''}</div></div>
        <h3 style="margin:6px 0">Cronograma</h3>${Timeline(ev)}
        ${canSched ? `<div style="margin-top:8px">${ev.schedule.map((it, i) => `<span class="badge" style="margin:0 6px 6px 0">${esc(it.time)} ${esc(it.label)} <a href="#" data-action="sched-rm"${da({ ev: ev.id, i })} aria-label="Remover">✕</a></span>`).join('')}</div>
        <form class="row" data-form="sched"${da({ ev: ev.id })} style="margin-top:6px"><input class="input" style="width:110px" type="time" name="time" required><input class="input grow" name="label" placeholder="Ex.: Ensaio, passagem de som…" required><button class="btn sm">+ Adicionar</button></form>` : ''}</div>
      <h2>Equipe por função</h2>`;
    h += ev.slots.filter(sl => sl.needed > 0 || sl.invited.length || canSched).map(sl => SlotCard(ev, sl, u, canSched)).join('');
    return Layout(h, 'escalas');
  },

  setlist(evId) {
    const s = S(), u = Logic.user(s), ups = Logic.upcoming(s);
    const ev = (evId && Logic.event(s, evId)) || ups[0];
    if (!ev) return Layout('<h1>Setlist</h1><div class="card empty">Nenhum culto programado.</div>', 'setlist');
    const can = Logic.can(u, 'setlist'), total = Logic.setlistSeconds(s, ev);
    let h = `<h1>Setlist</h1><div class="tabs">${ups.map(e => `<a class="chip ${e.id === ev.id ? 'on' : ''}" href="#/setlist/${e.id}" style="text-decoration:none;color:inherit">${esc(fmtShort(e.date))} · ${esc(e.title.split(' — ')[0])}</a>`).join('')}</div>
      <section class="card"><div class="ev-head"><div><h2 style="margin:0">${esc(ev.title)}</h2><div class="muted">📅 ${fmtDate(ev.date)} · 🕖 ${esc(ev.time)}</div></div>
      <div class="row">${Badge('⏱ Louvor: ' + fmtTotal(total), 'info')}${Badge(ev.setlist.length + ' música(s)', '')}${ev.setlist.length ? `<a class="btn primary" href="#/musica/${ev.id}/0">🎤 Abrir músicas</a>` : ''}</div></div>`;
    if (!ev.setlist.length) h += '<p class="empty">Repertório vazio.</p>';
    h += `<div id="setlistBox">` + ev.setlist.map((it, i) => {
      const song = Logic.song(s, it.songId); if (!song) return '';
      const team = ev.slots.flatMap(sl => sl.invited.filter(x => x.status !== 'declined').map(x => x.userId)).filter((v, k, a) => a.indexOf(v) === k);
      const studiedN = team.filter(uid_ => s.studied[`${uid_}|${ev.id}|${song.id}`]).length;
      const mineDone = !!s.studied[`${u.id}|${ev.id}|${song.id}`];
      return `<div class="sl-item"${can ? ` draggable="true"${da({ dragev: ev.id, dragi: i })}` : ''}>
        ${can ? '<span class="handle" title="Arraste para reordenar">☰</span>' : ''}<span class="num">${i + 1}</span>
        <div class="grow"><b>${esc(song.title)}</b><div class="badges">${can ? `<select class="select inline" data-change="setlist-key"${da({ ev: ev.id, i })} aria-label="Tom">${Opts(KEYS, it.key)}</select>` : Badge('Tom ' + esc(it.key), 'info')}
          ${Badge('♩ ' + song.bpm + ' BPM')}${Badge('⏱ ' + fmtDur(song.dur))}${it.key !== song.key ? Badge('original: ' + esc(song.key)) : ''}
          ${can ? Badge(`Estudaram ${studiedN}/${team.length}`, studiedN === team.length && team.length ? 'ok' : '') : ''}</div></div>
        <div class="row-actions">
          ${!can ? `<label class="small"><input type="checkbox" data-change="studied"${da({ ev: ev.id, song: song.id })}${mineDone ? ' checked' : ''}> Estudei</label>` : ''}
          <a class="btn sm" href="#/musica/${ev.id}/${i}">Abrir</a>
          ${can ? `<button class="btn sm icon" data-action="sl-up"${da({ ev: ev.id, i })} aria-label="Subir"${i === 0 ? ' disabled' : ''}>↑</button><button class="btn sm icon" data-action="sl-down"${da({ ev: ev.id, i })} aria-label="Descer"${i === ev.setlist.length - 1 ? ' disabled' : ''}>↓</button><button class="btn sm danger icon" data-action="sl-rm"${da({ ev: ev.id, i })} aria-label="Remover">✕</button>` : ''}
        </div></div>`;
    }).join('') + `</div>`;
    if (can) {
      const avail = s.songs.filter(x => !ev.setlist.some(i => i.songId === x.id));
      h += `<form class="row" data-form="sl-add"${da({ ev: ev.id })} style="margin-top:12px"><select class="select grow" name="songId" required><option value="">+ Adicionar música ao culto…</option>${avail.map(x => `<option value="${x.id}">${esc(x.title)} (${esc(x.key)})</option>`).join('')}</select><button class="btn primary">Adicionar</button></form>
        <p class="small muted">Dica: arraste ☰ para reordenar (computador) ou use ↑ ↓ (celular).</p>`;
    }
    return Layout(h + '</section>', 'setlist');
  },

  musicas() {
    const s = S(), u = Logic.user(s), can = Logic.can(u, 'songs'), ups = Logic.upcoming(s);
    if (!UI.addTarget || !ups.some(e => e.id === UI.addTarget)) UI.addTarget = ups[0] ? ups[0].id : '';
    let h = `<div class="row between"><h1>Músicas</h1>${can ? `<button class="btn primary" data-action="song-new">+ Nova música</button>` : ''}</div>
      <div class="tabs"><button class="chip ${UI.musicTab === 'historico' ? 'on' : ''}" data-action="music-tab"${da({ tab: 'historico' })}>🕘 Já cantadas</button><button class="chip ${UI.musicTab === 'biblioteca' ? 'on' : ''}" data-action="music-tab"${da({ tab: 'biblioteca' })}>📚 Biblioteca</button></div>
      <div class="card"><div class="form-row"><label class="field" style="margin:0">Buscar<input class="input" id="f-q" data-input="fq" value="${esc(UI.fq)}" placeholder="Título ou artista"></label>
      ${UI.musicTab === 'historico' ? `<label class="field" style="margin:0">Filtro<select class="select" data-change="fperiod">${[['all', 'Todas'], ['r30', 'Cantadas nos últimos 30 dias'], ['o60', 'Sem cantar há mais de 60 dias'], ['never', 'Nunca cantadas']].map(([v, l]) => `<option value="${v}"${UI.fperiod === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field" style="margin:0">Ordenar<select class="select" data-change="fsort">${[['recent', 'Cantadas mais recentemente'], ['old', 'Há mais tempo sem cantar'], ['count', 'Mais tocadas no ano'], ['az', 'A–Z']].map(([v, l]) => `<option value="${v}"${UI.fsort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      ${can && ups.length ? `<label class="field" style="margin:0">Adicionar ao culto<select class="select" data-change="addtarget">${ups.map(e => `<option value="${e.id}"${e.id === UI.addTarget ? ' selected' : ''}>${esc(fmtShort(e.date))} · ${esc(e.title.split(' — ')[0])}</option>`).join('')}</select></label>` : ''}</div></div>`;
    let list = s.songs.map(x => ({ song: x, st: Logic.songStats(s, x.id) }));
    const q = UI.fq.trim().toLowerCase();
    if (q) list = list.filter(x => (x.song.title + ' ' + x.song.artist).toLowerCase().includes(q));
    if (UI.musicTab === 'historico') {
      if (UI.fperiod === 'r30') list = list.filter(x => x.st.daysAgo != null && x.st.daysAgo <= 30);
      if (UI.fperiod === 'o60') list = list.filter(x => x.st.daysAgo != null && x.st.daysAgo > 60);
      if (UI.fperiod === 'never') list = list.filter(x => x.st.total === 0);
      const cmp = { recent: (a, b) => (b.st.last || '').localeCompare(a.st.last || ''), old: (a, b) => (a.st.last || '').localeCompare(b.st.last || ''), count: (a, b) => b.st.yearCount - a.st.yearCount, az: (a, b) => a.song.title.localeCompare(b.song.title) }[UI.fsort];
      list.sort(cmp);
    } else list.sort((a, b) => a.song.title.localeCompare(b.song.title));
    h += list.length ? list.map(({ song, st }) => {
      const inSet = ups.filter(e => e.setlist.some(i => i.songId === song.id));
      return `<div class="member-row" style="margin-bottom:8px"><div class="grow"><b>${esc(song.title)}</b> <span class="muted small">· ${esc(song.artist)}</span>
        <div class="badges">${Badge('Tom ' + esc(song.key), 'info')}${Badge('♩ ' + song.bpm)}${Badge('⏱ ' + fmtDur(song.dur))}
        ${UI.musicTab === 'historico' ? (st.last ? Badge(`Última vez: ${fmtShort(st.last)} (há ${st.daysAgo} dias)`, st.daysAgo <= 14 ? 'warn' : 'ok') + Badge(`${st.yearCount}x no ano`) + (st.lastMinister ? Badge('Ministrou: ' + esc(st.lastMinister)) : '') : Badge('Nunca cantada', 'info')) : ''}
        ${inSet.map(e => Badge('No setlist: ' + esc(fmtShort(e.date)), 'ok')).join('')}</div></div>
        <div class="row-actions"><a class="btn sm" href="#/musica/lib/${song.id}">Abrir</a>
        ${can ? `<button class="btn sm" data-action="song-edit"${da({ id: song.id })}>✏️</button>${UI.addTarget ? `<button class="btn sm primary" data-action="song-add"${da({ id: song.id })}>+ Culto</button>` : ''}` : ''}</div></div>`;
    }).join('') : '<div class="card empty">Nenhuma música encontrada.</div>';
    return Layout(h, 'musicas');
  },

  membros() {
    const s = S(), me = Logic.user(s);
    let h = `<div class="row between"><h1>Membros</h1><button class="btn primary" data-action="user-new">+ Novo integrante</button></div><p class="muted">Defina perfil de acesso, ative/desative membros e vincule as funções de cada pessoa.</p>`;
    h += s.users.map(u => {
      const self = u.id === me.id;
      return `<div class="card ${u.active ? '' : 'off'}" style="${u.active ? '' : 'opacity:.7'}"><div class="row">${Avatar(u)}<div class="grow"><b>${esc(u.name)}</b> ${self ? Badge('você', 'info') : ''}<div class="muted small">${esc(u.email)}</div></div>
        <select class="select inline" data-change="user-profile"${da({ id: u.id })}${self ? ' disabled' : ''} aria-label="Perfil">${Object.entries(PROFILES).map(([k, v]) => `<option value="${k}"${u.profile === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <label class="small"><input type="checkbox" data-change="user-active"${da({ id: u.id })}${u.active ? ' checked' : ''}${self ? ' disabled' : ''}> Ativo</label>
        <button class="btn sm" data-action="user-edit"${da({ id: u.id })}>✏️</button>${self ? '' : `<button class="btn sm danger" data-action="user-del"${da({ id: u.id })}>🗑</button>`}</div>
        <div class="badges" style="margin-top:10px">${ROLES.map(r => `<button class="chip ${u.roles.includes(r) ? 'on' : ''}" data-action="user-role"${da({ id: u.id, role: r })}>${ROLE_ICON[r]} ${r}</button>`).join('')}</div></div>`;
    }).join('');
    return Layout(h, 'membros');
  },

  ajustes() {
    const s = S();
    return Layout(`<h1>Ajustes</h1><section class="card"><h2>Ministério</h2><form class="row" data-form="ministry"><input class="input grow" name="name" value="${esc(s.ministry.name)}" required><button class="btn primary">Salvar nome</button></form></section>
      <section class="card"><h2>Tema visual</h2><p class="muted small">Também disponível no topo de qualquer tela.</p>${ThemeSelect()}</section>
      <section class="card"><h2>Dados de teste</h2><p class="muted small">Tudo é salvo apenas neste navegador (localStorage).</p><button class="btn danger" data-action="restore">Restaurar dados de exemplo</button></section>`, 'ajustes');
  },
};

function SlotCard(ev, sl, u, canSched) {
  const s = S(), conf = Logic.confirmedCount(sl), key = `${ev.id}|${sl.role}`, hasDecl = sl.invited.some(i => i.status === 'declined');
  const rows = sl.invited.map(i => {
    const m = Logic.userById(s, i.userId); if (!m) return '';
    const mine = i.userId === u.id, st = canSched ? Logic.memberStats(s, i.userId) : null, cf = canSched ? Logic.conflicts(s, i.userId, ev, sl.role) : [];
    return `<div class="member-row ${mine ? 'mine' : ''}">${Avatar(m)}<div class="grow"><b>${esc(m.name)}</b> ${StatusBadge(i.status)}
      ${canSched ? `<div class="badges">${StatBadges(st)}${cf.map(c => Badge('⚠ ' + esc(c), 'warn')).join('')}</div>` : ''}
      ${i.status === 'declined' && i.reason ? `<div class="muted small">Motivo: ${esc(i.reason)}</div>` : ''}</div>
      <div class="row-actions">${mine && ev.date >= todayISO() ? RespondButtons(ev, sl.role, i.status) : ''}${canSched ? `<button class="btn sm ghost" data-action="uninvite"${da({ ev: ev.id, role: sl.role, user: i.userId })}>Remover</button>` : ''}</div></div>`;
  }).join('');
  let sug = '';
  if (canSched && UI.open[key]) {
    const list = Logic.suggestions(s, ev, sl.role);
    sug = `<div class="suggest"><div class="small muted" style="margin-bottom:8px">Elegíveis para ${esc(sl.role)} — ordenados por quem está há mais tempo sem ser escalado:</div>
      ${list.length ? list.map(x => `<div class="member-row">${Avatar(x.user)}<div class="grow"><b>${esc(x.user.name)}</b><div class="badges">${StatBadges(x.stats)}${x.conflicts.map(c => Badge('⚠ ' + esc(c), 'warn')).join('')}</div></div>
        <button class="btn sm primary" data-action="invite"${da({ ev: ev.id, role: sl.role, user: x.user.id })}>Marcar</button></div>`).join('') : '<p class="muted small">Ninguém mais com essa função cadastrada. Vincule funções em Membros.</p>'}</div>`;
  }
  return `<div class="slot"><div class="slot-h"><h3>${ROLE_ICON[sl.role]} ${esc(sl.role)}</h3>
    ${Badge(`${conf}/${sl.needed} confirmado(s)`, sl.needed === 0 ? '' : conf >= sl.needed ? 'ok' : 'warn')}
    ${canSched ? `<span class="counter small">Vagas <button class="btn sm icon" data-action="needed"${da({ ev: ev.id, role: sl.role, d: -1 })}>−</button><b>${sl.needed}</b><button class="btn sm icon" data-action="needed"${da({ ev: ev.id, role: sl.role, d: 1 })}>+</button></span>` : ''}</div>
    ${rows || '<p class="muted small">Ninguém marcado ainda.</p>'}
    ${canSched ? `<div style="margin-top:8px"><button class="btn sm" data-action="toggle-suggest"${da({ ev: ev.id, role: sl.role })}>${UI.open[key] ? 'Fechar painel' : (hasDecl ? '🔁 Convocar substituto' : '➕ Marcar integrantes')}</button></div>` : ''}${sug}</div>`;
}

/* ---------- Modais ---------- */
function ModalHost() {
  const m = UI.modal; if (!m) return '';
  const s = S();
  let body = '';
  if (m.type === 'decline') {
    body = `<h2>Não posso participar</h2><p class="muted">Conte ao ministro o motivo, para ele poder convocar um substituto.</p>
      <form data-form="decline"${da({ ev: m.ev, role: m.role })}><label class="field">Motivo<textarea class="textarea" name="reason" required placeholder="Ex.: viagem, trabalho, saúde…"></textarea></label>
      <div class="row"><button class="btn danger">Confirmar recusa</button><button type="button" class="btn ghost" data-action="close-modal">Cancelar</button></div></form>`;
  } else if (m.type === 'event') {
    const ev = m.id ? Logic.event(s, m.id) : { title: '', date: todayISO(), time: '19:30', ministerId: 'u2' };
    const ministers = s.users.filter(u => u.active && u.profile !== 'musico');
    body = `<h2>${m.id ? 'Editar culto' : 'Novo culto'}</h2><form data-form="event"${da({ id: m.id || '' })}>
      <label class="field">Título<input class="input" name="title" value="${esc(ev.title)}" required></label>
      <div class="form-row"><label class="field">Data<input class="input" type="date" name="date" value="${esc(ev.date)}" required></label><label class="field">Horário<input class="input" type="time" name="time" value="${esc(ev.time)}" required></label></div>
      <label class="field">Ministro responsável<select class="select" name="ministerId">${ministers.map(u => `<option value="${u.id}"${u.id === ev.ministerId ? ' selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>
      <div class="row"><button class="btn primary">Salvar</button><button type="button" class="btn ghost" data-action="close-modal">Cancelar</button></div></form>`;
  } else if (m.type === 'user') {
    const u = m.id ? Logic.userById(s, m.id) : { name: '', email: '', profile: 'musico', roles: [] };
    body = `<h2>${m.id ? 'Editar integrante' : 'Novo integrante'}</h2><form data-form="user"${da({ id: m.id || '' })}>
      <label class="field">Nome<input class="input" name="name" value="${esc(u.name)}" required></label>
      <div class="form-row"><label class="field">E-mail<input class="input" type="email" name="email" value="${esc(u.email)}" required></label>
      <label class="field">Senha ${m.id ? '(vazio = manter)' : ''}<input class="input" name="password" placeholder="${m.id ? '••••••' : '123456'}"></label></div>
      <label class="field">Perfil<select class="select" name="profile">${Object.entries(PROFILES).map(([k, v]) => `<option value="${k}"${u.profile === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <div class="field">Funções / instrumentos<div class="badges" style="margin-top:6px">${ROLES.map(r => `<label class="chip"><input type="checkbox" name="roles" value="${r}"${u.roles.includes(r) ? ' checked' : ''}> ${ROLE_ICON[r]} ${r}</label>`).join('')}</div></div>
      <div class="row"><button class="btn primary">Salvar</button><button type="button" class="btn ghost" data-action="close-modal">Cancelar</button></div></form>`;
  } else if (m.type === 'song') {
    const x = m.id ? Logic.song(s, m.id) : { title: '', artist: '', key: 'G', bpm: 72, dur: 240, capo: 0, chordpro: '@geral: \n@estrutura: Intro · Verso 1 · Refrão\n# Intro\n[G] [D] [Em] [C]\n# Verso 1\n@din: suave\n@vox: Vocal solo\n[G]Escreva a letra e os [D]acordes aqui\n# Refrão\n[Em]Mais uma [C]linha' };
    body = `<h2>${m.id ? 'Editar música' : 'Nova música'}</h2><form data-form="song"${da({ id: m.id || '' })}>
      <div class="form-row"><label class="field">Título<input class="input" name="title" value="${esc(x.title)}" required></label><label class="field">Artista / autor<input class="input" name="artist" value="${esc(x.artist)}"></label></div>
      <div class="form-row"><label class="field">Tom original<select class="select" name="key">${Opts(KEYS, x.key)}</select></label><label class="field">BPM<input class="input" type="number" name="bpm" value="${x.bpm}"></label>
      <label class="field">Duração (m:ss)<input class="input" name="dur" value="${fmtDur(x.dur)}"></label><label class="field">Capotraste<input class="input" type="number" min="0" max="9" name="capo" value="${x.capo}"></label></div>
      <label class="field">Letra e cifra (formato abaixo)<textarea class="textarea code" name="chordpro" spellcheck="false">${esc(x.chordpro)}</textarea></label>
      <p class="small muted"><b>Formato:</b> acordes entre colchetes antes da sílaba (<code>[G]Senhor</code>). <code># Verso 1</code> inicia uma seção. Em cada seção: <code>@din:</code> dinâmica, <code>@vox:</code> vozes, <code>@deixa:</code> deixas. No topo: <code>@geral:</code>, <code>@estrutura:</code>, <code>@bat:</code>, <code>@baixo:</code>, <code>@tec:</code>, <code>@violao:</code>.</p>
      <div class="row"><button class="btn primary">Salvar</button>${m.id ? `<button type="button" class="btn danger" data-action="song-del"${da({ id: m.id })}>Excluir</button>` : ''}<button type="button" class="btn ghost" data-action="close-modal">Cancelar</button></div></form>`;
  }
  return `<div class="modal-bg" data-action="modal-bg"><div class="modal ${m.type === 'song' ? 'wide' : ''}" role="dialog" aria-modal="true">${body}</div></div>`;
}

/* ---------- Visão da música / Modo Palco ---------- */
const ROLE_TAB = { 'Violão': 'cifra', 'Guitarra': 'cifra', 'Baixo': 'baixo', 'Vocal': 'vocal', 'Back Vocal': 'vocal', 'Bateria': 'estrutura', 'Teclado': 'estrutura', 'Mídia': 'letra' };
const TABS = [['cifra', '🎸 Cifra'], ['baixo', '〰️ Baixo'], ['vocal', '🎤 Vocal'], ['estrutura', '🥁 Estrutura'], ['letra', '🖥️ Letra']];

function songContext(s, evId, idx) {
  if (evId === 'lib') { const song = Logic.song(s, idx); return song ? { ev: null, item: { songId: song.id, key: song.key }, song, idx: -1 } : null; }
  const ev = Logic.event(s, evId), item = ev && ev.setlist[+idx], song = item && Logic.song(s, item.songId);
  return song ? { ev, item, song, idx: +idx } : null;
}
function getView(s, user, song, role) {
  const v = s.view[`${user.id}:${song.id}`] || {};
  return { t: v.t || 0, capo: v.capo != null ? v.capo : (['Violão', 'Guitarra'].includes(role) ? song.capo || 0 : 0) };
}
function SongBody(song, mode, total, capo, role) {
  const p = Song.parse(song.chordpro), keyNow = Song.txKey(song.key, total);
  const note = (k, label) => p.meta[k] ? `<span class="note"><b>${label}:</b> ${esc(p.meta[k])}</span>` : '';
  const secHead = sec => `<div class="sec-h">${esc(sec.name)}${sec.meta.din ? Badge('🔊 ' + esc(sec.meta.din), 'info') : ''}</div>`;
  const lines = (sec, fmt) => sec.lines.map(l => {
    if (fmt && l.hasChords) return `<div class="ln">${l.segs.map(g => `<span class="seg"><span class="c">${g.chord ? esc(fmt(g.chord)) : '&nbsp;'}</span><span class="l">${g.text ? esc(g.text) : '&nbsp;'}</span></span>`).join('')}</div>`;
    return `<div class="ln"><span class="l">${esc(l.plain) || '&nbsp;'}</span></div>`;
  }).join('');
  const lyricOnly = sec => { const ls = sec.lines.filter(l => !l.instrumental); return ls.length ? ls.map(l => `<div class="ln"><span class="l">${esc(l.plain.trim())}</span></div>`).join('') : '<div class="ln inst">♪ instrumental</div>'; };
  let info = `<div class="song-info">${Badge('Tom: ' + esc(keyNow), 'info')}${Badge('♩ ' + song.bpm + ' BPM')}`;
  let out = '';
  if (mode === 'cifra') {
    const shapeKey = Song.txKey(song.key, total - capo), flats = FLAT_KEYS.has(shapeKey);
    info += (capo ? Badge(`Capotraste na casa ${capo} → formas em ${esc(shapeKey)}`, 'warn') : Badge('Sem capotraste')) + '</div>';
    out = info + note('violao', 'Violão/Guitarra') + note('geral', 'Geral') + p.sections.map(sec => `<div class="sec">${secHead(sec)}${sec.meta.deixa ? `<span class="note">🔔 ${esc(sec.meta.deixa)}</span>` : ''}${lines(sec, c => Song.txChord(c, total - capo, flats))}</div>`).join('');
  } else if (mode === 'baixo') {
    const flats = FLAT_KEYS.has(keyNow);
    info += Badge('Só tônicas / baixo do acorde', '') + '</div>';
    out = info + note('baixo', 'Groove / dinâmica') + note('bat', 'Bateria (referência)') + p.sections.map(sec => `<div class="sec">${secHead(sec)}${sec.meta.deixa ? `<span class="note">🔔 ${esc(sec.meta.deixa)}</span>` : ''}${lines(sec, c => Song.txRoot(Song.bassNote(c).match(/^[A-G][#b]?/)[0], total, flats))}</div>`).join('');
  } else if (mode === 'vocal') {
    info += Badge(role === 'Back Vocal' ? 'Back vocal: siga as marcações de voz' : 'Vocal: letra e dinâmica', '') + '</div>';
    out = info + note('geral', 'Geral') + p.sections.map(sec => `<div class="sec">${secHead(sec)}${sec.meta.vox ? `<span class="note vox"><b>🎙 Vozes:</b> ${esc(sec.meta.vox)}</span>` : ''}${sec.meta.deixa ? `<span class="note">🔔 ${esc(sec.meta.deixa)}</span>` : ''}${lyricOnly(sec)}</div>`).join('');
  } else if (mode === 'estrutura') {
    const flats = FLAT_KEYS.has(keyNow);
    info += '</div>';
    out = info + (p.meta.estrutura ? `<div class="struct">${p.meta.estrutura.split('·').map(x => `<span>${esc(x.trim())}</span>`).join('')}</div>` : '')
      + note('geral', 'Geral') + note('bat', 'Bateria') + note('tec', 'Teclado') + note('baixo', 'Baixo')
      + p.sections.map(sec => `<div class="sec-card">${secHead(sec)}${sec.meta.deixa ? `<span class="note">🔔 <b>Deixa:</b> ${esc(sec.meta.deixa)}</span>` : ''}${sec.meta.vox ? `<span class="note">🎙 ${esc(sec.meta.vox)}</span>` : ''}
        <div class="prog">${sec.lines.filter(l => l.hasChords).map(l => esc(l.segs.filter(g => g.chord).map(g => Song.txChord(g.chord, total, flats)).join('  |  '))).join('<br>')}</div></div>`).join('');
  } else {
    info += '</div>';
    out = info + p.sections.map(sec => `<div class="sec">${secHead(sec)}${lyricOnly(sec)}</div>`).join('');
  }
  return out;
}

Pages.musica = function (evId, idx) {
  const s = S(), u = Logic.user(s), ctx = songContext(s, evId, idx);
  if (!ctx) return `<div class="login-wrap"><div class="card empty">Música não encontrada. <a href="#/home">Início</a></div></div>`;
  const { ev, item, song } = ctx, role = Logic.roleIn(s, u, ev);
  const skey = `${evId}/${idx}`;
  if (UI.songKey !== skey) { UI.songKey = skey; }
  if (!UI.songTab) UI.songTab = ROLE_TAB[role] || 'letra';
  const base = Song.semisBetween(song.key, item.key), v = getView(s, u, song, role), total = base + v.t;
  const stage = s.prefs.stage, hasPrev = ev && ctx.idx > 0, hasNext = ev && ctx.idx < ev.setlist.length - 1;
  const back = ev ? `#/setlist/${ev.id}` : '#/musicas';
  const nav = d => `#/musica/${evId}/${ctx.idx + d}`;
  return `<div class="songview" data-stage="${stage ? 1 : 0}">
    <div class="song-top"><a class="btn sm" href="${back}" data-action="stop-auto">← Sair</a>
      <div class="song-title"><b>${ev ? `${ctx.idx + 1}/${ev.setlist.length} · ` : ''}${esc(song.title)}</b><span class="muted small">${ev ? esc(ev.title.split(' — ')[0]) + ' · ' : ''}${ROLE_ICON[role] || ''} ${esc(role)}</span></div>
      <div class="row" style="gap:6px"><a class="btn sm ${hasPrev ? '' : 'hidden'}" href="${hasPrev ? nav(-1) : '#'}" data-action="stop-auto">◀ Anterior</a><a class="btn sm primary ${hasNext ? '' : 'hidden'}" href="${hasNext ? nav(1) : '#'}" data-action="stop-auto">Próxima ▶</a></div></div>
    <div class="song-tools">
      <div class="group only-rehearsal">${TABS.map(([id, l]) => `<button class="chip ${UI.songTab === id ? 'on' : ''}" data-action="song-tab"${da({ tab: id })}>${l}</button>`).join('')}</div>
      <div class="group"><span class="lbl">Tom</span><button class="btn sm icon" data-action="tx"${da({ d: -1 })} aria-label="Descer meio tom">−</button><b style="min-width:2.2em;text-align:center">${esc(Song.txKey(song.key, total))}</b><button class="btn sm icon" data-action="tx"${da({ d: 1 })} aria-label="Subir meio tom">+</button>
        ${v.t ? `<button class="btn sm ghost" data-action="tx-reset" title="Voltar ao tom do culto">↺</button>` : ''}</div>
      ${UI.songTab === 'cifra' ? `<div class="group only-rehearsal"><span class="lbl">Capo</span><select class="select inline" data-change="capo" aria-label="Capotraste">${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}"${n === v.capo ? ' selected' : ''}>${n === 0 ? 'sem' : 'casa ' + n}</option>`).join('')}</select></div>` : ''}
      <div class="group"><span class="lbl">Fonte</span><button class="btn sm icon" data-action="font"${da({ d: -2 })}>A−</button><button class="btn sm icon" data-action="font"${da({ d: 2 })}>A+</button></div>
      <div class="group"><button class="btn sm ${Auto.on ? 'primary' : ''}" data-action="auto">${Auto.on ? '⏸ Rolagem' : '▶ Rolagem'}</button><input type="range" min="1" max="10" value="${s.prefs.speed}" data-input="speed" aria-label="Velocidade da rolagem"></div>
      <div class="group"><button class="btn sm ${stage ? 'primary' : ''}" data-action="stage">${stage ? '🎬 Modo palco' : '🎬 Palco'}</button></div></div>
    <div class="song-scroll" id="songScroll"><div class="song-body">${SongBody(song, UI.songTab, total, v.capo, role)}</div></div></div>`;
};

/* =====================================================================
   4. CONTROLE — router, render e eventos
   ===================================================================== */
const Auto = { on: false, raf: null, last: 0, pos: 0 };
function autoLoop(ts) {
  if (!Auto.on) return;
  const el = document.getElementById('songScroll');
  if (el) {
    if (!Auto.last) Auto.last = ts;
    const dt = ts - Auto.last; Auto.last = ts;
    if (Math.abs(el.scrollTop - Auto.pos) > 3) Auto.pos = el.scrollTop;
    Auto.pos += S().prefs.speed * 7 * dt / 1000;
    el.scrollTop = Auto.pos;
  }
  Auto.raf = requestAnimationFrame(autoLoop);
}
function startAuto() { cancelAnimationFrame(Auto.raf); Auto.on = true; Auto.last = 0; const el = document.getElementById('songScroll'); Auto.pos = el ? el.scrollTop : 0; Auto.raf = requestAnimationFrame(autoLoop); }
function stopAuto() { Auto.on = false; cancelAnimationFrame(Auto.raf); }

function parseRoute() { const h = location.hash.replace(/^#\/?/, ''); const [name, ...params] = h.split('/'); return { name: name || 'home', params }; }
function go(hash) { location.hash = hash; }

function renderRoute() {
  const s = S(), user = Logic.user(s);
  if (!user) return Pages.login();
  const r = parseRoute();
  const need = { membros: 'users', ajustes: 'users' }[r.name];
  if (need && !Logic.can(user, need)) { go('#/home'); return Pages.home(); }
  switch (r.name) {
    case 'login': case 'home': return Pages.home();
    case 'escalas': return Pages.escalas();
    case 'escala': return Pages.escala(r.params[0]);
    case 'setlist': return Pages.setlist(r.params[0]);
    case 'musicas': return Pages.musicas();
    case 'membros': return Pages.membros();
    case 'ajustes': return Pages.ajustes();
    case 'musica': return Pages.musica(r.params[0], r.params[1]);
    default: return Pages.home();
  }
}

function render() {
  const app = document.getElementById('app'), s = S();
  const ae = document.activeElement, focusId = ae && ae.id; let ss, se;
  try { ss = ae.selectionStart; se = ae.selectionEnd; } catch (e) { /* input sem seleção */ }
  const sc = document.getElementById('songScroll'), st = sc ? sc.scrollTop : 0, prevKey = UI.songKey;
  document.documentElement.setAttribute('data-theme', s.theme);
  document.documentElement.style.setProperty('--song-fs', s.prefs.fs + 'px');
  const r = parseRoute();
  if (r.name !== 'musica') { UI.songKey = ''; UI.songTab = null; if (Auto.on) stopAuto(); }
  app.innerHTML = renderRoute();
  const sc2 = document.getElementById('songScroll');
  if (sc2) { sc2.scrollTop = UI.songKey === prevKey ? st : 0; if (Auto.on) startAuto(); }
  if (focusId) { const el = document.getElementById(focusId); if (el) { el.focus(); try { el.setSelectionRange(ss, se); } catch (e) { /* ok */ } } }
}
function toast(msg) {
  const box = document.getElementById('toasts'), el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg; box.appendChild(el); setTimeout(() => el.remove(), 2400);
}
const me = () => Logic.user(S());
const closeModal = () => { UI.modal = null; render(); };

/* ---------- Handlers de clique (data-action) ---------- */
const H = {
  'quick-login': d => { Actions.loginAs(d.id); UI.loginError = ''; go('#/home'); },
  'logout': () => { stopAuto(); Actions.logout(); go('#/home'); },
  'restore': () => { if (confirm('Restaurar os dados de exemplo? Alterações feitas nos testes serão perdidas.')) { Store.reset(); toast('Dados de exemplo restaurados'); } },
  'respond-yes': d => { Actions.respond(d.ev, d.role, me().id, 'confirmed'); toast('Presença confirmada ✓'); },
  'respond-no': d => { UI.modal = { type: 'decline', ev: d.ev, role: d.role }; render(); },
  'invite': d => { Actions.invite(d.ev, d.role, d.user); toast('Integrante marcado'); },
  'uninvite': d => Actions.uninvite(d.ev, d.role, d.user),
  'needed': d => Actions.setNeeded(d.ev, d.role, +d.d),
  'toggle-suggest': d => { const k = `${d.ev}|${d.role}`; UI.open[k] = !UI.open[k]; render(); },
  'sched-rm': (d, el, e) => { e.preventDefault(); Actions.removeSchedule(d.ev, +d.i); },
  'sl-up': d => Actions.moveSetlist(d.ev, +d.i, +d.i - 1),
  'sl-down': d => Actions.moveSetlist(d.ev, +d.i, +d.i + 1),
  'sl-rm': d => Actions.removeFromSetlist(d.ev, +d.i),
  'aviso-rm': d => Actions.removeAviso(d.id),
  'event-new': () => { UI.modal = { type: 'event' }; render(); },
  'event-edit': d => { UI.modal = { type: 'event', id: d.id }; render(); },
  'event-del': d => { if (confirm('Excluir este culto e sua escala?')) Actions.deleteEvent(d.id); },
  'user-new': () => { UI.modal = { type: 'user' }; render(); },
  'user-edit': d => { UI.modal = { type: 'user', id: d.id }; render(); },
  'user-role': d => Actions.toggleUserRole(d.id, d.role),
  'user-del': d => { if (confirm('Remover este integrante?')) Actions.deleteUser(d.id); },
  'song-new': () => { UI.modal = { type: 'song' }; render(); },
  'song-edit': d => { UI.modal = { type: 'song', id: d.id }; render(); },
  'song-del': d => { if (confirm('Excluir esta música (também sai dos setlists)?')) { UI.modal = null; Actions.deleteSong(d.id); } },
  'song-add': d => { Actions.addToSetlist(UI.addTarget, d.id); toast('Música adicionada ao setlist'); },
  'music-tab': d => { UI.musicTab = d.tab; render(); },
  'close-modal': () => closeModal(),
  'modal-bg': (d, el, e) => { if (e.target === el) closeModal(); },
  'stop-auto': () => stopAuto(),
  /* — visão da música — */
  'song-tab': d => { UI.songTab = d.tab; render(); },
  'tx': d => { const c = songCtx(); Actions.setView(c.u.id, c.song.id, { t: c.v.t + +d.d, capo: c.v.capo }); },
  'tx-reset': () => { const c = songCtx(); Actions.setView(c.u.id, c.song.id, { t: 0, capo: c.v.capo }); },
  'font': d => { Actions.setPrefs({ fs: Math.max(14, Math.min(64, S().prefs.fs + +d.d)) }); },
  'auto': () => { if (Auto.on) stopAuto(); else startAuto(); render(); },
  'stage': () => Actions.setPrefs({ stage: !S().prefs.stage }),
};
function songCtx() {
  const r = parseRoute(), s = S(), u = me(), ctx = songContext(s, r.params[0], r.params[1]), role = Logic.roleIn(s, u, ctx.ev);
  return { u, song: ctx.song, v: getView(s, u, ctx.song, role) };
}

/* ---------- Selects/checkboxes (data-change) ---------- */
const C = {
  'theme': v => Actions.setTheme(v),
  'studied': (v, d, el) => Actions.toggleStudied(me().id, d.ev, d.song, el.checked),
  'setlist-key': (v, d) => Actions.setSetlistKey(d.ev, +d.i, v),
  'user-profile': (v, d) => Actions.patchUser(d.id, { profile: v }),
  'user-active': (v, d, el) => Actions.patchUser(d.id, { active: el.checked }),
  'fperiod': v => { UI.fperiod = v; render(); },
  'fsort': v => { UI.fsort = v; render(); },
  'addtarget': v => { UI.addTarget = v; render(); },
  'capo': v => { const c = songCtx(); Actions.setView(c.u.id, c.song.id, { t: c.v.t, capo: +v }); },
};

/* ---------- Formulários (data-form) ---------- */
const F = {
  'login': d => { const err = Actions.login(d.email, d.password); UI.loginError = err || ''; if (err) render(); else go('#/home'); },
  'decline': d => { Actions.respond(d.ev, d.role, me().id, 'declined', d.reason); UI.modal = null; render(); toast('Recusa enviada ao ministro'); },
  'sched': (d, fd, f) => { Actions.addSchedule(f.dataset.ev, d.time, d.label.trim()); },
  'aviso': d => { Actions.addAviso(d.text.trim(), me().id); toast('Aviso publicado'); },
  'sl-add': (d, fd, f) => { if (d.songId) Actions.addToSetlist(f.dataset.ev, d.songId); },
  'event': (d, fd, f) => { Actions.saveEvent({ id: f.dataset.id, title: d.title.trim(), date: d.date, time: d.time, ministerId: d.ministerId }); UI.modal = null; render(); toast('Culto salvo'); },
  'user': (d, fd, f) => { Actions.saveUser({ id: f.dataset.id, name: d.name.trim(), email: d.email.trim(), password: d.password, profile: d.profile, roles: fd.getAll('roles') }); UI.modal = null; render(); toast('Integrante salvo'); },
  'song': (d, fd, f) => { Actions.saveSong({ id: f.dataset.id, ...d }); UI.modal = null; render(); toast('Música salva'); },
  'ministry': d => { Actions.setMinistryName(d.name.trim()); toast('Nome atualizado'); },
};

/* ---------- Registro de eventos ---------- */
function boot() {
  Store.load();
  Store.subscribe(render);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]'); if (!el) return;
    const fn = H[el.dataset.action]; if (fn) fn(el.dataset, el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-change]'); if (!el) return;
    const fn = C[el.dataset.change]; if (fn) fn(el.value, el.dataset, el);
  });
  document.addEventListener('input', e => {
    const el = e.target.closest('[data-input]'); if (!el) return;
    if (el.dataset.input === 'fq') { UI.fq = el.value; render(); }
    if (el.dataset.input === 'speed') { S().prefs.speed = +el.value; Store.persist(); }   // sem re-render: slider fluido
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    const fd = new FormData(f), fn = F[f.dataset.form];
    if (fn) { fn(Object.fromEntries(fd), fd, f); if (f.isConnected && f.dataset.form !== 'login') f.reset(); }
  });
  /* Arrastar e soltar para reordenar o setlist (computador) */
  let dragFrom = null;
  document.addEventListener('dragstart', e => { const it = e.target.closest && e.target.closest('.sl-item[data-dragi]'); if (!it) return; dragFrom = { ev: it.dataset.dragev, i: +it.dataset.dragi }; it.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragFrom.i)); } catch (x) { /* ok */ } });
  document.addEventListener('dragover', e => { const it = e.target.closest && e.target.closest('.sl-item[data-dragi]'); if (!it || !dragFrom) return; e.preventDefault(); document.querySelectorAll('.sl-item.over').forEach(x => x.classList.remove('over')); it.classList.add('over'); });
  document.addEventListener('dragend', () => { dragFrom = null; document.querySelectorAll('.sl-item.over,.sl-item.dragging').forEach(x => x.classList.remove('over', 'dragging')); });
  document.addEventListener('drop', e => { const it = e.target.closest && e.target.closest('.sl-item[data-dragi]'); if (!it || !dragFrom) return; e.preventDefault(); const from = dragFrom.i, to = +it.dataset.dragi, ev = dragFrom.ev; dragFrom = null; Actions.moveSetlist(ev, from, to); });
  window.addEventListener('hashchange', () => { if (parseRoute().name !== 'musica') stopAuto(); render(); });
  render();
}

if (typeof document !== 'undefined' && document.getElementById('app')) boot();
if (typeof module !== 'undefined') module.exports = { Store, Logic, Song, Actions, Pages, SongBody, buildSeed, UI, parseRoute: null, ROLES, PROFILES };
