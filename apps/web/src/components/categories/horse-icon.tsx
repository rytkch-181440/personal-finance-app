import { splitProps, type Component } from "solid-js";
import type { LucideProps } from "lucide-solid";

/**
 * lucide に馬のアイコンが存在しないため、Lucide と同じ
 * スタイル（24x24 / stroke=currentColor / stroke-width=2 / round）で自作したアイコン。
 * 左向きの馬の横顔。
 */
export const HorseIcon: Component<LucideProps> = (props) => {
  const [local, rest] = splitProps(props, ["size"]);
  const size = () => local.size ?? 24;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size()}
      height={size()}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      {...rest}
    >
      {/* 頭・首のシルエット */}
      <path d="M11.8 3.2C10.8 3.6 10 4.2 9.4 5.2L8.2 0.9 8.6 5.6C7.8 7.2 7 8.8 6.2 10c-.8 1.2-1.4 2.4-1.6 3.6-.2 1.3.4 2.6 1.5 3.4 1 .8 2.4 1 3.5.6.6-.2 1.1-.7 1.5-1.3.7 1.2 1.8 2.1 3.1 2.5 1.5.5 3.2.2 4.5-.8 1.9-1.5 3-3.7 3.4-6 .2-1 .1-2.1-.4-3-.7-1.4-1.9-2.4-3.3-2.9-1.1-.4-2.3-.5-3.4-.2-.5-.9-1.3-1.7-2.3-2.2-.7-.3-1.5-.4-2.2-.4Z" />
      {/* 耳の内側 */}
      <path d="M9.3 5 8.5 1.8" />
      {/* 目 */}
      <circle cx="7.4" cy="9.6" r="0.5" fill="currentColor" stroke="none" />
      {/* 鼻の穴 */}
      <path d="M4.6 12.6q0.5-0.1 0.7 0.3" />
      {/* 口 */}
      <path d="M5 14.4q1 0.7 2.3 0.5" />
      {/* たてがみ */}
      <path d="M14 5.5 15.5 7 14.8 9 16.2 11 15.5 13 17 15 16.3 17 17.8 19" />
    </svg>
  );
};
