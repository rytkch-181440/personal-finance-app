type WalkSide4IconProps = {
  class?: string;
};

export const WalkSide4Icon = (props: WalkSide4IconProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      class={props.class}
      aria-hidden="true"
    >
      <defs>
        <path
          id="side-body-walk_4"
          d="M 96 50 C 122 50, 141 68, 143 96 C 145 124, 144 156, 120 168 C 108 174, 82 174, 68 164 C 50 151, 48 122, 54 96 C 60 68, 74 50, 96 50 Z"
        />
        <clipPath id="side-body-clip-walk_4">
          <use href="#side-body-walk_4" />
        </clipPath>
      </defs>

      {/* 足元の影 */}
      <ellipse
        cx="98"
        cy="188"
        rx="37"
        ry="6.5"
        fill="#2E2E30"
        opacity="0.14"
      />

      <g
        transform="translate(0, -3)"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        {/* 奥の手（進行方向側からチラ見え） */}
        <g transform="translate(28, 4) rotate(0 100 124)">
          <path
            d="M 94 118 C 102 124, 108 134, 103 142 C 98 147, 89 144, 86 135 Z"
            fill="#2F3135"
            stroke="#2E2E30"
            stroke-width="5"
          />
        </g>

        {/* 奥の足 */}
        <g transform="rotate(0 96 160)">
          <path
            d="M 86 156 L 86 177 C 86 184, 105 184, 105 177 L 105 156 Z"
            fill="#2F3135"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>

        {/* しっぽ（左側・お尻） */}
        <g transform="rotate(6 52 144)">
          <path
            d="M 55 142 C 42 139, 34 146, 36 154 C 42 153, 47 156, 53 153 Z"
            fill="#36383C"
            stroke="#2E2E30"
            stroke-width="5"
          />
        </g>

        {/* 奥の耳 */}
        <g>
          <path
            d="M 103 55 C 107 40, 117 31, 123 33 C 127 40, 122 52, 114 59 Z"
            fill="#2F3135"
            stroke="#2E2E30"
            stroke-width="5"
          />
        </g>

        {/* 体のベース塗り */}
        <use href="#side-body-walk_4" fill="#3D3F43" />

        {/* お腹のグレー（右前面に沿って配置） */}
        <ellipse
          cx="132"
          cy="147"
          rx="22"
          ry="26"
          fill="#808692"
          clip-path="url(#side-body-clip-walk_4)"
        />

        {/* 体の輪郭線 */}
        <use
          href="#side-body-walk_4"
          fill="none"
          stroke="#2E2E30"
          stroke-width="5.5"
        />

        {/* 額の白い模様（流星） */}
        <path
          d="M 126 67 Q 132 72 134 80 L 128 80 Q 126 73 122 69 Z"
          fill="#E1DEE2"
        />

        {/* 前髪（たてがみ） */}
        <path
          d="M 104 51 C 109 61, 118 65, 125 60 C 127 65, 134 66, 137 61 C 136 55, 132 50, 124 49 Z"
          fill="#36383C"
          stroke="#2E2E30"
          stroke-width="4.5"
        />

        {/* 横向きマズル（鼻周り） */}
        <g>
          <path
            d="M 129 98 C 145 96, 158 102, 157 113 C 156 124, 143 128, 128 125 C 120 123, 119 101, 129 98 Z"
            fill="#808692"
            stroke="#2E2E30"
            stroke-width="5"
          />
          {/* 鼻の穴 */}
          <path
            d="M 146 105 Q 149 104 150 107"
            fill="none"
            stroke="#2E2E30"
            stroke-width="3.8"
          />
          {/* にっこり口 */}
          <path
            d="M 153 116 Q 145 122 137 117"
            fill="none"
            stroke="#2E2E30"
            stroke-width="4.2"
          />
        </g>

        {/* 横向きの目とほっぺ */}
        <circle cx="122" cy="92" r="6" fill="#2A2829" />
        <ellipse cx="113" cy="105" rx="7.2" ry="3.8" fill="#F28D85" />

        {/* 手前の耳 */}
        <g>
          <path
            d="M 79 58 C 70 46, 70 33, 77 30 C 86 33, 91 44, 90 56 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
          <path
            d="M 80 54 C 75 46, 75 38, 79 36 C 83 39, 86 46, 85 53 Z"
            fill="#808692"
          />
        </g>

        {/* 横向きキャップ（ツバが右・進行方向） */}
        <g transform="rotate(2 96 48)">
          {/* てっぺんボタン */}
          <circle
            cx="96"
            cy="21"
            r="5"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          {/* クラウン本体（水色） */}
          <path
            d="M 68 49 C 69 30, 81 23, 97 23 C 114 23, 125 32, 126 49 Z"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="5"
          />
          {/* 赤いパネル（前寄り） */}
          <path
            d="M 96 23 C 110 24, 121 33, 124 49 L 97 49 C 97 37, 96 28, 96 23 Z"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          {/* ツバ（赤・右へ突き出す） */}
          <path
            d="M 92 49 C 112 45, 135 47, 147 54 C 146 60, 125 60, 92 56 Z"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="5"
          />
        </g>

        {/* 手前の足 */}
        <g transform="translate(2, -7) rotate(-8 96 160)">
          <path
            d="M 86 156 L 86 177 C 86 184, 105 184, 105 177 L 105 156 Z"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>

        {/* 手前の手（体の側面で前後に振る） */}
        <g transform="rotate(-2 92 126)">
          <path
            d="M 84 120 C 80 132, 82 144, 91 146 C 100 147, 104 137, 100 123"
            fill="#3D3F43"
            stroke="#2E2E30"
            stroke-width="5.2"
          />
        </g>
      </g>
    </svg>
  );
};
