type HappyIconProps = {
  class?: string;
};

export const HappyIcon = (props: HappyIconProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      class={props.class}
      aria-hidden="true"
    >
      <defs>
        <path
          id="front-body-happy"
          d="M 100 48 C 128 48, 150 68, 158 100 C 169 92, 181 84, 184 94 C 187 103, 175 114, 162 122 C 159 148, 148 168, 134 175 C 132 185, 126 190, 118 190 C 110 190, 106 184, 105 178 C 102 178, 98 178, 95 178 C 94 184, 90 190, 82 190 C 74 190, 68 185, 66 175 C 52 168, 41 148, 38 122 C 25 114, 13 103, 16 94 C 19 84, 31 92, 42 100 C 50 68, 72 48, 100 48 Z"
        />
        <clipPath id="front-body-clip-happy">
          <use href="#front-body-happy" />
        </clipPath>
      </defs>

      {/* 足元の影 */}
      <ellipse cx="100" cy="191" rx="34" ry="6" fill="#2E2E30" opacity="0.1" />

      <g fill="#FAD77B" stroke="#C5983E" stroke-width="2">
        <path d="M 30 42 L 33 50 L 41 53 L 33 56 L 30 64 L 27 56 L 19 53 L 27 50 Z" />
        <path d="M 170 36 L 173 43 L 180 46 L 173 49 L 170 56 L 167 49 L 160 46 L 167 43 Z" />
        <circle cx="164" cy="70" r="4" />
      </g>

      <g
        transform="translate(0, -12)"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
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
        <use href="#front-body-happy" fill="#3D3F43" />

        {/* お腹のグレー */}
        <path
          d="M 68 182 C 68 144, 81 134, 100 134 C 119 134, 132 144, 132 182 Z"
          fill="#808692"
          clip-path="url(#front-body-clip-happy)"
        />

        {/* 体の輪郭線 */}
        <use
          href="#front-body-happy"
          fill="none"
          stroke="#2E2E30"
          stroke-width="5.5"
        />
        <path
          d="M 85 178 Q 100 181 115 178"
          fill="none"
          stroke="#2E2E30"
          stroke-width="5"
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
          <path
            d="M 63 94 Q 71 84 79 94"
            fill="none"
            stroke="#2A2829"
            stroke-width="5"
          />
          <path
            d="M 121 94 Q 129 84 137 94"
            fill="none"
            stroke="#2A2829"
            stroke-width="5"
          />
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
            d="M 90 116 Q 100 129 110 116"
            fill="none"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
        </g>
      </g>
    </svg>
  );
};
