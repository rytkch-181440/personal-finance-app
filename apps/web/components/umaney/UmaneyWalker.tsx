"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { WalkSide1Icon } from "./WalkSide1Icon";
import { WalkSide2Icon } from "./WalkSide2Icon";
import { WalkSide3Icon } from "./WalkSide3Icon";
import { WalkSide4Icon } from "./WalkSide4Icon";
import { WalkDown1Icon } from "./WalkDown1Icon";
import { WalkDown2Icon } from "./WalkDown2Icon";
import { WalkDown3Icon } from "./WalkDown3Icon";
import { WalkDown4Icon } from "./WalkDown4Icon";
import { WalkUp1Icon } from "./WalkUp1Icon";
import { WalkUp2Icon } from "./WalkUp2Icon";
import { WalkUp3Icon } from "./WalkUp3Icon";
import { WalkUp4Icon } from "./WalkUp4Icon";
import { Idle1Icon } from "./Idle1Icon";
import { IdleBlinkIcon } from "./IdleBlinkIcon";
import { HappyIcon } from "./HappyIcon";

type UmaneyFrameKey =
  | "walk_1"
  | "walk_2"
  | "walk_3"
  | "walk_4"
  | "walk_down_1"
  | "walk_down_2"
  | "walk_down_3"
  | "walk_down_4"
  | "walk_up_1"
  | "walk_up_2"
  | "walk_up_3"
  | "walk_up_4"
  | "idle_1"
  | "idle_2"
  | "happy";

type UmaneyIconProps = { className?: string };

const FRAME_ICONS: Record<UmaneyFrameKey, ComponentType<UmaneyIconProps>> = {
  walk_1: WalkSide1Icon,
  walk_2: WalkSide2Icon,
  walk_3: WalkSide3Icon,
  walk_4: WalkSide4Icon,
  walk_down_1: WalkDown1Icon,
  walk_down_2: WalkDown2Icon,
  walk_down_3: WalkDown3Icon,
  walk_down_4: WalkDown4Icon,
  walk_up_1: WalkUp1Icon,
  walk_up_2: WalkUp2Icon,
  walk_up_3: WalkUp3Icon,
  walk_up_4: WalkUp4Icon,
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

type WalkerAction =
  | "WALK_RIGHT"
  | "WALK_LEFT"
  | "WALK_UP"
  | "WALK_DOWN"
  | "IDLE"
  | "HAPPY";

function isWalking(action: WalkerAction) {
  return (
    action === "WALK_RIGHT" ||
    action === "WALK_LEFT" ||
    action === "WALK_UP" ||
    action === "WALK_DOWN"
  );
}

const SPRITE_SIZE = 84;
const SPEED_PX_PER_SEC = 65;
const FRAME_INTERVAL_MS = 140;
const EDGE_PADDING = 12;

function useUmaneyWalker(stageWidth: number, stageHeight: number) {
  const maxX = Math.max(EDGE_PADDING, stageWidth - SPRITE_SIZE - EDGE_PADDING);
  const maxY = Math.max(EDGE_PADDING, stageHeight - SPRITE_SIZE - EDGE_PADDING);

  const [action, setAction] = useState<WalkerAction>("WALK_RIGHT");
  const [pos, setPos] = useState({ x: 40, y: 240 });
  const [walkStep, setWalkStep] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [speech, setSpeech] = useState("");

  const stateRef = useRef({
    action,
    x: 40,
    y: 240,
    maxX,
    maxY,
  });

  useEffect(() => {
    stateRef.current.action = action;
    stateRef.current.maxX = maxX;
    stateRef.current.maxY = maxY;
  }, [action, maxX, maxY]);

  // ステージサイズ変更時にキャラが画面外に出ないよう補正
  useEffect(() => {
    setPos((prev) => {
      const clampedX = Math.min(Math.max(prev.x, EDGE_PADDING), maxX);
      const clampedY = Math.min(Math.max(prev.y, EDGE_PADDING), maxY);
      stateRef.current.x = clampedX;
      stateRef.current.y = clampedY;
      return { x: clampedX, y: clampedY };
    });
  }, [maxX, maxY]);

  // ① X・Y座標の滑らかな2D更新（requestAnimationFrame）
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const cur = stateRef.current;
      if (isWalking(cur.action)) {
        let nextX = cur.x;
        let nextY = cur.y;

        if (cur.action === "WALK_RIGHT") nextX += SPEED_PX_PER_SEC * dt;
        if (cur.action === "WALK_LEFT") nextX -= SPEED_PX_PER_SEC * dt;
        if (cur.action === "WALK_DOWN") nextY += SPEED_PX_PER_SEC * dt;
        if (cur.action === "WALK_UP") nextY -= SPEED_PX_PER_SEC * dt;

        // 上下左右の端で折り返し
        if (nextX >= cur.maxX) {
          nextX = cur.maxX;
          setAction("WALK_LEFT");
        } else if (nextX <= EDGE_PADDING) {
          nextX = EDGE_PADDING;
          setAction("WALK_RIGHT");
        }
        if (nextY >= cur.maxY) {
          nextY = cur.maxY;
          setAction("WALK_UP");
        } else if (nextY <= EDGE_PADDING) {
          nextY = EDGE_PADDING;
          setAction("WALK_DOWN");
        }

        cur.x = nextX;
        cur.y = nextY;
        setPos({ x: nextX, y: nextY });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // ② 歩行4コマの切り替えタイマー
  useEffect(() => {
    if (!isWalking(action)) return;

    const timer = setInterval(() => {
      setWalkStep((prev) => (prev + 1) % 4);
    }, FRAME_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [action]);

  // ③ 自律的な行動切り替え（上下左右に歩く ⇔ 立ち止まってキョロキョロ）
  useEffect(() => {
    if (action === "HAPPY") return;

    const duration =
      action === "IDLE" ? 2000 + Math.random() * 2200 : 2800 + Math.random() * 3600;

    const timer = setTimeout(() => {
      const { x, y, maxX: mx, maxY: my } = stateRef.current;
      const candidates: WalkerAction[] = [];
      if (x < mx * 0.85) candidates.push("WALK_RIGHT");
      if (x > mx * 0.15) candidates.push("WALK_LEFT");
      if (y < my * 0.85) candidates.push("WALK_DOWN");
      if (y > my * 0.15) candidates.push("WALK_UP");
      const nextDirection =
        candidates.length > 0
          ? candidates[Math.floor(Math.random() * candidates.length)]
          : "WALK_RIGHT";

      if (action === "IDLE") {
        setAction(nextDirection);
      } else if (Math.random() < 0.55) {
        setAction("IDLE");
      } else {
        setAction(nextDirection);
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
  } else if (action === "WALK_DOWN") {
    currentFrameKey = `walk_down_${walkStep + 1}` as UmaneyFrameKey;
  } else if (action === "WALK_UP") {
    currentFrameKey = `walk_up_${walkStep + 1}` as UmaneyFrameKey;
  } else if (action === "HAPPY") {
    currentFrameKey = "happy";
  } else if (isBlinking && action === "IDLE") {
    currentFrameKey = "idle_2";
  }

  return {
    x: pos.x,
    y: pos.y,
    action,
    currentFrameKey,
    facingLeft: action === "WALK_LEFT",
    speech,
    triggerHappy,
  };
}

/**
 * 画面全体を上下左右に歩き回るUmaneyキャラクターのオーバーレイ。
 * タップでジャンプ＋吹き出しを表示する。
 */
export function UmaneyWalker() {
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateSize = () =>
      setStageSize({ width: window.innerWidth, height: window.innerHeight });
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const walker = useUmaneyWalker(stageSize.width, stageSize.height);
  const FrameIcon = FRAME_ICONS[walker.currentFrameKey];

  if (stageSize.width === 0) return null;

  // 画面上端付近では吹き出しを下に表示して見切れを防止
  const showBubbleBelow = walker.y < 56;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 select-none"
    >
      {/* キャラクター本体（タップでジャンプ） */}
      <div
        role="presentation"
        onClick={() => walker.triggerHappy()}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: SPRITE_SIZE,
          height: SPRITE_SIZE,
          transform: `translate3d(${walker.x}px, ${walker.y}px, 0)`,
          willChange: "transform",
        }}
        className="pointer-events-auto cursor-pointer"
        title="クリックでジャンプ！"
      >
        {/* 吹き出し */}
        {walker.speech && (
          <div
            className={`absolute left-1/2 -translate-x-1/2 animate-[umaney-pop_0.2s_ease-out] whitespace-nowrap rounded-2xl border-2 border-[#2E2E30] bg-white px-3 py-1.5 text-xs font-bold text-[#33302E] shadow-md ${
              showBubbleBelow ? "-bottom-12" : "-top-12"
            }`}
          >
            {walker.speech}
            <span
              className={`absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-[#2E2E30] bg-white ${
                showBubbleBelow
                  ? "-top-1.5 border-l-2 border-t-2"
                  : "-bottom-1.5 border-b-2 border-r-2"
              }`}
            />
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
