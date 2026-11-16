'use client';

import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import { Calendar, Sparkles } from 'lucide-react';

import type { Translator } from '../../i18n';
import { sound, triggerHaptic } from '../../sound';
import type { Locale } from '../../types';

interface DailyChallengeFloatingBubbleProps {
  onOpen: () => void;
  locale: Locale;
  t: Translator;
}

const SAFE_EDGE_PX = 12;
const COLLAPSED_ICON_SIZE = 48;

function clamp(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function getViewportBounds() {
  if (typeof window === 'undefined') {
    return { width: 1024, height: 768, headerBottom: 64 };
  }
  const width = document.documentElement.clientWidth || window.innerWidth;
  const height = document.documentElement.clientHeight || window.innerHeight;
  const headerEl = document.querySelector('header');
  const measuredHeaderBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 0;
  const fallbackHeaderBottom = width >= 640 ? 61 : 53;
  return {
    width,
    height,
    headerBottom: measuredHeaderBottom > 0 ? measuredHeaderBottom : fallbackHeaderBottom,
  };
}

export function DailyChallengeFloatingBubble({
  onOpen,
  locale,
  t,
}: DailyChallengeFloatingBubbleProps) {
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const hasUserMovedRef = useRef(false);

  const [viewport, setViewport] = useState(getViewportBounds);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [bubbleSize, setBubbleSize] = useState(() => {
    const initialViewport = getViewportBounds();
    return initialViewport.width >= 640
      ? { width: 256, height: 64 }
      : { width: 120, height: 56 };
  });

  const homeOffset = viewport.width >= 640 ? 32 : 20;
  const activeWidth = isCollapsed ? COLLAPSED_ICON_SIZE : bubbleSize.width;
  const activeHeight = isCollapsed ? COLLAPSED_ICON_SIZE : bubbleSize.height;

  const minX = SAFE_EDGE_PX;
  const maxX = Math.max(SAFE_EDGE_PX, viewport.width - activeWidth - SAFE_EDGE_PX);
  const minY = Math.max(SAFE_EDGE_PX, viewport.headerBottom + SAFE_EDGE_PX);
  const maxY = Math.max(minY, viewport.height - activeHeight - SAFE_EDGE_PX);

  const homeX = clamp(viewport.width - activeWidth - homeOffset, minX, maxX);
  const homeY = clamp(viewport.height - activeHeight - homeOffset, minY, maxY);

  const x = useMotionValue(homeX);
  const y = useMotionValue(homeY);

  // Measure rendered size so drag constraints always match actual capsule/icon bounds
  useEffect(() => {
    const el = bubbleRef.current;
    if (!el) return;

    const updateSize = () => {
      if (isCollapsed) return;
      const nextWidth = el.offsetWidth;
      const nextHeight = el.offsetHeight;
      if (nextWidth <= 0 || nextHeight <= 0) return;
      setBubbleSize((prev) => {
        if (
          Math.abs(prev.width - nextWidth) < 1 &&
          Math.abs(prev.height - nextHeight) < 1
        ) {
          return prev;
        }
        return { width: nextWidth, height: nextHeight };
      });
    };

    updateSize();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isCollapsed, locale]);

  // Track viewport resize / orientation / header height changes and clamp position inside safe area
  useEffect(() => {
    const handleResize = () => {
      setViewport(getViewportBounds());
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    const headerEl = document.querySelector('header');
    let headerObserver: ResizeObserver | null = null;
    if (headerEl && typeof ResizeObserver !== 'undefined') {
      headerObserver = new ResizeObserver(handleResize);
      headerObserver.observe(headerEl);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      headerObserver?.disconnect();
    };
  }, []);

  // Keep bubble synced to home corner before user moves it, or strictly clamped within bounds after
  useEffect(() => {
    if (isDraggingRef.current) return;
    if (!hasUserMovedRef.current && !isCollapsed) {
      x.set(homeX);
      y.set(homeY);
    } else {
      x.set(clamp(x.get(), minX, maxX));
      y.set(clamp(y.get(), minY, maxY));
    }
  }, [homeX, homeY, minX, maxX, minY, maxY, isCollapsed, x, y]);

  const handleClick = () => {
    if (isDraggingRef.current) return;
    sound.playClick();
    triggerHaptic(25);
    onOpen();
  };

  return (
    <motion.div
      ref={bubbleRef}
      style={{ x, y }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      drag
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={{ left: minX, right: maxX, top: minY, bottom: maxY }}
      onDragStart={() => {
        isDraggingRef.current = true;
      }}
      onDrag={() => {
        // Hard clamp during active drag so no edge can overshoot the viewport
        const clampedX = clamp(x.get(), minX, maxX);
        const clampedY = clamp(y.get(), minY, maxY);
        if (x.get() !== clampedX) x.set(clampedX);
        if (y.get() !== clampedY) y.set(clampedY);
      }}
      onDragEnd={(_, info) => {
        hasUserMovedRef.current = true;
        const currentX = clamp(x.get(), minX, maxX);
        const currentY = clamp(y.get(), minY, maxY);

        if (!isCollapsed) {
          const centerX = currentX + bubbleSize.width / 2;
          const centerY = currentY + bubbleSize.height / 2;
          const homeCenterX = homeX + bubbleSize.width / 2;
          const homeCenterY = homeY + bubbleSize.height / 2;

          const movedOverHalfBubble =
            Math.abs(centerX - homeCenterX) > bubbleSize.width / 2 ||
            Math.abs(centerY - homeCenterY) > bubbleSize.height / 2;
          const pushedPastEdgeHalf =
            Math.abs(info.offset.x) > bubbleSize.width / 2 ||
            Math.abs(info.offset.y) > bubbleSize.height / 2 ||
            info.offset.x > 24 ||
            info.offset.y > 24;
          const crossedHalfScreen =
            centerX < viewport.width / 2 || centerY < (minY + viewport.height) / 2;

          if (movedOverHalfBubble || pushedPastEdgeHalf || crossedHalfScreen) {
            const collapsedMaxX = Math.max(
              SAFE_EDGE_PX,
              viewport.width - COLLAPSED_ICON_SIZE - SAFE_EDGE_PX,
            );
            const collapsedMaxY = Math.max(
              minY,
              viewport.height - COLLAPSED_ICON_SIZE - SAFE_EDGE_PX,
            );
            const targetX = clamp(
              centerX - COLLAPSED_ICON_SIZE / 2,
              SAFE_EDGE_PX,
              collapsedMaxX,
            );
            const targetY = clamp(
              centerY - COLLAPSED_ICON_SIZE / 2,
              minY,
              collapsedMaxY,
            );
            setIsCollapsed(true);
            animate(x, targetX, { type: 'spring', stiffness: 420, damping: 32 });
            animate(y, targetY, { type: 'spring', stiffness: 420, damping: 32 });
          } else {
            x.set(currentX);
            y.set(currentY);
          }
        } else {
          x.set(currentX);
          y.set(currentY);
        }

        setTimeout(() => {
          isDraggingRef.current = false;
        }, 150);
      }}
      onClick={handleClick}
      aria-label={t('dailyChallenge')}
      title={t('dailyChallenge')}
      className="fixed top-0 left-0 z-40 select-none cursor-grab active:cursor-grabbing touch-none"
    >
      {isCollapsed ? (
        <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-amber-600 via-amber-500 to-orange-500 text-white border border-amber-300/60 shadow-[0_6px_22px_rgba(245,158,11,0.55)] hover:shadow-[0_8px_28px_rgba(245,158,11,0.75)] transition-shadow duration-200">
          <div className="absolute inset-0 rounded-full bg-amber-500/25 blur-md pointer-events-none animate-pulse" />
          <Calendar size={20} className="relative drop-shadow-sm text-amber-50" />
          <span
            className="absolute top-1.5 right-1.5 text-amber-100 animate-spin"
            style={{ animationDuration: '6s' }}
          >
            <Sparkles size={10} />
          </span>
        </div>
      ) : (
        <>
          {/* Outer Glow Halo */}
          <div className="absolute inset-0 rounded-full sm:rounded-2xl bg-amber-500/25 blur-lg pointer-events-none animate-pulse" />

          {/* Interactive Capsule Button */}
          <div className="relative group flex items-center gap-2.5 p-2 sm:px-4 sm:py-3 rounded-full sm:rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500 text-white border border-amber-300/40 shadow-[0_6px_25px_rgba(245,158,11,0.45)] hover:shadow-[0_8px_32px_rgba(245,158,11,0.65)] transition-all duration-300">
            {/* Icon & Sparkle */}
            <div className="relative flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-white/20 border border-white/30 text-amber-100 shrink-0 shadow-inner">
              <Calendar size={18} className="drop-shadow-sm" />
              <span
                className="absolute -top-1 -right-1 text-amber-200 animate-spin"
                style={{ animationDuration: '6s' }}
              >
                <Sparkles size={11} />
              </span>
            </div>

            {/* Text Details (Hidden on ultra-narrow mobile, shown on sm+) */}
            <div className="hidden sm:flex flex-col text-left pr-1">
              <div className="flex items-center gap-1.5 leading-tight">
                <span className="font-mono font-bold text-xs sm:text-sm tracking-tight text-white drop-shadow-sm">
                  {t('dailyChallenge')}
                </span>
              </div>
              <span className="text-[10px] text-amber-100/90 font-sans leading-tight">
                {locale === 'vi' ? '1 mã số • 8 lượt' : '1 code daily • 8 tries'}
              </span>
            </div>

            {/* Reward Pill Badge */}
            <div className="px-2 py-0.5 rounded-full bg-[#0d1017]/80 border border-amber-300/50 text-amber-300 font-mono font-black text-[10px] tracking-wide shrink-0 shadow-sm flex items-center gap-1">
              <span>+50</span>
              <span className="text-[9px] text-amber-400/80">XP</span>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
