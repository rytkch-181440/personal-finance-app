type WalkDown1IconProps = {
  class?: string;
};

export const WalkDown1Icon = (props: WalkDown1IconProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      class={props.class}
      aria-hidden="true"
    >
      <defs>
        <path
          id="down-body-walk_down_1"
          d="M 100 48 C 128 48, 152 68, 160 104 C 165 132, 154 166, 134 176 C 120 182, 80 182, 66 176 C 46 166, 35 132, 40 104 C 48 68, 72 48, 100 48 Z"
        />
        <clipPath id="down-body-clip-walk_down_1">
          <use href="#down-body-walk_down_1" />
        </clipPath>
      </defs>

      {/* 足元の影 */}
      <ellipse cx="100" cy="191" rx="39" ry="6" fill="#2E2E30" opacity="0.14" />

      <g
        transform="translate(0, -4) rotate(-2.5 100 120)"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        {/* 左足 */}
        <g transform="translate(0, -9)">
          <path
            d="M 68 164 L 68 184 C 68 191, 90 191, 90 184 L 90 164 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>
        {/* 右足 */}
        <g transform="translate(0, 2)">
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

        {/* 左耳 */}
        <g>
          <path
            d="M 65 60 C 52 50, 52 34, 60 28 C 69 32, 76 44, 76 56 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.5"
          />
          <path
            d="M 66 55 C 59 48, 59 38, 63 35 C 68 38, 71 46, 71 54 Z"
            fill="#808692"
          />
        </g>
        {/* 右耳 */}
        <g>
          <path
            d="M 135 60 C 148 50, 148 34, 140 28 C 131 32, 124 44, 124 56 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.5"
          />
          <path
            d="M 134 55 C 141 48, 141 38, 137 35 C 132 38, 129 46, 129 54 Z"
            fill="#808692"
          />
        </g>

        {/* 体ベース */}
        <use href="#down-body-walk_down_1" fill="#3D3F43" />
        {/* お腹のグレー */}
        <path
          d="M 68 182 C 68 144, 81 134, 100 134 C 119 134, 132 144, 132 182 Z"
          fill="#808692"
          clip-path="url(#down-body-clip-walk_down_1)"
        />
        {/* 体の輪郭線 */}
        <use
          href="#down-body-walk_down_1"
          fill="none"
          stroke="#2E2E30"
          stroke-width="5.5"
        />

        {/* 額の白い模様 */}
        <path
          d="M 95 66 Q 100 65 105 66 L 102.5 82 Q 100 84 97.5 82 Z"
          fill="#E1DEE2"
        />
        {/* 前髪 */}
        <path
          d="M 76 52 C 77 61, 84 65, 92 61 C 94 67, 102 70, 110 66 C 108 62, 112 60, 119 61 C 122 57, 122 53, 120 50 Z"
          fill="#36383C"
          stroke="#2E2E30"
          stroke-width="4.5"
        />

        {/* キャップ */}
        <g>
          <circle
            cx="100"
            cy="20"
            r="5"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          <path
            d="M 72 48 C 72 29, 84 22, 100 22 C 116 22, 128 29, 128 48 Z"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="5"
          />
          <path
            d="M 88 47 C 89 31, 94 22, 100 22 C 106 22, 111 31, 112 47 Z"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          <path
            d="M 73 48 C 88 42, 112 42, 127 48 C 127 54, 114 57, 100 57 C 86 57, 73 54, 73 48 Z"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="5"
          />
        </g>

        {/* 顔のパーツ */}
        <g>
          <circle cx="71" cy="92" r="6.5" fill="#2A2829" />
          <circle cx="129" cy="92" r="6.5" fill="#2A2829" />
          <ellipse cx="60" cy="105" rx="7.5" ry="4" fill="#F28D85" />
          <ellipse cx="140" cy="105" rx="7.5" ry="4" fill="#F28D85" />
          <ellipse cx="100" cy="112" rx="25" ry="18" fill="#808692" />
          <path
            d="M 87 104 Q 90 103 92 106"
            fill="none"
            stroke="#2E2E30"
            stroke-width="4"
          />
          <path
            d="M 113 104 Q 110 103 108 106"
            fill="none"
            stroke="#2E2E30"
            stroke-width="4"
          />
          <path
            d="M 90 116 Q 100 126 110 116"
            fill="none"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
        </g>
      </g>
    </svg>
  );
};
