{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const plat = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/’/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const racine = document.documentElement;

// Jour ou lune sanguine
const lune = $('#lune');
const dis = () => { const n = racine.classList.contains('nuit'); $('span', lune).textContent = n ? lune.dataset.jour : lune.dataset.nuit; };
lune.onclick = () => { const n = racine.classList.toggle('nuit'); try { localStorage.fsNuit = n ? '1' : '0'; } catch (e) {} dis(); };
dis();

// Menu sur petit écran
const nav = $('#nav'), menu = $('#menu');
const ouvre = o => { nav.classList.toggle('ouvert', o); menu.setAttribute('aria-expanded', o); };
menu.onclick = () => ouvre(!nav.classList.contains('ouvert'));
document.addEventListener('click', e => { if (!nav.contains(e.target) && !menu.contains(e.target)) ouvre(false); });
const ici = $('[aria-current]', nav);
if (ici) nav.scrollTop = ici.offsetTop - nav.clientHeight / 2;

// Recherche
const q = $('#q'), res = $('#res');
const INDEX = (window.INDEX || []).map(([u, p, s, x]) => ({u, p, s, x, pp: plat(p), ps: plat(s), px: plat(x)}));
const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let vise = -1;
const cherche = () => {
  const M = plat(q.value).split(/\s+/).filter(m => m.length > 1);
  vise = -1;
  if (!M.length) { res.hidden = true; return; }
  const R = [];
  for (const e of INDEX) {
    let n = 0;
    for (const m of M) {
      const k = (e.ps.startsWith(m) ? 14 : e.ps.includes(m) ? 9 : 0) + (e.pp.includes(m) ? 6 : 0) + (e.px.includes(m) ? 2 : 0);
      if (!k) { n = 0; break; }
      n += k;
    }
    if (n) R.push([n, e]);
  }
  R.sort((a, b) => b[0] - a[0]);
  res.innerHTML = R.slice(0, 10).map(([, e]) => {
    let i = Math.max(0, Math.min(...M.map(m => { const k = e.px.indexOf(m); return k < 0 ? 1e9 : k; })) - 40);
    if (i > e.x.length) i = 0;
    if (i) i = e.x.indexOf(' ', i) + 1;
    let x = esc((i ? '… ' : '') + e.x.slice(i, i + 130) + (e.x.length > i + 130 ? ' …' : ''));
    return `<a href="${esc(e.u)}"><b>${esc(e.s || e.p)}</b>${e.s ? ' · ' + esc(e.p) : ''}${e.x ? `<small>${x}</small>` : ''}</a>`;
  }).join('') || '<p></p>';
  if (!R.length) res.firstChild.textContent = document.documentElement.lang === 'fr' ? 'Aucun résultat' : 'No results';
  res.hidden = false;
  res.scrollTop = 0;
};
q.oninput = cherche;
q.onfocus = cherche;
q.onkeydown = e => {
  const A = $$('a', res);
  if (e.key === 'Escape') { res.hidden = true; q.blur(); }
  if (e.key === 'Enter' && A.length && !res.hidden) A[Math.max(0, vise)].click();
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !A.length) return;
  e.preventDefault();
  vise = (vise + (e.key === 'ArrowDown' ? 1 : A.length - 1) + (vise < 0 && e.key === 'ArrowUp' ? 1 : 0)) % A.length;
  A.forEach((a, i) => a.classList.toggle('vise', i === vise));
  A[vise].scrollIntoView({block: 'nearest'});
};
document.addEventListener('click', e => { if (!e.target.closest('.cherche') || e.target.closest('#res a')) res.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); q.focus(); } });

// Sommaire : section en cours
const T = new Map($$('.toc a').map(a => [decodeURIComponent(a.hash.slice(1)), a]));
if (T.size) {
  const H = $$('article h2[id], article h3[id]');
  const suis = () => {
    let c = H[0];
    for (const h of H) if (h.getBoundingClientRect().top < 130) c = h;
    T.forEach((a, k) => a.classList.toggle('ici', c && k === c.id));
  };
  addEventListener('scroll', suis, {passive: true});
  suis();
}

// Filtre des recettes
const f = $('#filtre');
if (f) f.oninput = () => {
  const M = plat(f.value).split(/\s+/).filter(Boolean);
  let n = 0;
  for (const r of $$('.recette')) { r.hidden = !M.every(m => r.dataset.mots.includes(m)); r.style.display = r.hidden ? 'none' : ''; n += !r.hidden; }
  for (const l of $$('.lot')) l.hidden = !$$('.recette', l).some(r => !r.hidden);
  $('#nb').textContent = $('#nb').textContent.replace(/^\d+/, n);
  $('#aucune').hidden = n > 0;
};

// Château interactif : chaque zone ouvre une photo de près
for (const x of $$('.explorer')) {
  const scene = $('.scene', x), vue = $('img', scene), A = $$('li a', scene), P = $$('polygon', scene);
  let cours = -1, pres, fiche;
  const eclaire = (n, oui) => { P[n].classList.toggle('vise', oui); A[n].classList.toggle('vise', oui); };
  const ferme = () => {
    if (cours < 0) return;
    pres.remove(); fiche.remove(); x.classList.remove('zoom');
    A[cours].classList.remove('ici'); A[cours].focus({preventScroll: true});
    cours = -1;
  };
  const montre = n => {
    const a = A[n], li = a.parentNode, neuf = cours < 0;
    if (!neuf) { pres.remove(); fiche.remove(); A[cours].classList.remove('ici'); }
    cours = n;
    a.classList.add('ici');
    vue.style.transformOrigin = li.style.getPropertyValue('--x') + ' ' + li.style.getPropertyValue('--y');
    x.classList.add('zoom');
    pres = document.createElement('div');
    pres.className = 'pres';
    pres.innerHTML = `<img src="${a.dataset.vue}" alt="">`;
    pres.firstChild.alt = $('b', a).textContent;
    scene.append(pres);
    fiche = document.createElement('div');
    fiche.className = 'fiche';
    fiche.innerHTML = '<h3></h3><p><span></span> <a></a></p><div><button class="bouton">‹</button><button class="bouton"></button><button class="bouton">›</button></div>';
    $('h3', fiche).textContent = $('b', a).textContent;
    $('p span', fiche).textContent = $('span', a).textContent;
    const l = $('p a', fiche), [av, re, ap] = $$('button', fiche);
    l.href = a.getAttribute('href');
    l.textContent = x.dataset.lire.replace('%s', a.dataset.page);
    av.setAttribute('aria-label', x.dataset.avant); ap.setAttribute('aria-label', x.dataset.apres);
    re.textContent = x.dataset.retour;
    av.onclick = () => montre((n + A.length - 1) % A.length);
    ap.onclick = () => montre((n + 1) % A.length);
    re.onclick = ferme;
    x.append(fiche);
    if (scene.getBoundingClientRect().top < 60) scene.scrollIntoView({block: 'start'});
    re.focus({preventScroll: true});
  };
  x.style.setProperty('--r', vue.getAttribute('width') + '/' + vue.getAttribute('height'));
  A.forEach((a, n) => {
    a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); montre(n); };
    for (const t of [a, P[n]]) { t.onmouseenter = () => eclaire(n, true); t.onmouseleave = () => eclaire(n, false); }
    a.onfocus = () => eclaire(n, true); a.onblur = () => eclaire(n, false);
    P[n].onclick = () => montre(n);
  });
  x.addEventListener('keydown', e => { if (e.key === 'Escape') ferme(); });
}

// Interface à parcourir : un écran à la fois, chaque zone s'explique au survol ou au clic
for (const x of $$('.ecrans')) {
  const E = $$('.ecran', x), barre = document.createElement('div');
  barre.className = 'menu-ecrans';
  const B = E.map(e => {
    const b = document.createElement('button');
    b.className = 'bouton';
    b.textContent = $('h3', e).textContent;
    b.onclick = () => montre(e, true);
    barre.append(b);
    return b;
  });
  const montre = (e, note) => {
    E.forEach((o, n) => { o.hidden = o !== e; B[n].setAttribute('aria-pressed', o === e); });
    $('img', e).loading = 'eager';
    if (note) history.replaceState(null, '', '#' + e.id);
  };
  E.forEach(e => {
    const Z = $$('.cadre i', e), L = $$('ol li', e), cadre = $('.cadre', e), dit = document.createElement('div');
    let fixe = -1;
    dit.className = 'dit-zone';
    dit.innerHTML = '<button class="bouton">‹</button><p></p><button class="bouton">›</button>';
    const [av, ap] = $$('button', dit), p = $('p', dit);
    av.setAttribute('aria-label', x.dataset.avant); ap.setAttribute('aria-label', x.dataset.apres);
    const vise = n => {
      Z.forEach((z, i) => z.classList.toggle('vise', i === n));
      L.forEach((l, i) => l.classList.toggle('vise', i === n));
      cadre.classList.toggle('sombre', n >= 0);
      p.innerHTML = n < 0 ? '' : '<em>' + (n + 1) + '</em> ' + L[n].innerHTML;
      if (n < 0) p.textContent = x.dataset.aide;
    };
    const choisis = n => vise(fixe = n);
    av.onclick = () => choisis(fixe < 0 ? Z.length - 1 : (fixe + Z.length - 1) % Z.length);
    ap.onclick = () => choisis((fixe + 1) % Z.length);
    [...Z, ...L].forEach((z, i) => {
      const n = i % Z.length;
      z.onmouseenter = () => vise(n);
      z.onmouseleave = () => vise(fixe);
      z.onclick = ev => { if (z.dataset.vers) montre(E.find(o => o.id === z.dataset.vers), true); else if (!ev.target.closest('a')) choisis(fixe === n && i < Z.length ? -1 : n); };
    });
    $$('.vers', e).forEach(a => a.onclick = ev => { ev.preventDefault(); montre(E.find(o => '#' + o.id === a.getAttribute('href')), true); });
    cadre.after(dit);
    vise(-1);
  });
  x.prepend(barre);
  x.classList.add('vif');
  const suis = () => { const e = E.find(o => '#' + o.id === location.hash); if (e) { montre(e); x.scrollIntoView(); } return e; };
  addEventListener('hashchange', suis);
  if (!suis()) montre(E[0]);
}

// Calculateur de menace : mêmes règles que ThreatCalculator et WavePlanner dans le mod
const c = $('#calcul');
if (c) {
  const r = JSON.parse(c.dataset.r), C = JSON.parse(c.dataset.c), v = k => Math.max(0, +$('#c-' + k).value || 0);
  const calcule = () => {
    const jour = v('jour'), lunesServeur = Math.floor(jour / 7), D = Math.max(1, v('def'));
    const m = Math.min(r.max, (r.base + v('lunes') * r.lune + lunesServeur * r.serveur + jour * r.jour + v('heures') * 3 * r.joueur + v('age') * r.age) * +$('#c-diff').value);
    $('#o-menace').textContent = Math.round(m);
    $('#o-vagues').textContent = Math.max(1, Math.min(r.maxVagues, r.vagues + Math.floor(m / r.parVague)));
    $('#o-mobs').textContent = Math.max(1, Math.min(r.maxMobs, Math.round((r.mobs + m * r.parMenace) * (1 + r.bonus * (D - 1)))));
    $('#o-jauge').style.width = 100 * m / r.max + '%';
    $('#o-liste').textContent = C.filter(x => x[1] <= m).map(x => x[0].toLowerCase()).join(', ');
  };
  c.oninput = calcule;
  calcule();
}
}
