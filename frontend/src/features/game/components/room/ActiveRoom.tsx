'use client';

import { useState, type FormEvent } from 'react';
import { Eye } from 'lucide-react';

import type { Translator } from '../../i18n';
import type {
  AuthUser,
  DeductionMap,
  FloatingEmote,
  Locale,
  MatchStats,
  Player,
  PlayerXpResult,
  Room,
  RpsChoice,
  RpsClashInfo,
  UnlockedAchievementNotice,
} from '../../types';
import dynamic from 'next/dynamic';
import { NumberPadModal } from '../modals/NumberPadModal';
import { StartCountdownOverlay } from '../modals/StartCountdownOverlay';
import { ConfettiCanvas } from '../common/ConfettiCanvas';
import { ActiveRoomHeader } from './ActiveRoomHeader';
import { DeductionModal } from '../modals/DeductionModal';
import { FinishedPanel } from './FinishedPanel';
import { GuessTurnBar } from './GuessTurnBar';
import { PlayingArena } from './PlayingArena';
import { RpsDecisionPanel } from './RpsDecisionPanel';
import { SecretSetupPanel } from './SecretSetupPanel';
import { WaitingForOpponentPanel } from './WaitingForOpponentPanel';

const GuessHistoryModal = dynamic(
  () => import('../modals/GuessHistoryModal').then((mod) => mod.GuessHistoryModal),
  { ssr: false }
);

const MatchSummaryModal = dynamic(
  () => import('../modals/MatchSummaryModal').then((mod) => mod.MatchSummaryModal),
  { ssr: false }
);

interface ActiveRoomProps {
  room: Room;
  user: AuthUser;
  me: Player | null;
  opponent: Player | null;
  myPlayerIndex: number;
  opponentPlayerIndex: number;
  secretInput: string;
  guessInput: string;
  opponentSecretSet: boolean;
  opponentRpsSubmitted: boolean;
  rpsClash?: RpsClashInfo | null;
  opponentWantsPlayAgain: boolean;
  isRequestingPlayAgain?: boolean;
  copied: boolean;
  matchStats: MatchStats | null;
  matchXpResult: PlayerXpResult | null;
  newlyUnlockedAchievements?: UnlockedAchievementNotice[];
  equippedTitleId?: string | null;
  isEquippingTitleId?: string | null;
  secretReveal: string | null;
  showMatchModal: boolean;
  showGuessHistoryModal: boolean;
  showNumberPad: boolean;
  showStartCountdown: boolean;
  countdown: number;
  opponentTypingCount?: number;
  lastOpponentActivityAt?: number;
  opponentIsVisible?: boolean;
  turnStartTime?: number;
  deductionMap?: DeductionMap;
  isAutoEliminate?: boolean;
  onToggleDeductionDigit?: (digit: number) => void;
  onResetDeductions?: () => void;
  onToggleAutoEliminate?: () => void;
  locale: Locale;
  t: Translator;
  isSpectator?: boolean;
  isReconnecting?: boolean;
  spectatorCount?: number;
  floatingEmotes?: FloatingEmote[];
  onSecretInputChange?: (value: string) => void;
  onGuessInputChange?: (value: string) => void;
  onSetSecret: (event?: FormEvent<HTMLFormElement>, overrideSecret?: string) => void;
  onRpsChoice: (choice: RpsChoice) => void;
  onSendGuess: (overrideGuess?: string) => void;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
  onCopyRoomId: () => void;
  onSwitchToAi?: () => void;
  onEquipTitle?: (achievementId: string | null) => void;
  onShowMatchModalChange: (isOpen: boolean) => void;
  onShowGuessHistoryModalChange: (isOpen: boolean) => void;
  onShowNumberPadChange: (isOpen: boolean) => void;
  onShowStartCountdownChange?: (isOpen: boolean) => void;
  onOpenProfile?: (userId: string | null) => void;
}

export function ActiveRoom({
  room,
  user,
  me,
  opponent,
  myPlayerIndex,
  opponentPlayerIndex,
  secretInput,
  guessInput,
  opponentSecretSet,
  opponentRpsSubmitted,
  rpsClash = null,
  opponentWantsPlayAgain,
  isRequestingPlayAgain = false,
  copied,
  matchStats,
  matchXpResult,
  newlyUnlockedAchievements = [],
  equippedTitleId = null,
  isEquippingTitleId = null,
  secretReveal,
  showMatchModal,
  showGuessHistoryModal,
  showNumberPad,
  showStartCountdown,
  countdown,
  opponentTypingCount = 0,
  lastOpponentActivityAt = Date.now(),
  opponentIsVisible = true,
  turnStartTime = Date.now(),
  deductionMap,
  isAutoEliminate = true,
  onToggleDeductionDigit,
  onResetDeductions,
  onToggleAutoEliminate,
  locale,
  t,
  isSpectator = false,
  isReconnecting = false,
  spectatorCount = 0,
  floatingEmotes = [],
  onSecretInputChange,
  onGuessInputChange,
  onSetSecret,
  onRpsChoice,
  onSendGuess,
  onPlayAgain,
  onLeaveRoom,
  onCopyRoomId,
  onSwitchToAi,
  onEquipTitle,
  onShowMatchModalChange,
  onShowGuessHistoryModalChange,
  onShowNumberPadChange,
  onShowStartCountdownChange,
  onOpenProfile,
}: ActiveRoomProps) {
  const effectiveMe = me || room.players[0] || null;
  const effectiveOpponent =
    room.state === 'WAITING_FOR_PLAYERS' ? null : (opponent || room.players[1] || null);
  const isMyTurn = !isSpectator && room.activeTurnIndex === myPlayerIndex;
  const isWinner = !isSpectator && room.winnerIndex === myPlayerIndex;
  const activePlayingKey =
    room.state === 'PLAYING'
      ? `${room.roomId}:${room.matchId ?? ''}:${room.roundNumber ?? 0}`
      : null;
  const [deductionOpenForKey, setDeductionOpenForKey] = useState<string | null>(null);
  const isDeductionOpen = Boolean(activePlayingKey && deductionOpenForKey === activePlayingKey);
  const hasDeductionMarked = deductionMap
    ? Object.values(deductionMap).some((s) => s !== 'neutral')
    : false;
  const isRankUp = Boolean(
    (matchXpResult?.rankKeyAfter &&
      matchXpResult?.rankKeyBefore &&
      matchXpResult.rankKeyAfter !== matchXpResult.rankKeyBefore) ||
    (matchXpResult?.rankAfter &&
      matchXpResult?.rankBefore &&
      matchXpResult.rankAfter !== matchXpResult.rankBefore),
  );
  const shouldCelebrate = !isSpectator && room.state === 'FINISHED' && (isWinner || isRankUp);
  const normalizedEndReason = matchStats?.endReason?.toLowerCase() || '';
  const canPlayAgain =
    !isSpectator &&
    room.players.length === 2 &&
    !opponent?.hasLeft &&
    !['forfeit', 'leave', 'disconnect'].some((reason) =>
      normalizedEndReason.includes(reason),
    );
  const storedSecret =
    typeof window === 'undefined'
      ? secretInput
      : localStorage.getItem(`secret:${room.roomId}`) || secretInput;

  const myPastGuesses = (room.guesses || [])
    .filter((g) => g.playerIndex === myPlayerIndex)
    .map((g) => g.guess);

  return (
    <div className="flex-1 flex flex-col gap-4 h-full pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-0 min-h-0 [overflow-anchor:none]">
      {shouldCelebrate && <ConfettiCanvas />}
      <ActiveRoomHeader
        room={room}
        me={effectiveMe}
        opponent={effectiveOpponent}
        mySecret={storedSecret}
        copied={copied}
        locale={locale}
        t={t}
        isSpectator={isSpectator}
        isReconnecting={isReconnecting}
        spectatorCount={spectatorCount}
        floatingEmotes={floatingEmotes}
        isOpponentActiveTurn={!isMyTurn && room.state === 'PLAYING'}
        lastOpponentActivityAt={lastOpponentActivityAt}
        opponentIsVisible={opponentIsVisible}
        onCopyRoomId={onCopyRoomId}
        onLeaveRoom={onLeaveRoom}
        onOpenProfile={onOpenProfile}
      />

      <section className="flex-1 flex flex-col min-h-[440px] sm:min-h-[470px] h-full">
        {room.state === 'WAITING_FOR_PLAYERS' && (
          <WaitingForOpponentPanel
            roomId={room.roomId}
            copied={copied}
            locale={locale}
            t={t}
            isQuickMatch={Boolean(room.isQuickMatch)}
            onCopyRoomId={onCopyRoomId}
            onSwitchToAi={onSwitchToAi}
          />
        )}

        {room.state === 'SETTING_SECRET' && (
          isSpectator ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto animate-pulse">
                <Eye size={24} />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-200">
                {locale === 'vi'
                  ? 'Hai đấu thủ đang bí mật thiết lập mã số...'
                  : 'Both players are setting their secret codes...'}
              </h3>
              <p className="text-xs text-slate-400 max-w-sm">
                {locale === 'vi'
                  ? 'Trận đấu sẽ bắt đầu ngay sau khi cả hai người chơi khóa mã thành công.'
                  : 'The battle will start once both players lock their codes.'}
              </p>
            </div>
          ) : (
            <SecretSetupPanel
              isReady={Boolean(me?.ready)}
              opponentSecretSet={opponentSecretSet}
              secretInput={secretInput}
              t={t}
              onSecretInputChange={onSecretInputChange}
              onSubmit={(e, code) => onSetSecret(e, code)}
            />
          )
        )}

        {room.state === 'RPS_DECISION' && (
          isSpectator ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="text-4xl animate-bounce">✊ ✋ ✌️</div>
              <h3 className="text-base sm:text-lg font-bold text-slate-200">
                {locale === 'vi'
                  ? 'Đang oẳn tù tì giành quyền đi trước...'
                  : 'Deciding initiative via Rock-Paper-Scissors...'}
              </h3>
              <p className="text-xs text-slate-400">
                {locale === 'vi'
                  ? 'Người thắng cuộc sẽ có quyền bắn dự đoán đầu tiên.'
                  : 'The winner will guess first in the match.'}
              </p>
            </div>
          ) : (
            <RpsDecisionPanel
              selectedChoice={me?.rpsChoice || null}
              opponentSubmitted={opponentRpsSubmitted}
              clashResult={rpsClash}
              myPlayerIndex={myPlayerIndex}
              opponentName={effectiveOpponent?.username || ''}
              locale={locale}
              t={t}
              onChoose={onRpsChoice}
            />
          )
        )}

        {room.state === 'PLAYING' && (
          <div className="flex-1 flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
            {effectiveOpponent && (
              <PlayingArena
                room={room}
                opponent={effectiveOpponent}
                myPlayerIndex={isSpectator ? 0 : myPlayerIndex}
                opponentPlayerIndex={isSpectator ? 1 : opponentPlayerIndex}
                isSpectator={isSpectator}
                locale={locale}
                t={t}
              />
            )}
            {!isSpectator &&
              deductionMap &&
              onToggleDeductionDigit &&
              onResetDeductions &&
              onToggleAutoEliminate && (
                <DeductionModal
                  isOpen={isDeductionOpen}
                  onClose={() => setDeductionOpenForKey(null)}
                  deductionMap={deductionMap}
                  onToggleDigit={onToggleDeductionDigit}
                  onReset={onResetDeductions}
                  isAutoEliminate={isAutoEliminate}
                  onToggleAutoEliminate={onToggleAutoEliminate}
                  locale={locale}
                  t={t}
                />
              )}
            <GuessTurnBar
              isMyTurn={isMyTurn}
              isNumberPadOpen={showNumberPad}
              opponentName={
                isSpectator
                  ? (room.players[room.activeTurnIndex]?.username || 'Player')
                  : (opponent?.username || '')
              }
              currentGuessInput={guessInput}
              opponentTypingCount={opponentTypingCount}
              lastOpponentActivityAt={lastOpponentActivityAt}
              opponentIsVisible={opponentIsVisible}
              turnStartTime={turnStartTime}
              isDeductionOpen={isDeductionOpen}
              hasDeductionMarked={hasDeductionMarked}
              onToggleDeduction={() =>
                setDeductionOpenForKey((prev) =>
                  activePlayingKey && prev === activePlayingKey ? null : activePlayingKey,
                )
              }
              locale={locale}
              t={t}
              onOpenNumberPad={() => onShowNumberPadChange(true)}
              onCloseNumberPad={() => onShowNumberPadChange(false)}
            />
          </div>
        )}

        {room.state === 'FINISHED' && (
          <FinishedPanel
            isWinner={isWinner}
            opponentName={
              isSpectator
                ? (room.players[room.winnerIndex]?.username || t('enemy'))
                : (opponent?.username || t('enemy'))
            }
            opponentWantsPlayAgain={opponentWantsPlayAgain}
            isRequestingPlayAgain={isRequestingPlayAgain}
            locale={locale}
            t={t}
            canPlayAgain={canPlayAgain}
            isSpectator={isSpectator}
            isReconnecting={isReconnecting}
            winnerName={room.players[room.winnerIndex]?.username || ''}
            onOpenSummary={() => onShowMatchModalChange(true)}
            onOpenGuessHistory={() => onShowGuessHistoryModalChange(true)}
            onPlayAgain={onPlayAgain}
            onLeaveRoom={onLeaveRoom}
          />
        )}
      </section>

      <MatchSummaryModal
        isOpen={showMatchModal && !isSpectator && room.state === 'FINISHED'}
        room={room}
        stats={matchStats}
        xpResult={matchXpResult}
        newlyUnlockedAchievements={newlyUnlockedAchievements}
        equippedTitleId={equippedTitleId}
        isEquippingTitleId={isEquippingTitleId}
        user={user}
        me={me}
        opponent={opponent}
        myPlayerIndex={myPlayerIndex}
        secretReveal={secretReveal}
        locale={locale}
        t={t}
        onClose={() => onShowMatchModalChange(false)}
        onLeaveRoom={onLeaveRoom}
        onOpenGuessHistory={() => {
          onShowMatchModalChange(false);
          onShowGuessHistoryModalChange(true);
        }}
        onEquipTitle={onEquipTitle}
        onOpenProfile={onOpenProfile}
      />

      <GuessHistoryModal
        isOpen={showGuessHistoryModal}
        room={room}
        me={effectiveMe}
        opponent={effectiveOpponent}
        myPlayerIndex={isSpectator ? 0 : myPlayerIndex}
        opponentPlayerIndex={isSpectator ? 1 : opponentPlayerIndex}
        hasSummary={Boolean(matchStats)}
        locale={locale}
        t={t}
        onClose={() => onShowGuessHistoryModalChange(false)}
        onOpenSummary={() => {
          onShowGuessHistoryModalChange(false);
          onShowMatchModalChange(true);
        }}
      />

      <StartCountdownOverlay
        isOpen={showStartCountdown && !isSpectator}
        countdown={countdown}
        isMyTurn={isMyTurn}
        opponentName={opponent?.username || ''}
        locale={locale}
        onComplete={() => onShowStartCountdownChange?.(false)}
      />

      <NumberPadModal
        isOpen={showNumberPad && room.state === 'PLAYING' && isMyTurn && !isSpectator}
        value={guessInput}
        locale={locale}
        pastGuesses={myPastGuesses}
        deductionMap={deductionMap}
        onChange={onGuessInputChange}
        onSubmit={(guess) => onSendGuess(guess)}
        onClose={() => onShowNumberPadChange(false)}
      />
    </div>
  );
}
