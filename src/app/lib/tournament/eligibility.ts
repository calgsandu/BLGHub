type EligibilityRules = { requireFaceitLinked: boolean; minFaceitLevel: number | null };
type EligiblePlayer = { faceitId: string | null; faceitSkillLevel: number | null };

/** Null = eligibil; altfel motivul (mesaj pentru UI). */
export function checkEligibility(rules: EligibilityRules, player: EligiblePlayer): string | null {
  const needsFaceit = rules.requireFaceitLinked || rules.minFaceitLevel != null;
  if (needsFaceit && !player.faceitId) {
    return "Turneul cere cont FACEIT legat. Leagă-l din Contul meu → Conturi.";
  }
  if (rules.minFaceitLevel != null && (player.faceitSkillLevel ?? 0) < rules.minFaceitLevel) {
    return `Turneul cere nivel FACEIT minim ${rules.minFaceitLevel}.`;
  }
  return null;
}
