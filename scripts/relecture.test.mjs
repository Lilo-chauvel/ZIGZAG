// @vitest-environment node
import { createServer } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";
import { construireRevue, demanderAvis, lireAvis, lireDiff, lireFlux, messageErreur } from "./relecture.mjs";

const DIFF = `diff --git a/src/a.ts b/src/a.ts
--- a/src/a.ts
+++ b/src/a.ts
@@ -10,3 +10,4 @@ fonction
 avant
-retiré
+++ajouté
+encore
 après
diff --git a/vieux.ts b/vieux.ts
--- a/vieux.ts
+++ /dev/null
@@ -1 +0,0 @@
-fini`;

describe("relecture", () => {
  it("numérote les lignes ajoutées", () => {
    const { texte, ajoutees } = lireDiff(DIFF);
    expect([...ajoutees]).toEqual(["src/a.ts:11", "src/a.ts:12"]);
    expect(texte).toContain("12 +encore");
  });

  it("lit un avis avec du code, même précédé de texte", () => {
    const reponse = `Je dois finir par
VERDICT : VALIDE ou A CORRIGER selon le cas.

**VERDICT :** À CORRIGER
**SYNTHÈSE :** Un "souci".

REMARQUE src/a.ts:12
La regex \\d+ et {x} cassent.
Deuxième ligne.

**REMARQUE** \`src/b.ts:3\`
Autre.`;
    expect(lireAvis(reponse)).toEqual({
      valide: false,
      synthese: 'Un "souci".',
      remarques: [
        { fichier: "src/a.ts", ligne: 12, texte: "La regex \\d+ et {x} cassent.\nDeuxième ligne." },
        { fichier: "src/b.ts", ligne: 3, texte: "Autre." },
      ],
    });
  });

  it("lit un avis sans remarque et refuse une réponse sans verdict", () => {
    expect(lireAvis("VERDICT : VALIDÉ\nSYNTHESE : Bien.")).toEqual({ valide: true, synthese: "Bien.", remarques: [] });
    expect(() => lireAvis("Tout est bon.")).toThrow("format");
  });

  it("ne commente que les lignes ajoutées, le reste va dans la synthèse", () => {
    const avis = {
      valide: false,
      synthese: "Un souci.",
      remarques: [
        { fichier: "src/a.ts", ligne: 12, texte: "ici" },
        { fichier: "src/a.ts", ligne: 99, texte: "ailleurs" },
      ],
    };
    const revue = construireRevue(avis, { ...lireDiff(DIFF), modele: "m", sha: "abc", tronque: false });
    expect(revue.comments).toEqual([{ path: "src/a.ts", line: 12, side: "RIGHT", body: "ici" }]);
    expect(revue.body).toContain("À corriger");
    expect(revue.body).toContain("`src/a.ts:99` : ailleurs");
  });

  it("recolle un flux coupé n'importe où, sans le raisonnement", async () => {
    const flux = new TextEncoder().encode(
      'data: {"choices":[{"delta":{"reasoning_content":"hmm"}}]}\n\ndata: {"choices":[{"delta":{"content":"é"}}]}\n\ndata: {"choices":[{"delta":{"content":"té"}}]}\n\ndata: [DONE]\n\n',
    );
    const octets = Array.from(flux, (o) => Uint8Array.of(o));
    expect(await lireFlux(octets)).toBe("été");
  });

  it("explique quoi corriger quand Nvidia refuse", () => {
    expect(messageErreur(401, "m", "")).toContain("NVIDIA_API_KEY");
    expect(messageErreur(404, "m", "")).toContain("RELECTURE_MODELE");
  });
});

describe("essais de la relecture", () => {
  const BON = "VERDICT : VALIDE\nSYNTHESE : Bien.";
  const evenement = (content) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
  const repond = (texte) => (res) => res.end(evenement(texte));
  const muet = () => {};
  const seFige = (res) => res.write(evenement("VERDICT"));
  const refuse = (statut) => (res) => res.writeHead(statut).end("non");
  let serveur;

  /** Faux Nvidia : le n-ième appel reçoit le n-ième comportement, le dernier se répète. */
  async function relire(...comportements) {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const appels = [];
    serveur = createServer(async (req, res) => {
      let corps = "";
      for await (const m of req) corps += m;
      appels.push(JSON.parse(corps).model);
      comportements[Math.min(appels.length, comportements.length) - 1](res);
    });
    await new Promise((pret) => serveur.listen(0, "127.0.0.1", pret));
    const url = `http://127.0.0.1:${serveur.address().port}`;
    const resultat = await demanderAvis("cle", { principal: "gros", secours: "rapide" }, "diff", { url, delai: 300, pause: 1 }).catch((e) => e);
    return { resultat, appels };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    serveur.closeAllConnections();
    serveur.close();
  });

  it("garde le modèle principal quand il répond", async () => {
    const { resultat, appels } = await relire(repond(BON));
    expect(appels).toEqual(["gros"]);
    expect(resultat).toMatchObject({ modele: "gros", avis: { valide: true } });
  });

  it("abandonne après 3 essais sans réponse, avec un message clair", async () => {
    const { resultat, appels } = await relire(muet);
    expect(appels).toEqual(["gros", "rapide", "rapide"]);
    expect(resultat.message).toMatch(/abandonnée après 3 essais.*n'a pas fini de répondre/);
  });

  it("passe au modèle rapide après un silence, même si une réponse se fige ensuite", async () => {
    const { resultat } = await relire(muet, seFige, repond(BON));
    expect(resultat).toMatchObject({ modele: "rapide", avis: { valide: true } });
  });

  it("redemande une réponse hors format, sans dépasser 3 essais", async () => {
    const { resultat, appels } = await relire(refuse(503), repond("Tout est bon."));
    expect(appels).toHaveLength(3);
    expect(resultat.message).toContain("format");
  });

  it("n'insiste pas quand la clé est refusée", async () => {
    const { resultat, appels } = await relire(refuse(401));
    expect(appels).toEqual(["gros"]);
    expect(resultat.message).toContain("NVIDIA_API_KEY");
  });
});
