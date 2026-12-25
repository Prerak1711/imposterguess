import { useEffect, useRef, useState } from 'react';
import { Check, FastForward, HelpCircle, Send } from 'lucide-react';
import type { PublicRoomState } from '../game/types';
import { sound } from '../utils/sound';
import { AvatarGlyph } from './AvatarGlyph';
import { SecretWordPeek } from './SecretWordPeek';

interface DiscussionPhaseScreenProps {
  room: PublicRoomState;
  myPlayerId: string;
  myWord: string | null;
  onSendChat: (text: string) => void;
  onAskQuestion: (targetPlayerId: string) => void;
  onToggleReadyToVote: () => void;
  onForceAdvance: () => void;
}

export function DiscussionPhaseScreen({
  room,
  myPlayerId,
  myWord,
  onSendChat,
  onAskQuestion,
  onToggleReadyToVote,
  onForceAdvance,
}: DiscussionPhaseScreenProps) {
  const [chatText, setChatText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const me = room.players.find((p) => p.id === myPlayerId);
  const isHost = myPlayerId === room.hostId;
  const activePlayers = room.players.filter((p) => p.connected);
  const readyCount = activePlayers.filter((p) => p.readyToVote).length;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [room.chat.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    sound.click();
    onSendChat(trimmed);
    setChatText('');
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 animate-fade-rise">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs text-slate-400">
            All clues submitted
            {room.categoryLabel ? ` · ${room.categoryLabel}` : ''}
            {room.difficultyLabel ? ` · ${room.difficultyLabel}` : ''}
          </div>
          <h1 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-[#F8FAFF] tracking-tight">
            Discuss the Clues
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Question suspicious clues and compare notes. Do not reveal your secret word directly.
          </p>
        </div>

        <SecretWordPeek word={myWord} category={room.categoryLabel} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Clues comparison board */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-[#F8FAFF]">All Player Clues</h2>
            <span className="text-xs text-slate-400">
              {readyCount} of {activePlayers.length} ready to vote
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {room.players.map((player) => {
              const clues = room.clues.filter((c) => c.playerId === player.id);
              const isSelf = player.id === myPlayerId;
              return (
                <div
                  key={player.id}
                  className="rounded-2xl border border-white/10 bg-[#111526] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarGlyph avatarId={player.avatarId} size="sm" />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#F8FAFF] truncate">
                            {player.username}
                            {isSelf && (
                              <span className="ml-1.5 text-xs text-[#A78BFA] font-normal">(You)</span>
                            )}
                          </div>
                          {player.readyToVote && (
                            <div className="text-xs text-emerald-300 flex items-center gap-1">
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Ready to vote</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {clues.length === 0 ? (
                        <div className="text-xs text-slate-500">No clue submitted</div>
                      ) : (
                        clues.map((c) => (
                          <div
                            key={c.id}
                            className={`rounded-xl px-3 py-2 text-sm border ${
                              c.skipped
                                ? 'bg-[#090B14]/60 border-white/5 text-slate-500 italic'
                                : 'bg-[#090B14] border-[#7C3AED]/30 text-[#F8FAFF] font-medium'
                            }`}
                          >
                            {room.totalClueRounds > 1 && (
                              <span className="text-xs text-slate-500 mr-1.5 font-mono">
                                R{c.round}
                              </span>
                            )}
                            <span>{c.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.click();
                        onAskQuestion(player.id);
                      }}
                      className="self-start h-8 px-3 rounded-lg bg-[#171C33] hover:bg-[#1E2544] border border-white/10 text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                      <span>Ask to explain</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                sound.click();
                onToggleReadyToVote();
              }}
              className={`h-11 px-6 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                me?.readyToVote
                  ? 'bg-emerald-600/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-600/30'
                  : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-lg shadow-[#7C3AED]/20'
              }`}
            >
              {me?.readyToVote ? 'Waiting for others to vote...' : 'Ready to Vote'}
            </button>

            {isHost && (
              <button
                type="button"
                onClick={onForceAdvance}
                className="h-11 px-4 rounded-xl border border-white/12 bg-[#111526] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>Open voting now</span>
              </button>
            )}
          </div>
        </section>

        {/* Live discussion chat */}
        <section className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111526] flex flex-col h-[460px]">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-display font-semibold text-base text-[#F8FAFF]">Table Chat</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {room.chat.length} messages
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {room.chat.map((msg) => {
              if (msg.kind === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="text-xs text-slate-400 text-center py-1 px-3 rounded-lg bg-[#090B14]/60"
                  >
                    {msg.text}
                  </div>
                );
              }
              const isMine = msg.playerId === myPlayerId;
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}
                >
                  <AvatarGlyph avatarId={msg.avatarId} size="sm" className="w-7 h-7 rounded-lg" />
                  <div
                    className={`max-w-[78%] rounded-xl px-3.5 py-2 text-sm border ${
                      msg.kind === 'question'
                        ? 'bg-[#17213F] border-[#38BDF8]/35 text-[#E0F2FE]'
                        : isMine
                          ? 'bg-[#2A1D52] border-[#7C3AED]/45 text-[#F8FAFF]'
                          : 'bg-[#090B14] border-white/10 text-slate-100'
                    }`}
                  >
                    <div className="text-xs text-slate-400 mb-0.5">{msg.username}</div>
                    <p className="leading-snug break-words">{msg.text}</p>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-white/10 flex items-center gap-2">
            <input
              type="text"
              maxLength={220}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Share your suspicion..."
              aria-label="Send discussion message"
              className="flex-1 h-10 px-3.5 rounded-xl bg-[#090B14] border border-white/12 text-sm text-[#F8FAFF] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="h-10 w-10 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
