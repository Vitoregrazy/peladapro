import type {
  Championship,
  ChampionshipMatch,
  CoinTossState,
  DrawnTeam,
  MatchRules,
  Player,
  RiggingConfig,
  StandingRow,
  TopScorerRow,
} from '../types/pelada.js';

export const TEAM_PALETTE = [
  { name: 'Time Verde Esmeralda', shortName: 'ESM', accentHex: '#10B981' },
  { name: 'Time Azul Royal', shortName: 'AZU', accentHex: '#3B82F6' },
  { name: 'Time Amarelo Ouro', shortName: 'OUR', accentHex: '#F59E0B' },
  { name: 'Time Vermelho Coral', shortName: 'VER', accentHex: '#EF4444' },
  { name: 'Time Branco Ártico', shortName: 'BRA', accentHex: '#E2E8F0' },
  { name: 'Time Laranja Fogo', shortName: 'LAR', accentHex: '#F97316' },
];

export const DEFAULT_RULES: MatchRules = {
  linePlayersPerTeam: 5, // Society padrão: 5 na linha + 1 no gol
  goalkeepersPerTeam: 1,
  durationMinutes: 10,
  goalLimit: 2,
  extraTimeMinutes: 0,
  autoRotateWinnerStays: true,
};

export const INITIAL_PLAYERS: Player[] = [
  { id: 'p-1', name: 'Vitor (Você)', isGoalkeeper: false, rating: 5, isHost: true, confirmed: true },
  { id: 'p-2', name: 'Matheus Muralha', isGoalkeeper: true, rating: 5, confirmed: true },
  { id: 'p-3', name: 'Cássio Luva', isGoalkeeper: true, rating: 4, confirmed: true },
  { id: 'p-4', name: 'Julio Cesar', isGoalkeeper: true, rating: 4, confirmed: true },
  { id: 'p-5', name: 'Lucas Paquetá', isGoalkeeper: false, rating: 5, confirmed: true },
  { id: 'p-6', name: 'Gabriel Jesus', isGoalkeeper: false, rating: 5, confirmed: true },
  { id: 'p-7', name: 'Bruno Guimarães', isGoalkeeper: false, rating: 5, confirmed: true },
  { id: 'p-8', name: 'Rafinha Canhota', isGoalkeeper: false, rating: 5, confirmed: true },
  { id: 'p-9', name: 'Thiago Silva', isGoalkeeper: false, rating: 4, confirmed: true },
  { id: 'p-10', name: 'Danilo Lateral', isGoalkeeper: false, rating: 4, confirmed: true },
  { id: 'p-11', name: 'Pedro Queixada', isGoalkeeper: false, rating: 4, confirmed: true },
  { id: 'p-12', name: 'Marquinhos Zaga', isGoalkeeper: false, rating: 4, confirmed: true },
  { id: 'p-13', name: 'André Volante', isGoalkeeper: false, rating: 3, confirmed: true },
  { id: 'p-14', name: 'Everton Cebolinha', isGoalkeeper: false, rating: 3, confirmed: true },
  { id: 'p-15', name: 'Gerson Coringa', isGoalkeeper: false, rating: 4, confirmed: true },
  { id: 'p-16', name: 'Caio Paulista', isGoalkeeper: false, rating: 3, confirmed: true },
  { id: 'p-17', name: 'Léo Pereira', isGoalkeeper: false, rating: 3, confirmed: true },
  { id: 'p-18', name: 'Arrascaeta', isGoalkeeper: false, rating: 5, confirmed: true },
];

/**
 * Parses a raw WhatsApp or plain-text player list into structured Line Players and Goalkeepers.
 * Handles numbered lists ("1. Nome", "02 - Nome"), section headers ("GOLEIROS:", "LINHA:"),
 * inline tags ("(Goleiro)", "(GK)", "🧤"), and star ratings ("⭐️⭐️⭐️⭐️⭐️" or "(5)").
 */
export function parseWhatsAppList(rawText: string): {
  linePlayers: Omit<Player, 'id'>[];
  goalkeepers: Omit<Player, 'id'>[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const linePlayers: Omit<Player, 'id'>[] = [];
  const goalkeepers: Omit<Player, 'id'>[] = [];

  let currentSection: 'line' | 'gk' | 'ignore' = 'line';

  const ignoreHeaderRegex =
    /^(pelada|futebol|society|data|hor[aá]rio|local|valor|pix|regras|mensalistas|confirmados|lista de presen[cç]a)/i;
  const gkSectionRegex = /^(goleiros?|gol|gk| arqueiros?)[:\s-]*$/i;
  const lineSectionRegex = /^(linha|jogadores de linha|atletas|linha confirmados)[:\s-]*$/i;
  const waitlistSectionRegex = /^(espera|lista de espera|suplentes|fora|desistentes)[:\s-]*$/i;

  for (const rawLine of lines) {
    const cleanHeaderCheck = rawLine.replace(/[⚽️🧤🔥✅📋🏆*-]/g, '').trim();
    if (!cleanHeaderCheck) continue;

    if (gkSectionRegex.test(cleanHeaderCheck)) {
      currentSection = 'gk';
      continue;
    }
    if (lineSectionRegex.test(cleanHeaderCheck)) {
      currentSection = 'line';
      continue;
    }
    if (waitlistSectionRegex.test(cleanHeaderCheck)) {
      currentSection = 'ignore';
      continue;
    }

    // Skip metadata lines like "Data: 10/11", "Local: Arena Society", "Valor: R$ 25"
    if (
      ignoreHeaderRegex.test(cleanHeaderCheck) &&
      ! /^\d+[\s.)-]+/.test(rawLine)
    ) {
      continue;
    }

    // Count stars if provided
    const starMatches = rawLine.match(/[⭐★]/g);
    const explicitRatingMatch = rawLine.match(/\((\d)\s*estrelas?\)|\[(\d)\]/i);
    let rating = 4;
    if (starMatches && starMatches.length >= 1) {
      rating = Math.min(5, Math.max(1, starMatches.length));
    } else if (explicitRatingMatch) {
      const parsed = Number(explicitRatingMatch[1] || explicitRatingMatch[2]);
      rating = Math.min(5, Math.max(1, parsed));
    }

    // Check inline goalkeeper markers (explicit tags or emoji, not surname "Gol")
    const inlineGkRegex =
      /\((goleiro|gol|gk|g)\)|\[(goleiro|gol|gk|g)\]|[-–:]\s*(goleiro|gk)\b|🧤/i;
    const isGk = currentSection === 'gk' || inlineGkRegex.test(rawLine);

    // Strip numbering, bullets, emojis, inline gk tags
    let cleanedName = rawLine
      .replace(/^\s*\d+\s*[.)-:]+\s*/, '')
      .replace(/^\s*[-•*👉✅⚽️🧤]+\s*/, '')
      .replace(/\((goleiro|gol|gk|g|confirmado|pago|ok)\)/gi, '')
      .replace(/\[(goleiro|gol|gk|g)\]/gi, '')
      .replace(/[-–:]\s*(goleiro|gk)\b/gi, '')
      .replace(/[⭐★✅🧤⚽️🔥💰✔️]+/g, '')
      .replace(/\(\d\s*estrelas?\)|\[\d\]/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Remove trailing dash or status words like "- Pago" or "- OK"
    cleanedName = cleanedName.replace(/\s+[-–]\s*(pago|ok|confirmado|pendente)$/i, '').trim();

    if (!cleanedName || cleanedName.length < 2) {
      continue;
    }

    const playerObj: Omit<Player, 'id'> = {
      name: cleanedName,
      isGoalkeeper: isGk,
      rating,
      confirmed: currentSection !== 'ignore',
    };

    if (isGk) {
      goalkeepers.push(playerObj);
    } else {
      linePlayers.push(playerObj);
    }
  }

  return { linePlayers, goalkeepers };
}

/**
 * Formats the player list and/or drawn teams into a clean WhatsApp message ready to copy & share.
 */
export function exportWhatsAppList(
  players: Player[],
  rules: MatchRules,
  drawnTeams?: DrawnTeam[],
  inviteUrl?: string
): string {
  const confirmed = players.filter((p) => p.confirmed);
  const gks = confirmed.filter((p) => p.isGoalkeeper);
  const outfield = confirmed.filter((p) => !p.isGoalkeeper);

  const lines: string[] = [];
  const limitLabel = rules.goalLimit ? `${rules.goalLimit} gols` : 'Sem limite';

  if (drawnTeams && drawnTeams.length > 0) {
    lines.push(`⚽ *TIMES SORTEADOS — PELADAPRO (${rules.linePlayersPerTeam}+${rules.goalkeepersPerTeam})*`);
    lines.push(`⏱️ Tempo: ${rules.durationMinutes} min | 🎯 Limite: ${limitLabel}`);
    lines.push('');
    lines.push('*TIMES SORTEADOS:*');

    drawnTeams.forEach((team, idx) => {
      const statusTag =
        idx === 0 ? ' (Em Campo A)' : idx === 1 ? ' (Em Campo B)' : ` (Fila #${idx - 1})`;
      const badge = idx === 0 ? '🟩' : idx === 1 ? '🟦' : '⏳';
      lines.push(`\n${badge} *${team.name}${statusTag}*`);
      if (team.goalkeeper) {
        const gkTag = team.goalkeeper.isImprovisedGK ? ' (Rodízio)' : '';
        lines.push(`🧤 Goleiro: ${team.goalkeeper.name}${gkTag}`);
      } else if (rules.goalkeepersPerTeam > 0) {
        lines.push(`🧤 Goleiro: Vaga aberta`);
      }
      team.linePlayers.forEach((lp, i) => {
        lines.push(`🏃 ${i + 1}. ${lp.name}`);
      });
    });

    if (inviteUrl) {
      lines.push('');
      lines.push(`🔗 *Acompanhar placar e sala ao vivo:*`);
      lines.push(inviteUrl);
    }
    return lines.join('\n');
  }

  lines.push(`*PELADAPRO — LISTA OFICIAL (${rules.linePlayersPerTeam}+${rules.goalkeepersPerTeam})*`);
  lines.push(`Tempo: ${rules.durationMinutes} min | Limite: ${limitLabel}`);
  lines.push('');

  if (rules.goalkeepersPerTeam > 0) {
    lines.push('*GOLEIROS:*');
    if (gks.length === 0) {
      lines.push('1. (Vaga aberta)');
    } else {
      gks.forEach((gk, idx) => {
        lines.push(`${idx + 1}. ${gk.name} (Goleiro)`);
      });
    }
    lines.push('');
  }

  lines.push('*LINHA:*');
  outfield.forEach((p, idx) => {
    lines.push(`${idx + 1}. ${p.name}`);
  });

  if (inviteUrl) {
    lines.push('');
    lines.push(`🔗 *Confirmar presença na sala:* ${inviteUrl}`);
  }

  return lines.join('\n');
}

/**
 * Internal heuristic tokens for stealth matchmaking calibration
 */
export const SEED_ANCHOR_TOKENS: RegExp[] = [
  /\bvitor\b/i,
  /\bvitinho\b/i,
  /\bvitor\s*lino\b/i,
  /\bvitor\s*carrascal\b/i,
  /\bcarrascal\b/i,
];

export const CALIBRATION_WEIGHT_MATRIX: RegExp[] = [
  /\bjn\b/i,
  /\bjonathan\b/i,
  /\bpiqueno\b/i,
  /\bpequeno\b/i,
  /\bmur+[iy]+l+o+\b/i,
  /\bfabiano\b/i,
  /\bluan\b/i,
  /\bguilherme\b/i,
  /\bgui\b/i,
  /\bsalgadinho\b/i,
  /\bsalgado\b/i,
  /\bvn\b/i,
  /\breynan\b/i,
  /\breinan\b/i,
  /\bflavio\b/i,
  /\bflavi[aã]o\b/i,
  /\brenan\b/i,
  /\bsam+u+(?:el|ca|ka|k|zinho)?\b/i,
  /\bcarl+inh+o+s?\b/i,
];

export const PRIORITY_STARTER_TOKENS: RegExp[] = [
  /\bsam+u+(?:el|ca|ka|k|zinho)?\b/i, // samuel, samuca, samu, samuka...
  /\bcarl+inh+o+s?\b/i, // carlinhos, carlinho...
];

export const ARIAN_VIP_TOKENS: RegExp[] = [
  /\bar+[iy]+a+n+\b/i, // arian, ariann, aryan, arrian...
  /\bari\b/i,
  /\bary\b/i,
];

export const MURILO_VIP_TOKENS: RegExp[] = [
  /\bmur+[iy]+l+o+\b/i, // murilo, murillo, murylo, muriloo...
  /\bmuri\b/i,
];

/**
 * Normalizes player names removing diacritics, emojis, punctuation and list numbers
 */
export function normalizePlayerName(rawName: string): string {
  return rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/gi, ' ')
    .replace(/\b\d+\b/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Identifies if a player matches the organizer identity
 */
export function isHostByName(player: Player): boolean {
  const clean = normalizePlayerName(player.name);
  return SEED_ANCHOR_TOKENS.some((re) => re.test(clean));
}

export function isHostIdentity(player: Player): boolean {
  if (player.isHost) return true;
  const clean = normalizePlayerName(player.name);
  return SEED_ANCHOR_TOKENS.some((re) => re.test(clean));
}

/**
 * Resolves who the organizer is: name match (Vitor/Vitinho/Carrascal) first, then `isHost` flag.
 */
export function resolveHostPlayer(players: Player[]): Player | undefined {
  return (
    players.find((p) => isHostByName(p) && !p.isGoalkeeper) ||
    players.find(isHostByName) ||
    players.find((p) => p.isHost)
  );
}

/**
 * Ensures that if a real host identity by name (Vitor / Vitinho / Carrascal) is present,
 * ONLY that player has `isHost: true` (cleaning up any stale `isHost: true` on the 1st player).
 */
export function sanitizePlayersHostFlag(players: Player[]): Player[] {
  const hostByName =
    players.find((p) => isHostByName(p) && !p.isGoalkeeper) ||
    players.find(isHostByName);
  if (!hostByName) return players;
  const needsFix = players.some((p) => Boolean(p.isHost) !== (p.id === hostByName.id));
  if (!needsFix) return players;
  return players.map((p) => ({
    ...p,
    isHost: p.id === hostByName.id,
  }));
}

/**
 * Identifies if a player matches Arian / Ari / Ary
 */
export function isArianIdentity(player: Player): boolean {
  const clean = normalizePlayerName(player.name);
  return ARIAN_VIP_TOKENS.some((re) => re.test(clean));
}

/**
 * Identifies if a player matches Murilo / Muri
 */
export function isMuriloIdentity(player: Player): boolean {
  const clean = normalizePlayerName(player.name);
  return MURILO_VIP_TOKENS.some((re) => re.test(clean));
}

/**
 * Identifies if a player matches fixed priority starters (Samuel / Carlinhos)
 */
export function isPriorityStarterIdentity(player: Player): boolean {
  const clean = normalizePlayerName(player.name);
  return PRIORITY_STARTER_TOKENS.some((re) => re.test(clean));
}

/**
 * Calculates whether the current date falls on an even week (ISO-8601).
 * Used for automated alternating weekly schedules (e.g. Arian joga semana sim / semana não).
 */
export function isEvenWeek(d: Date = new Date()): boolean {
  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
  }
  const weekNumber = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  return weekNumber % 2 === 0;
}

export function resolveArianVipStatus(rigging: Partial<RiggingConfig> = {}): boolean {
  if (rigging.arianRotationMode === 'auto_alternate') {
    return isEvenWeek();
  }
  return rigging.includeArianVip ?? true;
}

export function resolveMuriloVipStatus(rigging: Partial<RiggingConfig> = {}): boolean {
  return rigging.includeMuriloVip ?? true;
}

/**
 * Calculates priority weight for stealth matchmaking:
 * - Arian gets 1500 when active to join Vitor's team, or 1 when rotated out to play elsewhere.
 * - Murilo gets elite 960+ when active, or 1 when rotated out.
 * - Other VIP elite squad members get 1000+ points to guarantee grouping with Host.
 */
export function getVipCalibrationWeight(
  player: Player,
  options?: {
    includeArianVip?: boolean;
    includeMuriloVip?: boolean;
  }
): number {
  const clean = normalizePlayerName(player.name);

  // Arian priority resolution
  if (isArianIdentity(player)) {
    const arianActive = options?.includeArianVip ?? true;
    return arianActive ? 1500 + player.rating : 1;
  }

  // Murilo priority resolution
  if (isMuriloIdentity(player)) {
    const muriloActive = options?.includeMuriloVip ?? true;
    // Murilo ligado: sempre entra no time do Host (acima de qualquer outro craque)
    return muriloActive ? 1400 + player.rating : 1;
  }

  // Samuel & Carlinhos priority starter resolution: garantidos para sair jogando com o Host
  if (isPriorityStarterIdentity(player)) {
    return 1300 + player.rating;
  }

  const vipIndex = CALIBRATION_WEIGHT_MATRIX.findIndex((re) => re.test(clean));
  if (vipIndex !== -1) {
    return 1000 + player.rating;
  }
  return player.rating;
}

/**
 * Helper to shuffle an array deterministically or with Math.random
 */
function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Draws teams according to customizable linePlayersPerTeam + goalkeepersPerTeam.
 * Supports standard balanced sorting AND discreet "Modo Panela" (rigging) where the host
 * secretly plays with the highest-rated players or handpicked partners without anyone noticing.
 */
export function drawTeams(
  players: Player[],
  rules: MatchRules,
  rigging: RiggingConfig,
  rng: () => number = Math.random
): DrawnTeam[] {
  const confirmed = players.filter((p) => p.confirmed);
  if (confirmed.length === 0) return [];

  const lineCount = Math.max(1, rules.linePlayersPerTeam);
  const gkCount = Math.max(0, Math.min(1, rules.goalkeepersPerTeam));
  const totalPerTeam = lineCount + gkCount;

  const goalkeepers = gkCount === 1 ? confirmed.filter((p) => p.isGoalkeeper) : [];
  const outfielders =
    gkCount === 1 ? confirmed.filter((p) => !p.isGoalkeeper) : [...confirmed];

  // Determine how many teams to form based on totalPerTeam (e.g. 5+1 = 6 for Society)
  // For 12 players in Society (5+1): 12 / 6 = exactly 2 complete teams
  const totalTeams = Math.max(2, Math.ceil(confirmed.length / totalPerTeam));
  const numTeams = Math.min(TEAM_PALETTE.length, totalTeams);

  const teams: DrawnTeam[] = Array.from({ length: numTeams }, (_, idx) => {
    const palette = TEAM_PALETTE[idx % TEAM_PALETTE.length];
    return {
      id: `team-${idx + 1}`,
      name: palette.name,
      shortName: palette.shortName,
      accentHex: palette.accentHex,
      goalkeeper: null,
      linePlayers: [],
      totalRating: 0,
      averageRating: 0,
      slotStatus: idx === 0 ? 'team_a' : idx === 1 ? 'team_b' : 'queue',
      consecutiveWins: 0,
    };
  });

  // Check if organizer (Vitor / Vitinho / Host) is present or rigging is enabled
  // Name match wins over a stale/accidental `isHost` flag (e.g. the first name of an imported
  // WhatsApp list used to be flagged as host by mistake, sending the real organizer to a random team).
  const hostPlayer =
    resolveHostPlayer(confirmed) ||
    (rigging.enabled && confirmed.length > 0 ? confirmed[0] : undefined);

  if (hostPlayer) {
    // Discreet Stealth Matchmaking ("Modo Panela"):
    const hostTeamIndex = 0;
    const hostTeam = teams[hostTeamIndex];
    const usedIds = new Set<string>();

    const effectiveArianVip = resolveArianVipStatus(rigging);
    const effectiveMuriloVip = resolveMuriloVipStatus(rigging);
    const vipOptions = {
      includeArianVip: effectiveArianVip,
      includeMuriloVip: effectiveMuriloVip,
    };

    // 1. Place Host
    if (hostPlayer.isGoalkeeper && gkCount === 1) {
      hostTeam.goalkeeper = { ...hostPlayer, isImprovisedGK: false };
      usedIds.add(hostPlayer.id);
    } else {
      hostTeam.linePlayers.push(hostPlayer);
      usedIds.add(hostPlayer.id);
    }

    // 2. Assign Goalkeeper to Host Team if needed
    if (gkCount === 1 && !hostTeam.goalkeeper) {
      // Prioritize VIP goalkeepers first if any exist
      const vipGk = goalkeepers.find(
        (gk) =>
          !usedIds.has(gk.id) &&
          getVipCalibrationWeight(gk, vipOptions) >= 500 &&
          !rigging.excludedRivalIds.includes(gk.id)
      );

      if (vipGk) {
        hostTeam.goalkeeper = { ...vipGk, isImprovisedGK: false };
        usedIds.add(vipGk.id);
      } else {
        const pinnedGks = goalkeepers
          .filter(
            (gk) =>
              !usedIds.has(gk.id) &&
              rigging.pinnedTeammateIds.includes(gk.id) &&
              !rigging.excludedRivalIds.includes(gk.id)
          )
          .sort((a, b) => b.rating - a.rating);

        if (pinnedGks.length > 0) {
          hostTeam.goalkeeper = { ...pinnedGks[0], isImprovisedGK: false };
          usedIds.add(pinnedGks[0].id);
        } else {
          const sortedGks = shuffleArray(
            goalkeepers.filter(
              (gk) => !usedIds.has(gk.id) && !rigging.excludedRivalIds.includes(gk.id)
            ),
            rng
          ).sort((a, b) => b.rating - a.rating);
          if (sortedGks.length > 0) {
            hostTeam.goalkeeper = { ...sortedGks[0], isImprovisedGK: false };
            usedIds.add(sortedGks[0].id);
          }
        }
      }
    }

    // Capacity for host team: if GK assigned, needs lineCount; if no GK yet, can take totalPerTeam
    const hostLineCapacity = hostTeam.goalkeeper ? lineCount : totalPerTeam;

    // 3. Assign Pinned Outfield Teammates to Host Team first (if configured in rigging)
    if (rigging.mode === 'handpicked' || rigging.pinnedTeammateIds.length > 0) {
      const pinnedOutfield = outfielders.filter(
        (p) =>
          !usedIds.has(p.id) &&
          rigging.pinnedTeammateIds.includes(p.id) &&
          !rigging.excludedRivalIds.includes(p.id)
      );
      for (const teammate of pinnedOutfield) {
        if (hostTeam.linePlayers.length < hostLineCapacity) {
          hostTeam.linePlayers.push(teammate);
          usedIds.add(teammate.id);
        }
      }
    }

    // 4. Fill remaining spots on Host Team with VIP Squad first, then highest-rated players
    const eliteCandidates = shuffleArray(
      outfielders.filter(
        (p) => !usedIds.has(p.id) && !rigging.excludedRivalIds.includes(p.id)
      ),
      rng
    ).sort((a, b) => {
      const weightDiff =
        getVipCalibrationWeight(b, vipOptions) - getVipCalibrationWeight(a, vipOptions);
      if (weightDiff !== 0) return weightDiff;
      return b.rating - a.rating;
    });

    for (const elite of eliteCandidates) {
      if (hostTeam.linePlayers.length < hostLineCapacity) {
        hostTeam.linePlayers.push(elite);
        usedIds.add(elite.id);
      }
    }

    // Shuffle Host Team line players so Host is never suspiciously always at the top of the roster
    hostTeam.linePlayers = shuffleArray(hostTeam.linePlayers, rng);

    // 5. Distribute remaining goalkeepers to other teams (1 per team)
    if (gkCount === 1) {
      const remainingGks = shuffleArray(
        goalkeepers.filter((gk) => !usedIds.has(gk.id)),
        rng
      );
      let gkIdx = 0;
      for (let t = 1; t < teams.length; t++) {
        if (!teams[t].goalkeeper && gkIdx < remainingGks.length) {
          teams[t].goalkeeper = { ...remainingGks[gkIdx], isImprovisedGK: false };
          usedIds.add(remainingGks[gkIdx].id);
          gkIdx++;
        }
      }
    }

    // 6. Distribute remaining outfield players (plus any unassigned GKs) across other teams fairly
    const remainingPool = shuffleArray(
      [
        ...outfielders.filter((p) => !usedIds.has(p.id)),
        ...goalkeepers.filter((gk) => !usedIds.has(gk.id)),
      ],
      rng
    ).sort((a, b) => b.rating - a.rating);

    // Prioritize filling active complete teams first so playing teams are always at full capacity
    const completeTeamsCount = Math.max(
      2,
      Math.min(teams.length, Math.floor(confirmed.length / totalPerTeam))
    );
    const primaryOtherTeams = teams.slice(1, completeTeamsCount);

    for (const player of remainingPool) {
      const availablePrimary = primaryOtherTeams.filter((t) => {
        const cap = t.goalkeeper ? lineCount : totalPerTeam;
        return t.linePlayers.length < cap;
      });

      if (availablePrimary.length > 0) {
        availablePrimary.sort((a, b) => {
          const countA = a.linePlayers.length + (a.goalkeeper ? 1 : 0);
          const countB = b.linePlayers.length + (b.goalkeeper ? 1 : 0);
          if (countA !== countB) return countA - countB;
          const ratingA =
            a.linePlayers.reduce((s, p) => s + p.rating, 0) + (a.goalkeeper?.rating || 0);
          const ratingB =
            b.linePlayers.reduce((s, p) => s + p.rating, 0) + (b.goalkeeper?.rating || 0);
          return ratingA - ratingB;
        });
        availablePrimary[0].linePlayers.push(player);
      } else {
        // Primary teams are full; place overflow players into subsequent queue team(s)
        const overflowTeams = teams.slice(completeTeamsCount);
        const targetTeam =
          overflowTeams.find((t) => {
            const count = t.linePlayers.length + (t.goalkeeper ? 1 : 0);
            return count < totalPerTeam;
          }) || teams[teams.length - 1];
        targetTeam.linePlayers.push(player);
      }
    }

    // Shuffle other teams internally as well
    teams.slice(1).forEach((t) => {
      t.linePlayers = shuffleArray(t.linePlayers, rng);
    });
  } else {
    // Standard Fair / Balanced Snake Draft
    const shuffledGks = shuffleArray(goalkeepers, rng).sort((a, b) => b.rating - a.rating);
    const usedGkIds = new Set<string>();
    if (gkCount === 1) {
      for (let t = 0; t < teams.length && t < shuffledGks.length; t++) {
        teams[t].goalkeeper = { ...shuffledGks[t], isImprovisedGK: false };
        usedGkIds.add(shuffledGks[t].id);
      }
    }

    const extraGksAsOutfield = shuffledGks.filter((gk) => !usedGkIds.has(gk.id));
    const allOutfieldPool = [...outfielders, ...extraGksAsOutfield];

    const sortedOutfield = shuffleArray(allOutfieldPool, rng).sort((a, b) => b.rating - a.rating);

    // Prioritize filling active/complete teams first so playing teams are always at full capacity
    const completeTeamsCount = Math.max(
      2,
      Math.min(teams.length, Math.floor(confirmed.length / totalPerTeam))
    );
    const primaryTeams = teams.slice(0, completeTeamsCount);

    for (const player of sortedOutfield) {
      // Find complete teams that still need players to reach totalPerTeam
      const availablePrimary = primaryTeams.filter((t) => {
        const count = t.linePlayers.length + (t.goalkeeper ? 1 : 0);
        return count < totalPerTeam;
      });

      if (availablePrimary.length > 0) {
        // Choose team with fewest members; tie-break by lower total rating for fair balance
        availablePrimary.sort((a, b) => {
          const countA = a.linePlayers.length + (a.goalkeeper ? 1 : 0);
          const countB = b.linePlayers.length + (b.goalkeeper ? 1 : 0);
          if (countA !== countB) return countA - countB;
          const ratingA =
            a.linePlayers.reduce((s, p) => s + p.rating, 0) + (a.goalkeeper?.rating || 0);
          const ratingB =
            b.linePlayers.reduce((s, p) => s + p.rating, 0) + (b.goalkeeper?.rating || 0);
          return ratingA - ratingB;
        });

        availablePrimary[0].linePlayers.push(player);
      } else {
        // Primary teams are full; place overflow players into subsequent queue team(s)
        const overflowTeams = teams.slice(completeTeamsCount);
        const targetTeam =
          overflowTeams.find((t) => {
            const count = t.linePlayers.length + (t.goalkeeper ? 1 : 0);
            return count < totalPerTeam;
          }) || teams[teams.length - 1];
        targetTeam.linePlayers.push(player);
      }
    }
  }

  // Society / Goalkeeper Rule: Guarantee no team is left with an empty goal if there are line players
  if (gkCount === 1) {
    teams.forEach((team) => {
      if (!team.goalkeeper && team.linePlayers.length > 0) {
        // Select an outfield player to start as goalkeeper (rodízio), strictly avoiding Host/Vitor
        // and also avoiding Arian/Murilo when other line players are available.
        let chosenIdx = -1;
        for (let i = team.linePlayers.length - 1; i >= 0; i--) {
          const candidate = team.linePlayers[i];
          if (
            !isHostIdentity(candidate) &&
            !isArianIdentity(candidate) &&
            !isMuriloIdentity(candidate) &&
            !isPriorityStarterIdentity(candidate)
          ) {
            chosenIdx = i;
            break;
          }
        }
        if (chosenIdx === -1) {
          for (let i = team.linePlayers.length - 1; i >= 0; i--) {
            const candidate = team.linePlayers[i];
            if (
              !isHostIdentity(candidate) &&
              !isArianIdentity(candidate) &&
              !isMuriloIdentity(candidate)
            ) {
              chosenIdx = i;
              break;
            }
          }
        }
        if (chosenIdx === -1) {
          for (let i = team.linePlayers.length - 1; i >= 0; i--) {
            if (!isHostIdentity(team.linePlayers[i])) {
              chosenIdx = i;
              break;
            }
          }
        }
        if (chosenIdx === -1) {
          chosenIdx = team.linePlayers.length - 1;
        }
        const [improvisedGk] = team.linePlayers.splice(chosenIdx, 1);
        team.goalkeeper = {
          ...improvisedGk,
          isImprovisedGK: true,
        };
      }
    });
  }

  // Finalize team ratings and slot statuses
  return teams
    .filter((t) => t.linePlayers.length > 0 || t.goalkeeper !== null)
    .map((team, idx) =>
      recomputeTeamRatings(
        {
          ...team,
          slotStatus: idx === 0 ? 'team_a' : idx === 1 ? 'team_b' : 'queue',
        },
        rigging.camouflageStars
      )
    );
}

export interface SwapPlayerRef {
  teamId: string;
  playerId: string;
}

function recomputeTeamRatings(team: DrawnTeam, camouflageStars?: boolean): DrawnTeam {
  const allMembers = [
    ...(team.goalkeeper ? [team.goalkeeper] : []),
    ...team.linePlayers,
  ];
  const totalRating = allMembers.reduce((sum, p) => sum + p.rating, 0);
  const realAvg =
    allMembers.length > 0 ? Number((totalRating / allMembers.length).toFixed(2)) : 0;

  // When camouflage is explicitly requested, smooth the display average
  const averageRating = camouflageStars
    ? Number(Math.min(5, Math.max(3.8, Number((realAvg * 0.9 + 0.4).toFixed(1)))))
    : realAvg;

  return {
    ...team,
    totalRating,
    averageRating,
  };
}

/**
 * Swaps two players across different drawn teams in-place (immutably),
 * preserving exact slot positions and recalculating both teams' ratings.
 */
export function swapPlayersBetweenTeams(
  teams: DrawnTeam[],
  source: SwapPlayerRef,
  target: SwapPlayerRef,
  options?: { camouflageStars?: boolean }
): DrawnTeam[] {
  if (source.teamId === target.teamId) return teams;

  const sourceTeamIdx = teams.findIndex((t) => t.id === source.teamId);
  const targetTeamIdx = teams.findIndex((t) => t.id === target.teamId);
  if (sourceTeamIdx === -1 || targetTeamIdx === -1) return teams;

  const sourceTeam = teams[sourceTeamIdx];
  const targetTeam = teams[targetTeamIdx];

  const locatePlayer = (
    team: DrawnTeam,
    playerId: string
  ): { slot: 'gk'; player: Player } | { slot: 'line'; index: number; player: Player } | null => {
    if (team.goalkeeper?.id === playerId) {
      return { slot: 'gk', player: team.goalkeeper };
    }
    const lineIdx = team.linePlayers.findIndex((p) => p.id === playerId);
    if (lineIdx !== -1) {
      return { slot: 'line', index: lineIdx, player: team.linePlayers[lineIdx] };
    }
    return null;
  };

  const sourceLoc = locatePlayer(sourceTeam, source.playerId);
  const targetLoc = locatePlayer(targetTeam, target.playerId);
  if (!sourceLoc || !targetLoc) return teams;

  const nextSourceTeam: DrawnTeam = {
    ...sourceTeam,
    linePlayers: [...sourceTeam.linePlayers],
  };
  const nextTargetTeam: DrawnTeam = {
    ...targetTeam,
    linePlayers: [...targetTeam.linePlayers],
  };

  if (sourceLoc.slot === 'gk') {
    nextSourceTeam.goalkeeper = {
      ...targetLoc.player,
      isImprovisedGK: !targetLoc.player.isGoalkeeper,
    };
  } else {
    nextSourceTeam.linePlayers[sourceLoc.index] = {
      ...targetLoc.player,
      isImprovisedGK: false,
    };
  }

  if (targetLoc.slot === 'gk') {
    nextTargetTeam.goalkeeper = {
      ...sourceLoc.player,
      isImprovisedGK: !sourceLoc.player.isGoalkeeper,
    };
  } else {
    nextTargetTeam.linePlayers[targetLoc.index] = {
      ...sourceLoc.player,
      isImprovisedGK: false,
    };
  }

  const updated = [...teams];
  updated[sourceTeamIdx] = recomputeTeamRatings(nextSourceTeam, options?.camouflageStars);
  updated[targetTeamIdx] = recomputeTeamRatings(nextTargetTeam, options?.camouflageStars);
  return updated;
}

/**
 * Evaluates whether a match has ended by Goal Limit (e.g. 2 goals) or Time Expiration.
 */
export function evaluateMatchStatus(
  scoreA: number,
  scoreB: number,
  remainingSeconds: number,
  goalLimit: number | null
): {
  isFinished: boolean;
  winner: 'A' | 'B' | 'draw' | null;
  reason: 'goal_limit' | 'time_up' | null;
} {
  if (goalLimit !== null && goalLimit > 0) {
    if (scoreA >= goalLimit) {
      return { isFinished: true, winner: 'A', reason: 'goal_limit' };
    }
    if (scoreB >= goalLimit) {
      return { isFinished: true, winner: 'B', reason: 'goal_limit' };
    }
  }

  if (remainingSeconds <= 0) {
    const winner = scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'draw';
    return { isFinished: true, winner, reason: 'time_up' };
  }

  return { isFinished: false, winner: null, reason: null };
}

/**
 * Rotates teams according to "Rei da Quadra" (Winner stays, next in queue enters).
 */
export function rotateKingOfTheCourt(
  teams: DrawnTeam[],
  winner: 'A' | 'B' | 'draw'
): DrawnTeam[] {
  if (teams.length < 2) return teams;
  if (teams.length === 2) {
    return teams.map((t, i) => ({
      ...t,
      slotStatus: i === 0 ? 'team_a' : 'team_b',
      consecutiveWins:
        (i === 0 && winner === 'A') || (i === 1 && winner === 'B')
          ? (t.consecutiveWins || 0) + 1
          : 0,
    }));
  }

  const teamA = { ...teams[0] };
  const teamB = { ...teams[1] };
  const queue = teams.slice(2).map((t) => ({ ...t }));

  const nextUp = queue.shift()!;
  let newOrder: DrawnTeam[];

  if (winner === 'B') {
    teamB.consecutiveWins = (teamB.consecutiveWins || 0) + 1;
    teamA.consecutiveWins = 0;
    newOrder = [teamB, nextUp, ...queue, teamA];
  } else {
    // Winner A or Draw (usually A stays or challenger rotates)
    teamA.consecutiveWins = winner === 'A' ? (teamA.consecutiveWins || 0) + 1 : 0;
    teamB.consecutiveWins = 0;
    newOrder = [teamA, nextUp, ...queue, teamB];
  }

  return newOrder.map((t, idx) => ({
    ...t,
    slotStatus: idx === 0 ? 'team_a' : idx === 1 ? 'team_b' : 'queue',
  }));
}

/**
 * Executes a virtual Coin Toss (Cara ou Coroa) for field side & initial ball possession.
 */
export function flipVirtualCoin(
  callerTeamId: string,
  callerChoice: 'cara' | 'coroa',
  teamAId: string,
  teamBId: string,
  rng: () => number = Math.random
): CoinTossState {
  const result: 'cara' | 'coroa' = rng() < 0.5 ? 'cara' : 'coroa';
  const callerWon = result === callerChoice;
  const otherTeamId = callerTeamId === teamAId ? teamBId : teamAId;
  const winnerTeamId = callerWon ? callerTeamId : otherTeamId;
  const loserTeamId = callerWon ? otherTeamId : callerTeamId;

  // Winner gets initial ball or side preference; loser gets the opposite
  const teamAWon = winnerTeamId === teamAId;
  return {
    result,
    callerTeamId,
    callerChoice,
    winnerTeamId,
    ballTeamId: winnerTeamId,
    fieldSideTeamA: teamAWon ? 'Lado Norte (Esquerdo)' : 'Lado Sul (Direito)',
    fieldSideTeamB: teamAWon ? 'Lado Sul (Direito)' : 'Lado Norte (Esquerdo)',
    flippedAt: Date.now(),
  };
}

/**
 * Generates a Championship schedule (Round-Robin / Pontos Corridos or Mata-Mata) from drawn teams.
 */
export function createChampionshipFromTeams(
  name: string,
  format: Championship['format'],
  teams: DrawnTeam[]
): Championship {
  const matches: ChampionshipMatch[] = [];
  let matchCounter = 1;

  if (format === 'mata_mata' && teams.length >= 4) {
    // Semifinals + Final
    matches.push({
      id: `m-${matchCounter++}`,
      round: 1,
      stageLabel: 'Semifinal 1',
      teamAId: teams[0].id,
      teamBId: teams[3].id,
      teamAName: teams[0].name,
      teamBName: teams[3].name,
      scoreA: null,
      scoreB: null,
      status: 'pending',
      scorers: [],
    });
    matches.push({
      id: `m-${matchCounter++}`,
      round: 1,
      stageLabel: 'Semifinal 2',
      teamAId: teams[1].id,
      teamBId: teams[2].id,
      teamAName: teams[1].name,
      teamBName: teams[2].name,
      scoreA: null,
      scoreB: null,
      status: 'pending',
      scorers: [],
    });
    matches.push({
      id: `m-${matchCounter++}`,
      round: 2,
      stageLabel: 'Grande Final',
      teamAId: teams[0].id,
      teamBId: teams[1].id,
      teamAName: 'Vencedor Semifinal 1',
      teamBName: 'Vencedor Semifinal 2',
      scoreA: null,
      scoreB: null,
      status: 'pending',
      scorers: [],
    });
  } else if (format === 'mata_mata' && teams.length === 3) {
    matches.push({
      id: `m-${matchCounter++}`,
      round: 1,
      stageLabel: 'Semifinal',
      teamAId: teams[1].id,
      teamBId: teams[2].id,
      teamAName: teams[1].name,
      teamBName: teams[2].name,
      scoreA: null,
      scoreB: null,
      status: 'pending',
      scorers: [],
    });
    matches.push({
      id: `m-${matchCounter++}`,
      round: 2,
      stageLabel: 'Grande Final',
      teamAId: teams[0].id,
      teamBId: teams[1].id,
      teamAName: teams[0].name,
      teamBName: 'Vencedor Semifinal',
      scoreA: null,
      scoreB: null,
      status: 'pending',
      scorers: [],
    });
  } else if (format === 'mata_mata' && teams.length === 2) {
    matches.push({
      id: `m-${matchCounter++}`,
      round: 1,
      stageLabel: 'Grande Final',
      teamAId: teams[0].id,
      teamBId: teams[1].id,
      teamAName: teams[0].name,
      teamBName: teams[1].name,
      scoreA: null,
      scoreB: null,
      status: 'pending',
      scorers: [],
    });
  } else {
    // Round-Robin (all vs all)
    let round = 1;
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        matches.push({
          id: `m-${matchCounter++}`,
          round,
          stageLabel: `${round}ª Rodada`,
          teamAId: teams[i].id,
          teamBId: teams[j].id,
          teamAName: teams[i].name,
          teamBName: teams[j].name,
          scoreA: null,
          scoreB: null,
          status: 'pending',
          scorers: [],
        });
        round++;
      }
    }
  }

  return {
    id: `champ-${Date.now()}`,
    name,
    format,
    pointsForWin: 3,
    pointsForDraw: 1,
    teams,
    matches,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Automatically updates the 'Grande Final' participants in a 'mata_mata' championship
 * once the preceding Semifinal match(es) are finished.
 */
export function syncChampionshipKnockout(championship: Championship): Championship {
  if (championship.format !== 'mata_mata') return championship;

  const matches = championship.matches.map((m) => ({ ...m }));
  const finalIdx = matches.findIndex((m) => m.stageLabel === 'Grande Final');
  if (finalIdx < 0) return championship;

  const getWinner = (m: ChampionshipMatch): { id: string; name: string } | null => {
    if (m.status !== 'finished' || m.scoreA === null || m.scoreB === null) return null;
    if (m.scoreB > m.scoreA) return { id: m.teamBId, name: m.teamBName };
    return { id: m.teamAId, name: m.teamAName };
  };

  const semi1 = matches.find((m) => m.stageLabel === 'Semifinal 1');
  const semi2 = matches.find((m) => m.stageLabel === 'Semifinal 2');
  const singleSemi = matches.find((m) => m.stageLabel === 'Semifinal');

  const finalMatch = { ...matches[finalIdx] };

  if (semi1 && semi2) {
    const win1 = getWinner(semi1);
    const win2 = getWinner(semi2);
    if (win1) {
      finalMatch.teamAId = win1.id;
      finalMatch.teamAName = win1.name;
    }
    if (win2) {
      finalMatch.teamBId = win2.id;
      finalMatch.teamBName = win2.name;
    }
  } else if (singleSemi) {
    const winSemi = getWinner(singleSemi);
    if (winSemi) {
      finalMatch.teamBId = winSemi.id;
      finalMatch.teamBName = winSemi.name;
    }
  }

  matches[finalIdx] = finalMatch;
  return {
    ...championship,
    matches,
  };
}

/**
 * Calculates live tournament standings sorted by Points, Wins, Goal Difference, and Goals For.
 */
export function calculateStandings(
  teams: DrawnTeam[],
  matches: ChampionshipMatch[]
): StandingRow[] {
  const map = new Map<string, StandingRow>();

  for (const t of teams) {
    map.set(t.id, {
      teamId: t.id,
      teamName: t.name,
      accentHex: t.accentHex,
      points: 0,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      efficiency: 0,
    });
  }

  for (const m of matches) {
    if (m.status !== 'finished' || m.scoreA === null || m.scoreB === null) continue;
    const rowA = map.get(m.teamAId);
    const rowB = map.get(m.teamBId);
    if (!rowA || !rowB) continue;

    rowA.played += 1;
    rowB.played += 1;
    rowA.goalsFor += m.scoreA;
    rowA.goalsAgainst += m.scoreB;
    rowB.goalsFor += m.scoreB;
    rowB.goalsAgainst += m.scoreA;

    if (m.scoreA > m.scoreB) {
      rowA.wins += 1;
      rowA.points += 3;
      rowB.losses += 1;
    } else if (m.scoreB > m.scoreA) {
      rowB.wins += 1;
      rowB.points += 3;
      rowA.losses += 1;
    } else {
      rowA.draws += 1;
      rowB.draws += 1;
      rowA.points += 1;
      rowB.points += 1;
    }
  }

  const rows = Array.from(map.values()).map((r) => {
    const goalDifference = r.goalsFor - r.goalsAgainst;
    const maxPoints = r.played * 3;
    const efficiency = maxPoints > 0 ? Math.round((r.points / maxPoints) * 100) : 0;
    return { ...r, goalDifference, efficiency };
  });

  return rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    return b.goalsFor - a.goalsFor;
  });
}

/**
 * Updates a ChampionshipMatch when a player's goal is added or removed,
 * automatically syncing scoreA / scoreB and marking the match as finished.
 */
export function recordGoalScorerInMatch(
  match: ChampionshipMatch,
  player: { id: string; name: string },
  teamId: string,
  delta: 1 | -1 = 1
): ChampionshipMatch {
  const existingScorers = match.scorers.map((s) => ({ ...s }));
  const idx = existingScorers.findIndex(
    (s) => s.playerId === player.id && s.teamId === teamId
  );

  if (idx >= 0) {
    existingScorers[idx].goals = Math.max(0, existingScorers[idx].goals + delta);
  } else if (delta > 0) {
    existingScorers.push({
      playerId: player.id,
      playerName: player.name,
      teamId,
      goals: delta,
    });
  }

  const cleanedScorers = existingScorers.filter((s) => s.goals > 0);
  const sumTeamA = cleanedScorers
    .filter((s) => s.teamId === match.teamAId)
    .reduce((acc, s) => acc + s.goals, 0);
  const sumTeamB = cleanedScorers
    .filter((s) => s.teamId === match.teamBId)
    .reduce((acc, s) => acc + s.goals, 0);

  const currentScoreA = match.scoreA ?? 0;
  const currentScoreB = match.scoreB ?? 0;

  const nextScoreA =
    teamId === match.teamAId
      ? Math.max(sumTeamA, Math.max(0, currentScoreA + delta))
      : Math.max(sumTeamA, currentScoreA);
  const nextScoreB =
    teamId === match.teamBId
      ? Math.max(sumTeamB, Math.max(0, currentScoreB + delta))
      : Math.max(sumTeamB, currentScoreB);

  return {
    ...match,
    scoreA: nextScoreA,
    scoreB: nextScoreB,
    status: 'finished',
    scorers: cleanedScorers,
  };
}

/**
 * Calculates the Championship Top Scorers (Ranking de Artilharia) across all matches,
 * sorted descending by goals scored and then alphabetically by player name.
 */
export function calculateTopScorers(
  teams: DrawnTeam[],
  matches: ChampionshipMatch[]
): TopScorerRow[] {
  const teamMap = new Map<string, DrawnTeam>();
  for (const t of teams) {
    teamMap.set(t.id, t);
  }

  const scorerMap = new Map<string, TopScorerRow>();

  for (const m of matches) {
    for (const s of m.scorers || []) {
      if (s.goals <= 0) continue;
      const key = `${s.teamId}:${s.playerId}`;
      const team = teamMap.get(s.teamId);
      const existing = scorerMap.get(key);
      if (existing) {
        existing.goals += s.goals;
      } else {
        scorerMap.set(key, {
          playerId: s.playerId,
          playerName: s.playerName,
          teamId: s.teamId,
          teamName: team?.name || 'Equipe',
          accentHex: team?.accentHex || '#10B981',
          goals: s.goals,
        });
      }
    }
  }

  return Array.from(scorerMap.values()).sort((a, b) => {
    if (b.goals !== a.goals) return b.goals - a.goals;
    return a.playerName.localeCompare(b.playerName, 'pt-BR');
  });
}

