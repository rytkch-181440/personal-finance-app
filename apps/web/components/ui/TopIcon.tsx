type TopIconProps = {
  className?: string;
};

export const TopIcon = ({ className }: TopIconProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 180"
      className={className}
      role="img"
      aria-label="Umaney(うまねー) ロゴ"
    >
      <defs>
        {/* Google Fontsから「M PLUS Rounded 1c」を読み込み */}
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@700;800&display=swap');

          .logo-title {
            font-family: 'M PLUS Rounded 1c', 'Hiragino Maru Gothic ProN', 'Rounded Mplus 1c', sans-serif;
            font-weight: 800;
            fill: #33302E;
          }

          .logo-subtitle {
            font-family: 'M PLUS Rounded 1c', 'Hiragino Maru Gothic ProN', 'Rounded Mplus 1c', sans-serif;
            font-weight: 700;
            fill: #33302E;
          }
        `}</style>

        {/* キャラクター本体のシルエット（お腹のクリップ用にも使用） */}
        <path
          id="horse-body-shape"
          d="
      M 100 48
      C 128 48, 152 68, 160 102
      C 167 112, 178 124, 177 136
      C 176 144, 167 146, 161 141
      C 157 159, 146 171, 134 176
      C 132 186, 126 192, 118 192
      C 110 192, 106 186, 105 180
      C 102 180, 98 180, 95 180
      C 94 186, 90 192, 82 192
      C 74 192, 68 186, 66 176
      C 54 171, 43 159, 39 141
      C 33 146, 24 144, 23 136
      C 22 124, 33 112, 40 102
      C 48 68, 72 48, 100 48
      Z
    "
        />

        {/* お腹が体の輪郭からはみ出さないようにクリップ */}
        <clipPath id="body-clip">
          <use href="#horse-body-shape" />
        </clipPath>
      </defs>

      {/* 背景色 (#fffdf8) ※透過にしたい場合はこの1行を削除してください */}
      <rect width="100%" height="100%" fill="#fffdf8" />

      {/* ==========================================
           キャラクター部分（左側）
           200x200の座標系で描画し、サイズと位置を調整
           ========================================== */}
      <g
        transform="translate(18, 6) scale(0.84)"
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

        {/* 体のベース塗り */}
        <use href="#horse-body-shape" fill="#3D3F43" />

        {/* お腹のグレー部分（体シルエットでクリップ） */}
        <path
          d="M 68 182 C 68 144, 81 134, 100 134 C 119 134, 132 144, 132 182 Z"
          fill="#808692"
          clip-path="url(#body-clip)"
        />

        {/* 体の輪郭線（お腹の上に重ねることで底のラインを綺麗に仕上げる） */}
        <use
          href="#horse-body-shape"
          fill="none"
          stroke="#2E2E30"
          stroke-width="5.5"
        />
        {/* 股の間の底のライン */}
        <path
          d="M 85 178 Q 100 181 115 178"
          fill="none"
          stroke="#2E2E30"
          stroke-width="5"
        />

        {/* 額の白い模様（流星） */}
        <path
          d="M 95 66 Q 100 65 105 66 L 102.5 82 Q 100 84 97.5 82 Z"
          fill="#E1DEE2"
        />

        {/* 前髪（たてがみ） */}
        <path
          d="M 76 52 C 77 61, 84 65, 92 61 C 94 67, 102 70, 110 66 C 108 62, 112 60, 119 61 C 122 57, 122 53, 120 50 Z"
          fill="#36383C"
          stroke="#2E2E30"
          stroke-width="4.5"
        />

        {/* 帽子（キャップ） */}
        <g>
          {/* てっぺんのボタン */}
          <circle
            cx="100"
            cy="20"
            r="5"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          {/* クラウン本体（水色ベース） */}
          <path
            d="M 72 48 C 72 29, 84 22, 100 22 C 116 22, 128 29, 128 48 Z"
            fill="#5AC4E8"
            stroke="#2E2E30"
            stroke-width="5"
          />
          {/* クラウン中央の赤いパネル */}
          <path
            d="M 88 47 C 89 31, 94 22, 100 22 C 106 22, 111 31, 112 47 Z"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
          {/* つば（バイザー） */}
          <path
            d="M 73 48 C 88 42, 112 42, 127 48 C 127 54, 114 57, 100 57 C 86 57, 73 54, 73 48 Z"
            fill="#E8453C"
            stroke="#2E2E30"
            stroke-width="5"
          />
        </g>

        {/* 顔のパーツ */}
        <g>
          {/* 左右の目 */}
          <circle cx="71" cy="92" r="6.5" fill="#2A2829" />
          <circle cx="129" cy="92" r="6.5" fill="#2A2829" />

          {/* 左右のほっぺ */}
          <ellipse cx="60" cy="105" rx="7.5" ry="4" fill="#F28D85" />
          <ellipse cx="140" cy="105" rx="7.5" ry="4" fill="#F28D85" />

          {/* 鼻周り（マズル） */}
          <ellipse cx="100" cy="112" rx="25" ry="18" fill="#808692" />

          {/* 鼻の穴 */}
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

          {/* 口（にっこり） */}
          <path
            d="M 90 116 Q 100 126 110 116"
            fill="none"
            stroke="#2E2E30"
            stroke-width="4.5"
          />
        </g>

        {/* コインの束（右下） */}
        <g>
          {/* 後ろの束（背が高い方） */}
          <g>
            {/* コイン側面 */}
            <path
              d="M 148 144 L 148 184 A 18 6 0 0 0 184 184 L 184 144 Z"
              fill="#F2C665"
              stroke="#C5983E"
              stroke-width="3.5"
            />
            {/* 重なりのライン */}
            <path
              d="M 148 152 A 18 6 0 0 0 184 152"
              fill="none"
              stroke="#C5983E"
              stroke-width="2.5"
            />
            <path
              d="M 148 160 A 18 6 0 0 0 184 160"
              fill="none"
              stroke="#C5983E"
              stroke-width="2.5"
            />
            <path
              d="M 148 168 A 18 6 0 0 0 184 168"
              fill="none"
              stroke="#C5983E"
              stroke-width="2.5"
            />
            <path
              d="M 148 176 A 18 6 0 0 0 184 176"
              fill="none"
              stroke="#C5983E"
              stroke-width="2.5"
            />
            {/* 一番上の面 */}
            <ellipse
              cx="166"
              cy="144"
              rx="18"
              ry="6"
              fill="#FAD77B"
              stroke="#C5983E"
              stroke-width="3.5"
            />
          </g>

          {/* 手前の束（背が低い方） */}
          <g>
            {/* コイン側面 */}
            <path
              d="M 129 164 L 129 188 A 16.5 5.5 0 0 0 162 188 L 162 164 Z"
              fill="#F2C665"
              stroke="#C5983E"
              stroke-width="3.5"
            />
            {/* 重なりのライン */}
            <path
              d="M 129 172 A 16.5 5.5 0 0 0 162 172"
              fill="none"
              stroke="#C5983E"
              stroke-width="2.5"
            />
            <path
              d="M 129 180 A 16.5 5.5 0 0 0 162 180"
              fill="none"
              stroke="#C5983E"
              stroke-width="2.5"
            />
            {/* 一番上の面 */}
            <ellipse
              cx="145.5"
              cy="164"
              rx="16.5"
              ry="5.5"
              fill="#FAD77B"
              stroke="#C5983E"
              stroke-width="3.5"
            />
          </g>
        </g>
      </g>

      {/* ==========================================
       テキスト部分（右側）
       ========================================== */}
      <text
        x="195"
        y="112"
        className="logo-title"
        font-size="64"
        letter-spacing="1"
      >
        Umaney
        <tspan className="logo-subtitle" font-size="34" dx="4" dy="-2">
          (うまねー)
        </tspan>
      </text>
    </svg>
  );
};
