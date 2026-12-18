/* Évaluation TP – appli web hors ligne.
   Toutes les données restent dans le navigateur de l'appareil (localStorage).
   Fichier de rotation importé : format "evaluation-tp" (voir README). */
"use strict";
{
const VERSION = "1.1";
const KEY = "evaluation-tp-etat-v2";
const KEY_V1 = "evaluation-tp-etat-v1";
const NIV = [
  {k:"A",  t:"Absent",             c:"#9e9e9e", f:"#fff",    cpro:"A (gris)"},
  {k:"NE", t:"Non évalué",         c:"#2f9fd8", f:"#fff",    cpro:"NE (bleu)"},
  {k:"R",  t:"Pas de réussite",    c:"#e02020", f:"#fff",    cpro:"Rouge"},
  {k:"O",  t:"Réussite partielle", c:"#f59b00", f:"#1a1a1a", cpro:"Orange"},
  {k:"VC", t:"Réussite avec aide", c:"#9bd25a", f:"#1a1a1a", cpro:"Vert clair"},
  {k:"VF", t:"Réussite totale",    c:"#2e7d32", f:"#fff",    cpro:"Vert foncé"}];
const NIVK = Object.fromEntries(NIV.map(n => [n.k, n]));

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const nowLocal = () => { const d = new Date(); return `${today()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; };

/* ---------- état ---------- */
/* Plusieurs rotations : DB.rots[nom] = état d'une rotation ; S = rotation ouverte. */
function vide() { return {rot:null, groups:[], ev:{}, rem:{}, seance:1, dates:{}, modif:null, export:null}; }
const nomRot = r => r.classe ? `${r.rotation} (${r.classe})` : r.rotation;
let DB = {rots:{}, cur:null};
try {
  const s = localStorage.getItem(KEY);
  if (s) DB = Object.assign({rots:{}, cur:null}, JSON.parse(s));
  else { const o = localStorage.getItem(KEY_V1); if (o) { const v = Object.assign(vide(), JSON.parse(o)); if (v.rot) { DB.rots[nomRot(v.rot)] = v; DB.cur = nomRot(v.rot); } } }
} catch (e) {}
let S = (DB.cur && DB.rots[DB.cur]) || vide();
let V = {view:"seance", grp:null};
function persist() { try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; } catch (e) { flash("Enregistrement impossible sur cet appareil.", true); return false; } }
function save() { if (S.rot) { S.modif = nowLocal(); DB.rots[nomRot(S.rot)] = S; DB.cur = nomRot(S.rot); } persist(); }
function ouvrir(nom) { if (!DB.rots[nom]) return; DB.cur = nom; S = DB.rots[nom]; persist(); }
const nbRots = () => Object.keys(DB.rots).length;
try { navigator.storage?.persist?.(); } catch (e) {}

const nTP = () => S.rot ? S.rot.tps.length : 0;
const tpByNum = n => S.rot.tps.find(t => t.num === n);
const tpAt = (g, s) => g.start ? ((g.start - 1 + s - 1) % nTP()) + 1 : null;
const members = g => [g.e1, g.e2].filter(Boolean);
const ek = (tp, cid, el) => `${tp}|${cid}|${el}`;
const rk = (tp, el) => `${tp}|${el}`;
function filled(tp, el) { const t = tpByNum(tp); return t.criteres.filter(c => S.ev[ek(tp, c.id, el)]).length; }
function seanceOf(el, tp) {
  const g = S.groups.find(g => members(g).includes(el)); if (!g || !g.start) return null;
  for (let s = 1; s <= nTP(); s++) if (tpAt(g, s) === tp) return s;
  return null;
}

/* ---------- rendu ---------- */
function go(view, grp = null) { V.view = view; V.grp = grp; render(); window.scrollTo(0, 0); }
function render() {
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.v === V.view || (V.view === "grille" && b.dataset.v === "seance")));
  if (!S.rot && V.view !== "donnees") return renderAccueil();
  ({seance:renderSeance, grille:renderGrille, rotation:renderRotation, suivi:renderSuivi, donnees:renderDonnees})[V.view]();
}
function head(h) { $("head").innerHTML = h; }
function flash(t, bad) { const m = $("msg"); if (m) { m.textContent = t; m.className = "msg" + (bad ? " warn" : ""); } }

function renderAccueil() {
  head(`<h1>Évaluation TP</h1><p>Aucune rotation chargée</p>`);
  $("main").innerHTML = `<div class="empty card"><p>Pour commencer, importez le fichier de rotation (par exemple « rotation CI5.json ») fourni avec les TP.</p>
    <button class="btn" id="imp">Importer un fichier</button><p class="msg" id="msg"></p></div>`;
  $("imp").onclick = () => $("fichier").click();
}

function renderSeance() {
  const N = nTP(); if (S.seance > N) S.seance = 1;
  head(`<h1>${esc(S.rot.rotation)}</h1><p>Séance ${S.seance} / ${N} · ${esc(S.rot.classe || "")}</p>`);
  const gs = S.groups.map((g, i) => ({g, i})).filter(x => x.g.e1 && x.g.start).sort((a, b) => tpAt(a.g, S.seance) - tpAt(b.g, S.seance));
  let h = nbRots() > 1 ? `<label class="f" for="rotsel">Rotation</label><select id="rotsel">${Object.keys(DB.rots).map(n => `<option ${n === DB.cur ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` : "";
  h += `<div class="chips" id="chips" style="margin-top:10px">` + Array.from({length:N}, (_, i) => `<button data-s="${i+1}" class="${i+1 === S.seance ? "on" : ""}">${i+1}</button>`).join("") + `</div>
    <label class="f" for="date">Date de la séance ${S.seance}</label><input type="date" id="date" value="${esc(S.dates[S.seance] || "")}">`;
  if (!gs.length) h += `<div class="card empty"><p>Aucun binôme défini.</p><button class="btn" id="toRot">Définir les binômes</button></div>`;
  else {
    h += `<h2>Binômes</h2>`;
    for (const {g, i} of gs) {
      const tp = tpAt(g, S.seance), t = tpByNum(tp), m = members(g);
      const tot = t.criteres.length * m.length, f = m.reduce((a, el) => a + filled(tp, el), 0);
      h += `<button class="grp" data-g="${i}"><b>TP${tp} · ${esc(t.titre)}</b><span>${m.map(esc).join(" · ")} — ${f}/${tot}</span><div class="mini"><i style="width:${tot ? 100*f/tot : 0}%"></i></div></button>`;
    }
  }
  $("main").innerHTML = h;
  if ($("rotsel")) $("rotsel").onchange = e => { ouvrir(e.target.value); render(); };
  $("chips").onclick = e => { const b = e.target.closest("button[data-s]"); if (b) { S.seance = +b.dataset.s; save(); render(); } };
  $("date").onchange = e => { S.dates[S.seance] = e.target.value; save(); };
  if ($("toRot")) $("toRot").onclick = () => go("rotation");
  $("main").querySelectorAll(".grp").forEach(b => b.onclick = () => go("grille", +b.dataset.g));
  $("chips").querySelector(".on")?.scrollIntoView({inline:"center", block:"nearest"});
}

function renderGrille() {
  const g = S.groups[V.grp]; if (!g) return go("seance");
  const tp = tpAt(g, S.seance), t = tpByNum(tp), m = members(g);
  const tot = t.criteres.length * m.length, f = m.reduce((a, el) => a + filled(tp, el), 0);
  head(`<button class="back" id="back">← Séance ${S.seance}</button><h1>TP${tp} : ${esc(t.titre)}</h1><p>${m.map(esc).join(" · ")}</p><div class="bar"><i id="bar" style="width:${tot ? 100*f/tot : 0}%"></i></div>`);
  let h = `<div class="leg">${NIV.map(n => `<span><b style="background:${n.c}"></b>${n.k} ${n.t}</span>`).join("")}</div>
    <div class="abs">${m.map((el, i) => `<button class="btn sec" data-abs="${i}">${esc(el)} absent</button>`).join("")}</div>`;
  for (const c of t.criteres) {
    h += `<div class="card crit${c.se ? " se" : ""}"><p>${esc(c.observable)}</p>`;
    m.forEach((el, i) => {
      const cur = S.ev[ek(tp, c.id, el)];
      h += `<div class="row"><span class="who">${esc(el)}</span><div class="lv" role="group" aria-label="${esc(el)}">` +
        NIV.map(n => `<button data-c="${esc(c.id)}" data-e="${i}" data-n="${n.k}" class="${cur === n.k ? "on" : ""}" style="--c:${n.c};--fg:${n.f}" aria-pressed="${cur === n.k}" title="${n.t}">${n.k}</button>`).join("") + `</div></div>`;
    });
    h += `</div>`;
  }
  h += m.map((el, i) => `<label class="f" for="rem${i}">Remarques – ${esc(el)}</label><textarea id="rem${i}">${esc(S.rem[rk(tp, el)] || "")}</textarea>`).join("");
  h += `<p class="note">En italique : savoir-être. Un second appui sur une pastille efface le niveau.</p><p class="msg" id="msg"></p>`;
  $("main").innerHTML = h;
  $("back").onclick = () => go("seance");
  const upd = () => { const f2 = m.reduce((a, el) => a + filled(tp, el), 0); $("bar").style.width = (tot ? 100*f2/tot : 0) + "%"; };
  $("main").querySelectorAll(".lv").forEach(div => div.onclick = e => {
    const b = e.target.closest("button[data-n]"); if (!b) return;
    const k = ek(tp, b.dataset.c, m[+b.dataset.e]);
    if (S.ev[k] === b.dataset.n) delete S.ev[k]; else S.ev[k] = b.dataset.n;
    div.querySelectorAll("button").forEach(x => { const on = S.ev[k] === x.dataset.n; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
    save(); upd();
  });
  m.forEach((el, i) => $("rem" + i).oninput = e => { const k = rk(tp, el); if (e.target.value) S.rem[k] = e.target.value; else delete S.rem[k]; save(); });
  $("main").querySelectorAll("[data-abs]").forEach(b => {
    let armed = false;
    b.onclick = () => {
      const el = m[+b.dataset.abs];
      const keys = t.criteres.map(c => ek(tp, c.id, el));
      const allA = keys.every(k => S.ev[k] === "A");
      const other = keys.some(k => S.ev[k] && S.ev[k] !== "A");
      if (other && !armed) { armed = true; b.textContent = "Remplacer ses niveaux par A ?"; setTimeout(() => { armed = false; b.textContent = `${el} absent`; }, 4000); return; }
      keys.forEach(k => { if (allA) delete S.ev[k]; else S.ev[k] = "A"; });
      save(); renderGrille();
      flash(allA ? `Absence de ${el} annulée.` : `${el} noté absent sur tout le TP.`);
    };
  });
}

function renderRotation() {
  const N = nTP(), E = S.rot.eleves;
  while (S.groups.length < N) S.groups.push({e1:"", e2:"", start:null});
  head(`<h1>Rotation</h1><p>Binômes et TP de départ à la séance 1</p>`);
  const used = {}; S.groups.forEach((g, i) => members(g).forEach(el => (used[el] = used[el] || []).push(i)));
  const starts = {}; S.groups.forEach(g => { if (g.start) starts[g.start] = (starts[g.start] || 0) + 1; });
  const opt = (sel, i) => `<option value="">—</option>` + E.map(el => `<option value="${esc(el)}" ${el === sel ? "selected" : ""}>${esc(el)}${used[el] && !used[el].includes(i) ? " (déjà placé)" : ""}</option>`).join("");
  let h = `<p class="note">Chaque binôme passe au TP suivant à chaque séance et revient au TP1 après le TP${N}. Laissez « Élève 2 » vide pour un élève seul.</p>`;
  S.groups.forEach((g, i) => {
    const pb = [];
    if (g.start && starts[g.start] > 1) pb.push("TP de départ déjà choisi par un autre groupe");
    members(g).forEach(el => { if (used[el].length > 1) pb.push(`${el} est dans deux groupes`); });
    if (g.e2 && g.e2 === g.e1) pb.push("même élève deux fois");
    h += `<div class="card"><b>Groupe ${i+1}</b><div class="g3">
      <div><label class="f" for="e1-${i}">Élève 1</label><select id="e1-${i}" data-i="${i}" data-f="e1">${opt(g.e1, i)}</select></div>
      <div><label class="f" for="e2-${i}">Élève 2</label><select id="e2-${i}" data-i="${i}" data-f="e2">${opt(g.e2, i)}</select></div>
      <div class="tpd"><label class="f" for="st-${i}">TP de départ</label><select id="st-${i}" data-i="${i}" data-f="start"><option value="">—</option>${S.rot.tps.map(t => `<option value="${t.num}" ${t.num === g.start ? "selected" : ""}>TP${t.num}</option>`).join("")}</select></div></div>
      ${g.start ? `<div class="plan">${Array.from({length:N}, (_, s) => `S${s+1} : TP${tpAt(g, s+1)}`).join(" · ")}</div>` : ""}
      ${pb.map(p => `<p class="warn">${esc(p)}</p>`).join("")}</div>`;
  });
  const libres = E.filter(el => !used[el]);
  h += `<p class="note">${libres.length ? `Élèves non placés : ${libres.map(esc).join(", ")}` : "Tous les élèves sont placés."}</p>`;
  $("main").innerHTML = h;
  $("main").querySelectorAll("select").forEach(s => s.onchange = () => {
    const g = S.groups[+s.dataset.i];
    g[s.dataset.f] = s.dataset.f === "start" ? (s.value ? +s.value : null) : s.value;
    save(); renderRotation();
  });
}

function renderSuivi() {
  head(`<h1>Suivi</h1><p>Niveaux renseignés par élève et par TP</p>`);
  let h = `<p class="note">« à venir » : l'élève n'a pas encore fait ce TP (d'après la rotation et la séance en cours).</p>`;
  let reste = 0;
  for (const t of S.rot.tps) {
    const n = t.criteres.length;
    h += `<h2>TP${t.num} · ${esc(t.titre)}</h2><div class="card"><table class="suivi"><tbody>`;
    for (const el of S.rot.eleves) {
      const f = filled(t.num, el), s = seanceOf(el, t.num);
      let cls, txt;
      if (f === n) { cls = "st-ok"; txt = `${f}/${n}`; }
      else if (s && s <= S.seance) { cls = "st-part"; txt = `${f}/${n}`; reste += n - f; }
      else if (f) { cls = "st-part"; txt = `${f}/${n}`; }
      else { cls = "st-wait"; txt = s ? `à venir (S${s})` : "non placé"; }
      h += `<tr><td>${esc(el)}${s ? ` <span class="st-wait">· S${s}</span>` : ""}</td><td class="${cls}">${txt}</td></tr>`;
    }
    h += `</tbody></table></div>`;
  }
  $("main").innerHTML = `<div class="card"><b>${reste ? `${reste} niveau(x) manquant(s)` : "Rien en retard"}</b><p class="note" style="margin:4px 0 0">jusqu'à la séance ${S.seance} incluse</p></div>` + h;
}

function renderDonnees() {
  head(`<h1>Données</h1><p>Rotations, import et export · v${VERSION}</p>`);
  const n = Object.keys(S.ev).length;
  const retard = S.rot && S.modif && (!S.export || S.export < S.modif);
  const liste = Object.entries(DB.rots).map(([nom, r]) => `<div class="card"><b>${esc(nom)}</b>${nom === DB.cur ? ` <span class="st-ok">· ouverte</span>` : ""}
      <p class="note" style="margin:4px 0 0">${r.rot.tps.length} TP · ${r.rot.eleves.length} élèves · ${Object.keys(r.ev).length} niveau(x) saisi(s) · modifiée : ${esc(r.modif || "—")}</p>
      ${nom === DB.cur ? "" : `<div class="acts"><button class="btn sec" data-ouv="${esc(nom)}">Ouvrir</button></div>`}</div>`).join("");
  $("main").innerHTML = `
    <h2>Rotations sur cet appareil</h2>${liste || `<p class="note">Aucune rotation : importez un fichier de rotation.</p>`}
    <h2>Exporter la rotation ouverte</h2>
    <div class="card"><p class="note" style="margin-top:0">${S.rot ? esc(nomRot(S.rot)) + " · " + n + " niveau(x) saisi(s)" : "Aucune rotation ouverte."} Le fichier exporté sert de sauvegarde et de base pour remplir les grilles CPRO en fin de rotation.</p>
      ${retard ? `<p class="warn">Des saisies ne sont pas encore exportées (dernier export : ${esc(S.export || "jamais")}).</p>` : S.rot ? `<p class="note">Dernier export : ${esc(S.export || "jamais")}</p>` : ""}
      <div class="acts"><button class="btn" id="exp" ${S.rot ? "" : "disabled"}>Télécharger l'export</button>
      ${navigator.canShare ? `<button class="btn sec" id="par" ${S.rot ? "" : "disabled"}>Partager…</button>` : ""}</div></div>
    <h2>Importer</h2>
    <div class="card"><p class="note" style="margin-top:0">Un fichier de rotation (nouvelle rotation, ou version corrigée d'une rotation déjà présente : les saisies sont gardées) ou un export pour restaurer une sauvegarde.</p>
      <div class="acts"><button class="btn sec" id="imp">Importer un fichier</button></div></div>
    <h2>Supprimer</h2>
    <div class="card"><div class="acts"><button class="btn dang" id="sup" ${S.rot ? "" : "disabled"}>Supprimer la rotation ouverte</button><button class="btn dang" id="raz">Tout effacer</button></div></div>
    <p class="msg" id="msg"></p>`;
  $("imp").onclick = () => $("fichier").click();
  $("main").querySelectorAll("[data-ouv]").forEach(b => b.onclick = () => { ouvrir(b.dataset.ouv); go("seance"); });
  if ($("exp")) $("exp").onclick = telecharger;
  if ($("par")) $("par").onclick = partager;
  const confirmer = (btn, txt, msg, action) => { let armed = false; const lib = btn.textContent; btn.onclick = () => {
    if (!armed) { armed = true; btn.textContent = txt; flash(msg, true); setTimeout(() => { armed = false; if (btn.isConnected) btn.textContent = lib; }, 5000); return; }
    action(); }; };
  confirmer($("sup"), "Confirmer la suppression", "Appuyez une seconde fois pour supprimer cette rotation et ses saisies de l'appareil (pensez à exporter avant).", () => {
    delete DB.rots[DB.cur]; DB.cur = Object.keys(DB.rots)[0] || null; S = (DB.cur && DB.rots[DB.cur]) || vide(); persist(); go("donnees"); flash("Rotation supprimée.");
  });
  confirmer($("raz"), "Confirmer : tout effacer", "Appuyez une seconde fois pour effacer toutes les rotations et toutes les saisies.", () => {
    DB = {rots:{}, cur:null}; S = vide(); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY_V1); } catch (er) {} go("donnees"); flash("Données effacées.");
  });
}

/* ---------- export / import ---------- */
function exporter() {
  const res = [];
  for (const t of S.rot.tps) for (const el of S.rot.eleves) {
    const crit = t.criteres.map(c => { const k = S.ev[ek(t.num, c.id, el)]; return {competence:c.competence, critere:c.critere, observable:c.observable, code:k || "", niveau:k ? NIVK[k].t : "", case_cpro:k ? NIVK[k].cpro : ""}; });
    const rem = S.rem[rk(t.num, el)] || "";
    if (crit.some(c => c.code) || rem) res.push({tp:t.num, titre:t.titre, grille:t.grille, eleve:el, seance:seanceOf(el, t.num), criteres:crit, remarque:rem});
  }
  return {format:"evaluation-tp-export", version:1, exporte_le:nowLocal(), rotation:S.rot.rotation, classe:S.rot.classe,
    groupes:S.groups.filter(g => g.e1).map((g, i) => ({groupe:i+1, eleve1:g.e1, eleve2:g.e2 || "", tp_depart:g.start})),
    dates_seances:S.dates, resultats:res, etat:S};
}
function nomFichier() { return `evaluation ${nomRot(S.rot).replace(/[^\p{L}\p{N} _-]/gu, "")} ${today()}.json`; }
function marquerExport() { S.export = nowLocal(); persist(); }
function telecharger() {
  const blob = new Blob([JSON.stringify(exporter(), null, 1)], {type:"application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nomFichier();
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  marquerExport(); renderDonnees(); flash("Export téléchargé (dossier Téléchargements).");
}
async function partager() {
  const file = new File([JSON.stringify(exporter(), null, 1)], nomFichier(), {type:"application/json"});
  if (!navigator.canShare({files:[file]})) return flash("Le partage de fichier n'est pas possible ici : utilisez « Télécharger ».", true);
  try { await navigator.share({files:[file], title:nomFichier()}); marquerExport(); renderDonnees(); flash("Export partagé."); }
  catch (e) { if (e.name !== "AbortError") flash("Partage impossible : " + e.message, true); }
}
function valideRotation(r) {
  if (!r || r.format !== "evaluation-tp" || !Array.isArray(r.tps) || !Array.isArray(r.eleves)) return "ce n'est pas un fichier de rotation";
  for (const t of r.tps) if (!Number.isInteger(t.num) || !Array.isArray(t.criteres) || !t.criteres.every(c => c.id && c.observable)) return `TP mal formé (${t.num})`;
  return null;
}
let enAttente = null;
$("fichier").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch (er) { return flash("Fichier illisible : ce n'est pas un JSON valide.", true); }
  if (d.format === "evaluation-tp-export" && d.etat) {
    const err = valideRotation(d.etat.rot); if (err) return flash("Export invalide : " + err, true);
    const nom = nomRot(d.etat.rot), ex = DB.rots[nom];
    if (ex && Object.keys(ex.ev).length && enAttente !== f.name) { enAttente = f.name; return flash(`Restaurer « ${f.name} » remplacera les saisies actuelles de « ${nom} ». Réimportez le même fichier pour confirmer.`, true); }
    enAttente = null; S = Object.assign(vide(), d.etat); save(); go("seance"); return;
  }
  const err = valideRotation(d); if (err) return flash("Import refusé : " + err + ".", true);
  const nom = nomRot(d);
  if (DB.rots[nom]) { S = DB.rots[nom]; S.rot = d; }
  else { S = vide(); S.rot = d; }
  save(); go(S.groups.some(g => g.e1) ? "seance" : "rotation");
};

$("tabs").onclick = e => { const b = e.target.closest("button[data-v]"); if (b) go(b.dataset.v); };
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
render();
}
