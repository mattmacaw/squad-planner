/**
 * Scoring weights for soft preferences. Fixed defaults (no in-app editor, by
 * user decision); tweak here and redeploy. The resulting score is normalised
 * to 0–100 and is NOT a win probability.
 *
 * Each value is the penalty applied when that preference goes unfulfilled.
 */
export const WEIGHTS = {
  /** Player is in a mode they don't (strongly) prefer while one exists. */
  modeStronglyPreferredMissed: 30,
  modePreferredMissed: 15,

  /** Player assigned a role they're reluctant to play. */
  roleReluctant: 25,
  /**
   * Player placed in a role they must never be auto-assigned (Luvios/tank).
   * Large, so any alternative — including leaving the slot open — wins.
   */
  roleNoAutoAssign: 40,
  /** Player assigned a role whose willingness is unknown (unconfirmed). */
  roleUnknown: 10,
  /** Player not assigned their (strongly) preferred role. */
  roleStronglyPreferredMissed: 20,
  rolePreferredMissed: 8,

  /** Mystery Heroes is ranked below the other modes. */
  mysteryHeroesPenalty: 20,
  /** Sairussy-style last-resort participation. */
  lastResort: 30,
} as const;

export type Weights = typeof WEIGHTS;
