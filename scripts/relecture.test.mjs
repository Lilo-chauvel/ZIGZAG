// @vitest-environment node
import { describe, expect, it } from "vitest";
import { construireRevue, lireAvis, lireDiff, lireFlux, messageErreur } from "./relecture.mjs";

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
