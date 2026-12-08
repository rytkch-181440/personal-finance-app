"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { Walk1Icon } from "./Walk1Icon";
import { Walk2Icon } from "./Walk2Icon";
import { Walk3Icon } from "./Walk3Icon";
import { Walk4Icon } from "./Walk4Icon";
import { Idle1Icon } from "./Idle1Icon";
import { IdleBlinkIcon } from "./IdleBlinkIcon";
import { HappyIcon } from "./HappyIcon";

type UmaneyFrameKey =
  | "walk_1"
  | "walk_2"
  | "walk_3"
  | "walk_4"
  | "idle_1"
  | "idle_2"
  | "happy";

type UmaneyIconProps = { className?: string };

const FRAME_ICONS: Record<UmaneyFrameKey, ComponentType<UmaneyIconProps>> = {
  walk_1: Walk1Icon,
  walk_2: Walk2Icon,
  walk_3: Walk3Icon,
  walk_4: Walk4Icon,
  idle_1: Idle1Icon,
  idle_2: IdleBlinkIcon,
  happy: HappyIcon,
};

const SPEECH_MESSAGES = [
  "今月のやりくり、いい感じだね！",
  "コツコツ記録してえらいっ！",
  "おつかれさま〜！",
  "ムダ遣いチェック完了！",
  "貯金箱が重くなってきたよ",
  "きょうもトコトコ巡回中〜",
];

type WalkerAction = "WALK_RIGHT" | "WALK_LEFT" | "IDLE" | "HAPPY";

const SPRITE_SIZE = 84;
const SPEED_PX_PER_SEC = 65;
const FRAME_INTERVAL_MS = 140;
const EDGE_PADDING = 12;

function useUmaneyWalker(stageWidth: number) {
  const maxX = Math.max(EDGE_PADDING, stageWidth - SPRITE_SIZE - EDGE_PADDING);

  const [action, setAction] = useState<WalkerAction>("WALK_RIGHT");
  const [x, setX] = useState(40);
  const [walkStep, setWalkStep] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [speech, setSpeech] = useState("");

  const stateRef = useRef({
    action,
    x,
    maxX,
    targetX: null as number | null,
  });

  useEffect(() => {
    stateRef.current.action = action;
    stateRef.current.maxX = maxX;
  }, [action, maxX]);

  // ステージ幅縮小時にキャラが画面外に出ないよう補正
  useEffect(() => {
    setX((prev) => {
      const clamped = Math.min(Math.max(prev, EDGE_PADDING), maxX);
      stateRef.current.x = clamped;
      return clamped;
    });
  }, [maxX]);

  // ① X座標の滑らかな更新（requestAnimationFrame）
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const cur = stateRef.current;
      if (cur.action === "WALK_RIGHT" || cur.action === "WALK_LEFT") {
        const dir = cur.action === "WALK_RIGHT" ? 1 : -1;
        let nextX = cur.x + dir * SPEED_PX_PER_SEC * dt;

        if (cur.targetX !== null) {
          if ((dir === 1 && nextX >= cur.targetX) || (dir === -1 && nextX <= cur.targetX)) {
            nextX = cur.targetX;
            cur.targetX = null;
            setAction("IDLE");
          }
        }

        if (nextX >= cur.maxX) {
          nextX = cur.maxX;
          cur.targetX = null;
          setAction("WALK_LEFT");
        } else if (nextX <= EDGE_PADDING) {
          nextX = EDGE_PADDING;
          cur.targetX = null;
          setAction("WALK_RIGHT");
        }

        cur.x = nextX;
        setX(nextX);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // ② 歩行4コマの切り替えタイマー
  useEffect(() => {
    if (action !== "WALK_RIGHT" && action !== "WALK_LEFT") return;

    const timer = setInterval(() => {
      setWalkStep((prev) => (prev + 1) % 4);
    }, FRAME_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [action]);

  // ③ 自律的な行動切り替え（歩く ⇔ 立ち止まってキョロキョロ）
  useEffect(() => {
    if (action === "HAPPY") return;

    const duration =
      action === "IDLE"
        ? 2200 + Math.random() * 2500
        : 3500 + Math.random() * 4500;

    const timer = setTimeout(() => {
      if (stateRef.current.targetX !== null) return;

      if (action === "IDLE") {
        const curX = stateRef.current.x;
        const curMax = stateRef.current.maxX;
        if (curX < curMax * 0.2) {
          setAction("WALK_RIGHT");
        } else if (curX > curMax * 0.8) {
          setAction("WALK_LEFT");
        } else {
          setAction(Math.random() < 0.5 ? "WALK_RIGHT" : "WALK_LEFT");
        }
      } else {
        if (Math.random() < 0.7) {
          setAction("IDLE");
        } else {
          setAction(action === "WALK_RIGHT" ? "WALK_LEFT" : "WALK_RIGHT");
        }
      }
    }, duration);

    return () => clearTimeout(timer);
  }, [action]);

  // ④ 待機中の自然なまばたき演出
  useEffect(() => {
    if (action !== "IDLE") return;

    let blinkTimeout: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = setTimeout(() => setIsBlinking(false), 160);
    }, 2400);

    return () => {
      clearInterval(interval);
      clearTimeout(blinkTimeout);
    };
  }, [action]);

  // タップ時：ピョンと跳ねて吹き出しを出す
  const triggerHappy = useCallback((customMessage?: string) => {
    stateRef.current.targetX = null;
    setAction("HAPPY");
    setSpeech(
      customMessage || SPEECH_MESSAGES[Math.floor(Math.random() * SPEECH_MESSAGES.length)]
    );

    setTimeout(() => {
      setAction((prev) => (prev === "HAPPY" ? "IDLE" : prev));
    }, 1100);

    setTimeout(() => setSpeech(""), 2800);
  }, []);

  // 現在表示すべきフレームキーを決定
  let currentFrameKey: UmaneyFrameKey = "idle_1";
  if (action === "WALK_RIGHT" || action === "WALK_LEFT") {
    currentFrameKey = `walk_${walkStep + 1}` as UmaneyFrameKey;
  } else if (action === "HAPPY") {
    currentFrameKey = "happy";
  } else if (isBlinking && action === "IDLE") {
    currentFrameKey = "idle_2";
  }

  return {
    x,
    action,
    currentFrameKey,
    facingLeft: action === "WALK_LEFT",
    speech,
    triggerHappy,
  };
}

/**
 * 画面全体を歩き回るUmaneyキャラクターのオーバーレイ。
 * 画面下部を左右に往復し、タップでジャンプ＋吹き出しを表示する。
 */
export function UmaneyWalker() {
  const [stageWidth, setStageWidth] = useState(0);

  useEffect(() => {
    const updateWidth = () => setStageWidth(window.innerWidth);
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const walker = useUmaneyWalker(stageWidth);
  const FrameIcon = FRAME_ICONS[walker.currentFrameKey];

  if (stageWidth === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-32 select-none"
    >
      {/* 地面ライン */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-border/60" />

      {/* キャラクター本体（タップでジャンプ） */}
      <div
        role="presentation"
        onClick={() => walker.triggerHappy()}
        style={{
          position: "absolute",
          bottom: 8,
          left: 0,
          width: SPRITE_SIZE,
          height: SPRITE_SIZE,
          transform: `translate3d(${walker.x}px, 0, 0)`,
          willChange: "transform",
        }}
        className="pointer-events-auto cursor-pointer"
        title="クリックでジャンプ！"
      >
        {/* 吹き出し */}
        {walker.speech && (
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 animate-[umaney-pop_0.2s_ease-out] whitespace-nowrap rounded-2xl border-2 border-[#2E2E30] bg-white px-3 py-1.5 text-xs font-bold text-[#33302E] shadow-md">
            {walker.speech}
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#2E2E30] bg-white" />
          </div>
        )}

        {/* 左向き時は scaleX(-1) で水平反転 */}
        <div
          className="h-full w-full"
          style={{
            transform: walker.facingLeft ? "scaleX(-1)" : "scaleX(1)",
            transition: "transform 0.08s ease-out",
          }}
        >
          <FrameIcon className="h-full w-full" />
        </div>
      </div>
    </div>
  );
}
