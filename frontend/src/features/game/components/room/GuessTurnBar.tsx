import { useEffect, useState } from 'react';
import { Keyboard, NotebookPen } from 'lucide-react';

import type { Translator } from '../../i18n';
import type { Locale } from '../../types';

interface GuessTurnBarProps {
  isMyTurn: boolean;
  isNumberPadOpen: boolean;
  opponentName: string;
  currentGuessInput?: string;
  opponentTypingCount?: number;
  lastOpponentActivityAt?: number;
  opponentIsVisible?: boolean;
  turnStartTime?: number;
  isDeductionOpen?: boolean;
  hasDeductionMarked?: boolean;
  onToggleDeduction?: () => void;
  locale: Locale;
  t: Translator;
  onOpenNumberPad: () => void;
  onCloseNumberPad: () => void;
}

export function GuessTurnBar({
  isMyTurn,
  isNumberPadOpen,
  opponentName,
  currentGuessInput = '',
  opponentTypingCount = 0,
  lastOpponentActivityAt = Date.now(),
  opponentIsVisible = true,
  turnStartTime = Date.now(),
  isDeductionOpen = false,
  hasDeductionMarked = false,
  onToggleDeduction,
  locale,
  t,
  onOpenNumberPad,
  onCloseNumberPad,
}: GuessTurnBarProps) {
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    if (isMyTurn) return;
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [isMyTurn]);

  const elapsedSeconds = Math.max(0, Math.floor((currentTime - turnStartTime) / 1000));
  const inactivitySeconds = Math.max(0, Math.floor((currentTime - lastOpponentActivityAt) / 1000));
  const isOpponentActive = inactivitySeconds < 60;
  const isTyping = opponentTypingCount > 0;
  const hasAnyDigit = currentGuessInput.length > 0;
  const isGuessComplete = currentGuessInput.length === 4;

  // Dynamic status text for waiting player
  let statusText = '';
  if (!opponentIsVisible) {
    statusText =
      locale === 'vi'
        ? `⚠️ ${opponentName} đang tạm chuyển tab...`
        : `⚠️ ${opponentName} temporarily switched tabs...`;
  } else if (!isOpponentActive) {
    statusText =
      locale === 'vi'
        ? `⏳ ${opponentName} đang tạm ngưng thao tác (chờ phản hồi...)`
        : `⏳ ${opponentName} is inactive (waiting for response...)`;
  } else if (isTyping) {
    statusText =
      locale === 'vi'
        ? `${opponentName} đang chọn số`
        : `${opponentName} is choosing numbers`;
  } else if (elapsedSeconds < 10) {
    statusText =
      locale === 'vi'
        ? `Đang chờ ${opponentName} chọn số... ⏱️`
        : `Waiting for ${opponentName} to choose... ⏱️`;
  } else if (elapsedSeconds < 25) {
    statusText =
      locale === 'vi'
        ? `🤔 ${opponentName} đang phân tích các manh mối trước...`
        : `🤔 ${opponentName} is analyzing previous clues...`;
  } else {
    statusText =
      locale === 'vi'
        ? `🧠 ${opponentName} đang cân não tính toán nước đi quyết định...`
        : `🧠 ${opponentName} is calculating their decisive guess...`;
  }
  return (
    <div className="bg-[#0d1017] border border-white/[0.08] p-3 sm:p-3.5 rounded-xl shadow-md shrink-0">
      {isMyTurn ? (
        <div className="min-h-[44px] flex items-center justify-between gap-3">
          {/* Left: Active turn status with emerald radar beacon (no fire emoji) */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.7)] shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-emerald-300 truncate">
                {locale === 'vi' ? 'LƯỢT ĐOÁN CỦA BẠN' : 'YOUR GUESS TURN'}
              </span>
              <span className="text-[10px] text-slate-400 font-mono hidden sm:inline-block">
                • {hasAnyDigit
                  ? (locale === 'vi' ? 'Bấm ô số để sửa hoặc gửi' : 'Click slots to edit or submit')
                  : (locale === 'vi' ? 'Bấm ô số để chọn' : 'Click slots to pick')}
              </span>
            </div>
          </div>

          {/* Right: 4-Digit Slot Button (Primary Trigger) & Deduction Notepad */}
          {!isNumberPadOpen ? (
            <div className="relative shrink-0 flex items-center gap-2 sm:gap-2.5">
              {/* Primary 4-Slot Guess Button with Guidance Callout */}
              <div className="relative">
                {!hasAnyDigit && (
                  <div
                    aria-hidden="true"
                    className="absolute bottom-full right-0 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto mb-2 z-20 pointer-events-none select-none flex flex-col items-end sm:items-center"
                  >
                    <div className="bg-[#121622] border border-violet-500/50 text-violet-200 text-[10px] font-mono font-bold px-2.5 py-1 rounded-md shadow-lg shadow-black/60 whitespace-nowrap flex items-center gap-1.5 animate-bounce">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-ping" />
                      <span>
                        {locale === 'vi' ? 'Bấm vào để chọn số đoán' : 'Click to select guess'}
                      </span>
                    </div>
                    <div className="w-0 h-0 border-x-[5px] border-x-transparent border-t-[5px] border-t-violet-500/40 mr-8 sm:mr-0 -mt-[1px]" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={onOpenNumberPad}
                  aria-label={
                    hasAnyDigit
                      ? (locale === 'vi'
                          ? `Số đang chọn ${currentGuessInput}, bấm để sửa hoặc gửi`
                          : `Selected guess ${currentGuessInput}, click to edit or submit`)
                      : (locale === 'vi' ? 'Bấm vào để chọn số đoán' : 'Click to select guess')
                  }
                  title={
                    hasAnyDigit
                      ? (locale === 'vi' ? 'Bấm để chỉnh sửa hoặc gửi dự đoán' : 'Click to edit or submit guess')
                      : (locale === 'vi' ? 'Bấm vào để chọn số đoán' : 'Click to select guess')
                  }
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl border transition-all duration-150 cursor-pointer active:translate-y-0.5 shrink-0 ${
                    isGuessComplete
                      ? 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-400/75 shadow-[0_0_20px_rgba(16,185,129,0.45)] ring-2 ring-emerald-400/35'
                      : hasAnyDigit
                        ? 'bg-violet-600/25 hover:bg-violet-600/35 border-violet-400/75 shadow-[0_0_20px_rgba(139,92,246,0.5)] ring-2 ring-violet-400/40'
                        : 'bg-violet-600/20 hover:bg-violet-600/30 border-violet-400/65 shadow-[0_0_20px_rgba(139,92,246,0.5)] ring-2 ring-violet-400/40 animate-pulse'
                  }`}
                >
                  <Keyboard
                    size={15}
                    className={`shrink-0 ${
                      isGuessComplete ? 'text-emerald-300' : 'text-violet-300'
                    }`}
                  />
                  <div className="flex items-center gap-1 sm:gap-1.5">
                    {[0, 1, 2, 3].map((idx) => {
                      const digit = currentGuessInput[idx];
                      const isNextSlot = !digit && idx === currentGuessInput.length;
                      return (
                        <span
                          key={idx}
                          className={`w-6 h-7 sm:w-8 sm:h-9 rounded-lg flex items-center justify-center font-mono text-sm sm:text-base font-black border transition-all ${
                            digit
                              ? isGuessComplete
                                ? 'bg-emerald-500 border-emerald-200/80 text-white shadow-[0_0_10px_rgba(16,185,129,0.55)]'
                                : 'bg-violet-600 border-violet-300/80 text-white shadow-[0_0_10px_rgba(139,92,246,0.55)]'
                              : isNextSlot
                                ? 'bg-[#0d1017] border-violet-400/75 text-violet-300'
                                : 'bg-[#090a0f]/90 border-white/[0.12] text-slate-500'
                          }`}
                        >
                          {digit || '·'}
                        </span>
                      );
                    })}
                  </div>
                </button>
              </div>

              {/* Deduction Notepad Button (right next to Guess button) */}
              {onToggleDeduction && (
                <button
                  type="button"
                  onClick={onToggleDeduction}
                  title={locale === 'vi' ? 'Sổ tay gạch số suy luận' : 'Deduction notepad'}
                  className={`relative px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-lg border font-mono font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                    isDeductionOpen
                      ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.3)] ring-1 ring-amber-400/40'
                      : 'bg-[#121622] hover:bg-[#181d2c] border-white/[0.1] hover:border-amber-400/40 text-slate-200 hover:text-white shadow-sm'
                  }`}
                >
                  <NotebookPen size={15} className={isDeductionOpen ? 'text-amber-300' : 'text-amber-400'} />
                  <span className="hidden sm:inline">
                    {locale === 'vi' ? 'Ghi chú' : 'Notes'}
                  </span>
                  {hasDeductionMarked && !isDeductionOpen && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 absolute -top-1 -right-1 shadow-sm ring-2 ring-[#0d1017]" />
                  )}
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-[10px] sm:text-xs text-violet-300 font-mono font-semibold shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-pulse" />
                <span>{locale === 'vi' ? 'Đang mở' : 'Active'}</span>
                <button
                  onClick={onCloseNumberPad}
                  className="underline text-slate-400 hover:text-white transition ml-1 cursor-pointer"
                >
                  {locale === 'vi' ? 'Đóng' : 'Close'}
                </button>
              </div>

              {onToggleDeduction && (
                <button
                  type="button"
                  onClick={onToggleDeduction}
                  title={locale === 'vi' ? 'Sổ tay gạch số suy luận' : 'Deduction notepad'}
                  className={`relative p-2 sm:px-3 sm:py-1.5 rounded-lg border font-mono font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                    isDeductionOpen
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 shadow-sm'
                      : 'bg-[#121622] hover:bg-[#181d2c] border-white/[0.1] text-slate-300 hover:text-white'
                  }`}
                >
                  <NotebookPen size={14} className="text-amber-400" />
                  <span className="hidden sm:inline">
                    {locale === 'vi' ? 'Ghi chú' : 'Notes'}
                  </span>
                  {hasDeductionMarked && !isDeductionOpen && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 absolute -top-1 -right-1 shadow-sm ring-2 ring-[#0d1017]" />
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="min-h-[44px] flex items-center justify-between gap-3">
          {/* Left: Status beacon & dynamic message */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 transition-colors ${
                !isOpponentActive || !opponentIsVisible
                  ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)] animate-pulse'
                  : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)] animate-pulse'
              }`}
              title={
                !isOpponentActive || !opponentIsVisible
                  ? (locale === 'vi' ? 'Tạm ngưng thao tác > 60s' : 'Inactive > 60s')
                  : (locale === 'vi' ? 'Đang hoạt động & suy nghĩ' : 'Active & thinking')
              }
            />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs sm:text-sm font-mono font-medium text-slate-300 truncate">
                {statusText}
              </span>
              {isTyping && (
                <span className="inline-flex gap-0.5 items-center shrink-0">
                  <span
                    className="w-1 h-1 rounded-full bg-violet-400 animate-bounce"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="w-1 h-1 rounded-full bg-violet-400 animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-1 h-1 rounded-full bg-violet-400 animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </span>
              )}
            </div>
          </div>

          {/* Right: Secret 4-digit slots if typing, or active spinner + Deduction Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {isTyping ? (
              <div className="flex items-center gap-1" title={locale === 'vi' ? 'Đối thủ đang chọn số' : 'Opponent is entering digits'}>
                {[0, 1, 2, 3].map((idx) => {
                  const isFilled = idx < opponentTypingCount;
                  return (
                    <div
                      key={idx}
                      className={`w-5 h-6 sm:w-6 sm:h-7 rounded flex items-center justify-center font-mono text-[11px] sm:text-xs font-bold transition-all duration-200 border ${
                        isFilled
                          ? 'bg-violet-600/30 border-violet-400 text-violet-200 shadow-[0_0_10px_rgba(139,92,246,0.5)] scale-105'
                          : 'bg-[#090a0f] border-white/[0.08] text-slate-600'
                      }`}
                    >
                      {isFilled ? '✦' : '·'}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {/* Deduction Notepad Toggle in Opponent Turn */}
            {onToggleDeduction && (
              <button
                type="button"
                onClick={onToggleDeduction}
                title={locale === 'vi' ? 'Mở sổ tay suy luận' : 'Open deduction notepad'}
                className={`relative px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg border font-mono font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ml-1 ${
                  isDeductionOpen
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)] ring-1 ring-amber-400/40'
                    : 'bg-[#121622] hover:bg-[#181d2c] border-white/[0.1] hover:border-amber-400/40 text-slate-300 hover:text-white'
                }`}
              >
                <NotebookPen size={14} className={isDeductionOpen ? 'text-amber-300' : 'text-amber-400'} />
                <span className="hidden sm:inline">
                  {locale === 'vi' ? 'Ghi chú' : 'Notes'}
                </span>
                {hasDeductionMarked && !isDeductionOpen && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 absolute -top-1 -right-1 shadow-sm ring-2 ring-[#0d1017]" />
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
