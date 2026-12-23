// Temporaire : relit un cas (dossier courant) et affiche le résultat, sans rien poster.
const { preparer, relire } = await import(`${process.env.GITHUB_WORKSPACE}/scripts/relecture.mjs`);
const [nom, base] = process.argv.slice(2);
const minutes = Number(process.env.MINUTES);
const debut = Date.now();
const s = () => Math.round((Date.now() - debut) / 1000);
const fini = (r) => { console.log("RESULTAT " + JSON.stringify({ nom, secondes: s(), ...r })); process.exit(0); };

// Mesure chaque appel : premier morceau reçu, caractères de réflexion et de réponse.
const vraiFetch = globalThis.fetch;
let appel = 0;
globalThis.fetch = async (url, init) => {
  const n = ++appel, t0 = Date.now(), m = { premier: null, reflexion: 0, reponse: 0 };
  const etat = (quoi) => console.log(`MESURE appel ${n} ${quoi} à ${Math.round((Date.now() - t0) / 1000)} s : ${JSON.stringify(m)}`);
  if (process.env.REFLEXION === "non") init = { ...init, body: JSON.stringify({ ...JSON.parse(init.body), chat_template_kwargs: { enable_thinking: false } }) };
  const tic = setInterval(() => etat("en cours"), 60_000);
  init.signal.addEventListener("abort", () => (clearInterval(tic), etat("coupé")));
  const r = await vraiFetch(url, init).catch((e) => { clearInterval(tic); throw e; });
  if (r.status !== 200) return clearInterval(tic), etat(`statut ${r.status}`), r;
  const dec = new TextDecoder();
  let reste = "";
  const corps = r.body.pipeThrough(new TransformStream({
    transform(c, ctl) {
      m.premier ??= Math.round((Date.now() - t0) / 1000);
      const l = (reste + dec.decode(c, { stream: true })).split("\n");
      reste = l.pop();
      for (const x of l) try {
        const d = JSON.parse(x.slice(5)).choices?.[0]?.delta ?? {};
        m.reflexion += (d.reasoning_content ?? d.reasoning ?? "").length;
        m.reponse += (d.content ?? "").length;
      } catch { /* ligne vide ou [DONE] */ }
      ctl.enqueue(c);
    },
    flush() { clearInterval(tic); etat("fini"); },
  }));
  return new Response(corps, { status: 200 });
};
try {
  const { contenu, ajoutees } = preparer(base, "HEAD");
  const m = process.env.MODELE;
  fini({ taille: contenu.length, ...(await relire({ cle: process.env.NVIDIA_API_KEY.trim(), principal: m, secours: m }, contenu, ajoutees, { delai: minutes * 60_000 })) });
} catch (e) {
  fini({ erreur: e.message });
}
