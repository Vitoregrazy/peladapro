import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Lock, Search, Shield, Users, Wifi, X } from 'lucide-react';
import { DrawnTeam, MatchRules, Player } from '../types/pelada';
import { AppFooter } from './AppFooter';
import { MyTeamCard } from './MyTeamCard';
import { TacticalPitchCard } from './TacticalPitchCard';
import { SubTabNavigation } from './ui/SubTabNavigation';

interface PlayerViewerModeProps {
  roomCode: string;
  roomName?: string;
  isConnected: boolean;
  players: Player[];
  drawnTeams: DrawnTeam[];
  rules: MatchRules;
  myAthleteName: string;
  onSelectMyAthlete: (name: string) => void;
  viewerTab: 'pitches' | 'list';
  onViewerTabChange: (tab: 'pitches' | 'list') => void;
  selectedTeamView: 'all' | number;
  onSelectTeamView: (view: 'all' | number) => void;
  onOpenOrganizerLogin: () => void;
}

export const PlayerViewerMode: React.FC<PlayerViewerModeProps> = ({
  roomCode,
  roomName,
  isConnected,
  players,
  drawnTeams,
  rules,
  myAthleteName,
  onSelectMyAthlete,
  viewerTab,
  onViewerTabChange,
  selectedTeamView,
  onSelectTeamView,
  onOpenOrganizerLogin,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [listFilter, setListFilter] = useState<'present' | 'line' | 'gk' | 'all'>('present');

  const confirmedPlayers = useMemo(() => players.filter((p) => p.confirmed), [players]);
  const confirmedLine = useMemo(
    () => confirmedPlayers.filter((p) => !p.isGoalkeeper),
    [confirmedPlayers]
  );
  const confirmedGks = useMemo(
    () => confirmedPlayers.filter((p) => p.isGoalkeeper),
    [confirmedPlayers]
  );
  const hasAbsentPlayers = confirmedPlayers.length < players.length;

  const filteredList = useMemo(() => {
    const cleanSearch = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (cleanSearch && !p.name.toLowerCase().includes(cleanSearch)) {
        return false;
      }
      if (listFilter === 'present') return p.confirmed;
      if (listFilter === 'line') return p.confirmed && !p.isGoalkeeper;
      if (listFilter === 'gk') return p.confirmed && p.isGoalkeeper;
      return true;
    });
  }, [players, searchQuery, listFilter]);

  const displayedTeams =
    selectedTeamView === 'all'
      ? drawnTeams
      : drawnTeams[selectedTeamView]
        ? [drawnTeams[selectedTeamView]]
        : drawnTeams;

  const cleanMyName = (myAthleteName || '').trim().toLowerCase();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-10">
      {/* Clean Header (No VIP/Pix/WhatsApp/Secret taps) */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90 px-3 sm:px-8 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="text-lg sm:text-xl font-black tracking-tight text-slate-100 whitespace-nowrap shrink-0 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>PeladaPro</span>
          </div>

          <div
            className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300 truncate"
            title={roomName || `Sala ${roomCode}`}
          >
            <Wifi
              className={`w-3 h-3 shrink-0 ${isConnected ? 'text-emerald-400' : 'text-amber-400'}`}
            />
            <span className="font-mono">Sala {roomCode}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenOrganizerLogin}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors active:scale-95 shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-emerald-400" />
          <span>Organizador</span>
        </button>
      </header>

      {/* Main Content: Exclusively Campinhos + Lista */}
      <main className="max-w-6xl w-full mx-auto px-3 sm:px-6 pt-3 sm:pt-6 space-y-4 flex-1">
        <SubTabNavigation<'pitches' | 'list'>
          activeTab={viewerTab}
          onChange={onViewerTabChange}
          tabs={[
            {
              id: 'pitches',
              label: 'Campinhos',
              icon: Shield,
              badge: drawnTeams.length > 0 ? drawnTeams.length : undefined,
              highlight: drawnTeams.length > 0,
            },
            {
              id: 'list',
              label: 'Lista',
              icon: Users,
              badge: confirmedPlayers.length,
            },
          ]}
        />

        {viewerTab === 'pitches' && (
          <div className="space-y-4">
            {drawnTeams.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-4 my-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                  <Shield className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base sm:text-lg font-black text-white">
                    Aguardando o sorteio dos times
                  </h2>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    {confirmedPlayers.length > 0
                      ? `Há ${confirmedPlayers.length} atletas confirmados na sala ${roomCode}. Assim que o organizador sortear os times, os campinhos aparecerão aqui automaticamente.`
                      : `Conectado à sala ${roomCode}. Assim que o organizador publicar o sorteio, os campinhos aparecerão aqui automaticamente.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onViewerTabChange('list')}
                  className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-xs px-5 py-2.5 rounded-xl transition-colors active:scale-95"
                >
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span>Ver Lista de Confirmados</span>
                </button>
              </div>
            ) : (
              <>
                {/* Team Filter Pills */}
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectTeamView('all')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                      selectedTeamView === 'all'
                        ? 'bg-slate-100 text-slate-950 shadow'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    Ver Todos ({drawnTeams.length})
                  </button>

                  {drawnTeams.map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTeamView(idx)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 ${
                        selectedTeamView === idx
                          ? 'bg-emerald-500 text-slate-950 shadow'
                          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-slate-100'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: t.accentHex }}
                      />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>

                {/* Personalized "Meu Time" Card (without star ratings) */}
                <MyTeamCard
                  drawnTeams={drawnTeams}
                  allPlayers={players}
                  myAthleteName={myAthleteName}
                  hideRatings={true}
                  onSelectAthlete={onSelectMyAthlete}
                  onScrollToTeam={(teamId) => {
                    onSelectTeamView('all');
                    setTimeout(() => {
                      const el = document.getElementById(`tactical-pitch-card-${teamId}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 100);
                  }}
                />

                {/* Tactical Pitch Cards Grid (Read-Only & No Ratings) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayedTeams.map((team, idx) => {
                    const isMyTeam = cleanMyName
                      ? team.linePlayers.some((p) => p.name.trim().toLowerCase() === cleanMyName) ||
                        team.goalkeeper?.name.trim().toLowerCase() === cleanMyName
                      : false;

                    return (
                      <TacticalPitchCard
                        key={team.id}
                        team={team}
                        index={selectedTeamView === 'all' ? idx : Number(selectedTeamView)}
                        rules={rules}
                        hideRatings={true}
                        isMyTeam={isMyTeam}
                        myAthleteName={myAthleteName}
                        armedSwap={null}
                        onSecretPlayerTap={undefined}
                      />
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {viewerTab === 'list' && (
          <div className="space-y-4">
            {/* Summary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3 sm:p-4 rounded-2xl">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-1.5 text-center">
                  <span className="block text-base sm:text-lg font-black text-emerald-400 leading-none tabular-nums">
                    {confirmedPlayers.length}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    Confirmados
                  </span>
                </div>

                <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl px-3 py-1.5 text-center">
                  <span className="block text-base sm:text-lg font-black text-slate-100 leading-none tabular-nums">
                    {confirmedLine.length}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    Linha
                  </span>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-1.5 text-center">
                  <span className="block text-base sm:text-lg font-black text-amber-400 leading-none tabular-nums">
                    {confirmedGks.length}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    Goleiros
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-400 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                Formato:{' '}
                <strong className="text-slate-200">
                  {rules.linePlayersPerTeam}+{rules.goalkeepersPerTeam}
                </strong>
              </div>
            </div>

            {/* Search & Quick Filter Pills */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar jogador na lista..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar busca"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {[
                  { id: 'present' as const, label: `Confirmados (${confirmedPlayers.length})` },
                  { id: 'line' as const, label: `Linha (${confirmedLine.length})` },
                  { id: 'gk' as const, label: `Goleiros (${confirmedGks.length})` },
                  ...(hasAbsentPlayers
                    ? [{ id: 'all' as const, label: `Todos (${players.length})` }]
                    : []),
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setListFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                      listFilter === f.id
                        ? 'bg-slate-200 text-slate-950 shadow'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Read-Only Roster List (Zero ratings, zero edit controls, zero secret indicators) */}
            {filteredList.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">
                {players.length === 0
                  ? 'Nenhum jogador na lista desta sala ainda.'
                  : 'Nenhum jogador encontrado com este filtro.'}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredList.map((player, idx) => {
                  const isMe =
                    cleanMyName.length > 0 && player.name.trim().toLowerCase() === cleanMyName;
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between p-3 rounded-2xl border ${
                        player.confirmed
                          ? 'bg-slate-900/95 border-emerald-500/35'
                          : 'bg-slate-950/60 border-slate-800/70 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {player.confirmed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 fill-emerald-500/20" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-600 shrink-0" />
                        )}

                        <span className="text-xs font-mono text-slate-500 w-5 shrink-0 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`font-bold text-xs sm:text-sm truncate ${
                              isMe ? 'text-emerald-400' : 'text-white'
                            }`}
                          >
                            {player.name}
                          </span>
                          {isMe && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                              Você
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded uppercase shrink-0 ${
                          player.isGoalkeeper
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {player.isGoalkeeper ? 'GOL' : 'LIN'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer for OTA updates */}
      <AppFooter roomCode={roomCode} />
    </div>
  );
};
