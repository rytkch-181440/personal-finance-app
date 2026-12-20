type WalkUp3IconProps = {
  class?: string;
};

export const WalkUp3Icon = (props: WalkUp3IconProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      class={props.class}
      aria-hidden="true"
    >
      {/* 足元の影 */}
      <ellipse cx="100" cy="191" rx="39" ry="6" fill="#2E2E30" opacity="0.14" />

      <g
        transform="translate(0, -4) rotate(-2.5 100 120)"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        {/* 左足 */}
        <g transform="translate(0, 2)">
          <path
            d="M 68 164 L 68 184 C 68 191, 90 191, 90 184 L 90 164 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>
        {/* 右足 */}
        <g transform="translate(0, -9)">
          <path
            d="M 110 164 L 110 184 C 110 191, 132 191, 132 184 L 132 164 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>

        {/* 左手（振り） */}
        <g transform="rotate(-14 44 114)">
          <path
            d="M 44 108 C 31 116, 22 128, 24 138 C 27 146, 39 144, 46 132 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>
        {/* 右手（振り） */}
        <g transform="rotate(14 156 114)">
          <path
            d="M 156 108 C 169 116, 178 128, 176 138 C 173 146, 161 144, 154 132 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>

        {/* 左耳（後ろ姿なので裏側） */}
        <path
          d="M 65 60 C 52 50, 52 34, 60 28 C 69 32, 76 44, 76 56 Z"
          fill="#36383C"
          stroke="#2E2E30"
          stroke-width="5.5"
        />
        {/* 右耳（後ろ姿なので裏側） */}
        <path
          d="M 135 60 C 148 50, 148 34, 140 28 C 131 32, 124 44, 124 56 Z"
          fill="#36383C"
          stroke="#2E2E30"
          stroke-width="5.5"
        />

        {/* 体（後ろ姿） */}
        <path
          d="M 100 48 C 128 48, 152 68, 160 104 C 165 132, 154 166, 134 176 C 120 182, 80 182, 66 176 C 46 166, 35 132, 40 104 C 48 68, 72 48, 100 48 Z"
          fill="#3D3F43"
          stroke="#2E2E30"
          stroke-width="5.5"
        />

        {/* 首元のたてがみ（後ろ側） */}
        <path
          d="M 92 52 C 91 66, 95 79, 100 84 C 105 79, 109 66, 108 52 Z"
          fill="#2F3135"
          stroke="#2E2E30"
          stroke-width="4"
        />

        {/* キャップ（後ろ姿：ツバは見えず、後ろのアジャスターが見える） */}
        <g>
          <circle
            cx="100"
            cy="20"
            r="5"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          {/* クラウン本体（水色） */}
          <path
            d="M 72 50 C 72 29, 84 22, 100 22 C 116 22, 128 29, 128 50 Q 100 56 72 50 Z"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="5"
          />
          {/* 後ろの赤いパネルライン */}
          <path
            d="M 88 52 C 89 34, 94 22, 100 22 C 106 22, 111 34, 112 52 Q 100 54 88 52 Z"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          {/* 後ろのくり抜き＆アジャスターベルト */}
          <path
            d="M 91 52 A 9 7 0 0 1 109 52 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="3.5"
          />
          <rect
            x="90"
            y="49"
            width="20"
            height="5"
            rx="2.5"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="3"
          />
        </g>

        {/* お尻のしっぽ（歩くたびに左右にフリフリ揺れる） */}
        <g transform="rotate(-16 100 146)">
          <path
            d="M 100 142 C 91 144, 88 156, 94 164 C 98 168, 102 168, 106 164 C 112 156, 109 144, 100 142 Z"
            fill="#2F3135"
            stroke="#2E2E30"
            stroke-width="4.8"
          />
        </g>
      </g>
    </svg>
  );
};
