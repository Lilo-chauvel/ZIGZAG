// Temporaire : relit un cas (dossier courant) et affiche le résultat, sans rien poster.
const { preparer, relire } = await import(`${process.env.GITHUB_WORKSPACE}/scripts/relecture.mjs`);
const [nom, base] = process.argv.slice(2);
const debut = Date.now();
const fini = (r) => console.log("RESULTAT " + JSON.stringify({ nom, secondes: Math.round((Date.now() - debut) / 1000), ...r }));
try {
  const { contenu, ajoutees } = preparer(base, "HEAD");
  const m = process.env.MODELE;
  fini(await relire({ cle: process.env.NVIDIA_API_KEY.trim(), principal: m, secours: m }, contenu, ajoutees));
} catch (e) {
  fini({ erreur: e.message });
}
