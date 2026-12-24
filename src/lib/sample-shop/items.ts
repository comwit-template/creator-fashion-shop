/**
 * 견본 상점의 내용. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고, `pnpm seed:catalog` 가 그대로 DB 로 옮긴다.
 * 사진은 `public/sample/` 에 두고 확장자까지 적는다. 카테고리와 상품의 `id` 는 주소로도 쓰므로 영문 소문자, 숫자, 하이픈만 쓴다.
 */
import type { MakingStep } from "@/lib/commerce";

type Option = { name: string; values: string[] };
type Round = {
  /** 마감한 뒤의 단계를 직접 고를 때. 비우면 날짜를 따라간다. */
  step?: MakingStep;
  /** 진행표에 붙이는 한 줄. */
  note?: string;
  /** 한 사람이 살 수 있는 수와 전체 수. */
  limit?: number;
  total?: number;
};
export type SampleItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  images: string[];
  /** 옵션마다 값을 모두 곱해 SKU 를 만든다. 비우면 옵션 없는 상품 하나다. */
  options?: Option[];
  /** 옵션마다 값이 다르면 옵션 값에 더할 금액을 적는다. */
  extra?: Record<string, number>;
  /** 품절로 보일 옵션 조합. 값을 `/` 로 잇는다. */
  soldOut?: string[];
  /** 옵션 값에 붙이는 색과 사진. */
  swatches?: { value: string; color?: string; image?: string }[];
  scenes?: { image: string; title: string; text: string }[];
  facts?: [name: string, value: string][];
  table?: { title: string; columns: string[]; rows: string[][] };
  /**
   * 예약 판매. 견본은 언제 열어도 살아 있도록 오늘에서 며칠 떨어졌는지로 적는다(-1 은 어제, 0 은 오늘).
   * 10:00 에 열고 23:59 에 닫는다. 실제 날짜로 바꿀 때는 `at` 에 한국 시간을 그대로 적는다.
   * 비우면 늘 팔고 바로 보내는 상품이 된다.
   */
  rounds?: (Round &
    (
      | {
          days: [
            opens: number,
            closes: number,
            cuts: number,
            sews: number,
            ships: number,
          ];
        }
      | {
          /** 예: ["2027-03-02 10:00", "2027-03-12 23:59", "2027-03-15", "2027-03-22", "2027-03-25"] */
          at: [
            opens: string,
            closes: string,
            cuts: string,
            sews: string,
            ships: string,
          ];
        }
    ))[];
  /** 협찬받았으면 받은 대가. 상품이 나오는 자리마다 `협찬` 이 붙는다. */
  sponsor?: string;
  /**
   * 색과 길이를 투표로 정하는 옷. `closes` 는 오늘에서 며칠 뒤 23:59 에 마감하는지, 실제 날짜로 바꿀 때는 "2027-03-02 23:59" 로 적는다.
   * `color` 와 `length` 는 옵션 값과 같다. 예약 일정(`rounds`)은 투표를 마감한 뒤에 열어야 한다.
   */
  poll?: {
    title: string;
    text: string;
    closes: number | string;
    choices: { color: string; length: string; image: string }[];
  };
  /** 입어 보고 쓴 이야기. */
  memo?: { image?: string; title: string; text: string };
};

/** 사진의 크기. 여기 없는 파일은 4:5 상품 사진(960×1200)으로 본다. */
export const pictureSizes: Record<string, [width: number, height: number]> = {
  ...Object.fromEntries(
    [0, 1, 2, 3, 4, 5].flatMap((n) => [
      [`mirror-${n}.webp`, [1672, 941]],
      [`mirror-${n}-phone.webp`, [1120, 1400]],
    ]),
  ),
  ...Object.fromEntries(
    [
      "blue-shirt",
      "brick-cardigan",
      "indigo-jeans",
      "grey-coat",
      "wool-skirt",
      "suede-jacket",
      "shirt-dress",
    ].map((id) => [`${id}-cloth.webp`, [1000, 1000]]),
  ),
  "room.webp": [1500, 1000],
};

export const categories = [
  { id: "top", name: "상의", image: "blue-shirt.webp" },
  { id: "outer", name: "겉옷", image: "grey-coat.webp" },
  { id: "bottom", name: "하의", image: "cream-trousers.webp" },
  { id: "shoes-bag", name: "신발·가방", image: "penny-loafers.webp" },
  { id: "made", name: "직접 만든 옷", image: "wool-skirt.webp" },
];

const size = (values: string[]) => [{ name: "사이즈", values }];
const topTable = (rows: string[][]) => ({
  title: "실측 (cm)",
  columns: ["사이즈", "어깨", "가슴", "소매", "총장"],
  rows,
});
const bottomTable = (rows: string[][]) => ({
  title: "실측 (cm)",
  columns: ["사이즈", "허리", "엉덩이", "밑위", "총장"],
  rows,
});

export const items: SampleItem[] = [
  {
    id: "blue-shirt",
    name: "오후 셔츠",
    category: "top",
    price: 68000,
    description:
      "빳빳한 면 포플린으로 만든 넉넉한 셔츠예요. 앞만 넣어 입어도 뒤가 엉덩이를 덮어요.",
    images: ["blue-shirt.webp", "blue-shirt-worn.webp"],
    options: size(["S", "M", "L"]),
    memo: {
      image: "blue-shirt-cloth.webp",
      title: "이번 주에 두 번 입었어요",
      text: "처음에는 바지에 반만 넣고, 며칠 뒤에는 긴 스커트에 다 넣어 입었어요. 다리지 않고 털어서 널어도 괜찮았어요.",
    },
    facts: [
      ["소재", "면 100%"],
      ["세탁", "찬물에 단독 세탁"],
      ["모델", "키 165cm, M 착용"],
    ],
    table: topTable([
      ["S", "50", "56", "57", "74"],
      ["M", "52", "59", "58", "76"],
      ["L", "54", "62", "59", "78"],
    ]),
  },
  {
    id: "cream-trousers",
    name: "크림 와이드 팬츠",
    category: "bottom",
    price: 72000,
    description:
      "앞주름 하나로 떨어지는 통 넓은 바지예요. 로퍼를 신으면 밑단이 발등을 살짝 덮어요.",
    images: ["cream-trousers.webp", "cream-trousers-worn.webp"],
    options: size(["S", "M", "L"]),
    facts: [
      ["소재", "면 100%"],
      ["비침", "밝은 색 속옷을 입으면 비치지 않아요."],
      ["모델", "키 165cm, M 착용"],
    ],
    table: bottomTable([
      ["S", "33", "49", "31", "104"],
      ["M", "35", "51", "32", "105"],
      ["L", "37", "53", "33", "106"],
    ]),
  },
  {
    id: "penny-loafers",
    name: "밤색 로퍼",
    category: "shoes-bag",
    price: 118000,
    description:
      "장식이 없는 밤색 가죽 로퍼예요. 굽은 2cm이고 앞코가 둥글어요.",
    sponsor: "파는 곳에서 로퍼 한 켤레를 받았어요.",
    images: ["penny-loafers.webp", "penny-loafers-worn.webp"],
    options: size(["230", "235", "240", "245", "250"]),
    soldOut: ["230"],
    memo: {
      title: "발볼이 조금 좁아요",
      text: "저는 평소 235를 신고 이것도 235예요. 처음 이틀은 새끼발가락 쪽이 뻑뻑했어요. 발볼이 넓으면 한 치수 크게 고르는 편이 나아요.",
    },
    facts: [
      ["소재", "겉 소가죽, 밑창 고무"],
      ["굽", "2cm"],
    ],
  },
  {
    id: "brick-cardigan",
    name: "벽돌색 가디건",
    category: "top",
    price: 79000,
    description:
      "단추를 다 잠가 티셔츠 없이 입는 얇은 브이넥 가디건이에요. 거울 앞 바닥 타일과 같은 색이에요.",
    images: ["brick-cardigan.webp", "brick-cardigan-worn.webp"],
    options: size(["FREE"]),
    memo: {
      image: "brick-cardigan-cloth.webp",
      title: "한 장으로 입어요",
      text: "목이 깊지 않아서 안에 아무것도 입지 않아도 편했어요. 까끌한 느낌은 거의 없는데 피부가 예민하면 얇은 민소매를 받쳐 주세요.",
    },
    facts: [
      ["소재", "울 100%"],
      ["세탁", "드라이클리닝"],
      ["모델", "키 165cm, FREE 착용"],
    ],
    table: topTable([["FREE", "42", "47", "56", "57"]]),
  },
  {
    id: "indigo-jeans",
    name: "진청 데님",
    category: "bottom",
    price: 78000,
    description:
      "물을 빼지 않은 짙은 청바지예요. 일자로 떨어지고 한 번 접으면 안쪽 색이 보여요.",
    images: ["indigo-jeans.webp", "indigo-jeans-worn.webp"],
    options: size(["25", "26", "27", "28", "29"]),
    memo: {
      image: "indigo-jeans-cloth.webp",
      title: "처음엔 뻣뻣해요",
      text: "세 번쯤 입으니 무릎이 편해졌어요. 물이 묻어날 수 있으니 처음 몇 번은 밝은 가방과 함께 들지 마세요.",
    },
    facts: [
      ["소재", "면 100%, 늘어나지 않는 원단"],
      ["세탁", "뒤집어서 찬물에 단독 세탁"],
      ["모델", "키 165cm, 26 착용"],
    ],
    table: bottomTable([
      ["25", "33", "46", "28", "99"],
      ["26", "34.5", "47.5", "28.5", "100"],
      ["27", "36", "49", "29", "101"],
      ["28", "37.5", "50.5", "29.5", "102"],
      ["29", "39", "52", "30", "103"],
    ]),
  },
  {
    id: "silver-flats",
    name: "은색 플랫",
    category: "shoes-bag",
    price: 84000,
    description:
      "거울 테두리를 닮은 은색 가죽 플랫슈즈예요. 접어서 가방에 넣을 만큼 부드러워요.",
    images: ["silver-flats.webp", "silver-flats-worn.webp"],
    options: size(["225", "230", "235", "240", "245"]),
    facts: [
      ["소재", "겉 양가죽, 밑창 고무"],
      ["굽", "1cm"],
    ],
  },
  {
    id: "grey-coat",
    name: "회색 하프 코트",
    category: "outer",
    price: 189000,
    description:
      "허벅지 중간까지 오는 홑여밈 코트예요. 어깨 심이 얇아서 티셔츠 위에 바로 걸쳐도 부해 보이지 않아요.",
    images: ["grey-coat.webp", "grey-coat-worn.webp"],
    options: size(["S", "M"]),
    memo: {
      image: "grey-coat-cloth.webp",
      title: "주머니가 깊어요",
      text: "휴대폰과 장갑을 같이 넣어도 앞이 처지지 않았어요. 한겨울에는 안에 두꺼운 니트를 한 장 더 입었어요.",
    },
    facts: [
      ["소재", "울 90%, 나일론 10%"],
      ["안감", "전체 안감"],
      ["모델", "키 165cm, S 착용"],
    ],
    table: topTable([
      ["S", "43", "52", "59", "82"],
      ["M", "45", "55", "60", "84"],
    ]),
  },
  {
    id: "white-tee",
    name: "두꺼운 흰 티",
    category: "top",
    price: 32000,
    description:
      "속이 비치지 않게 도톰한 면으로 만든 반팔 티셔츠예요. 목이 늘어나지 않게 두 줄로 박았어요.",
    images: ["white-tee.webp", "white-tee-worn.webp"],
    options: size(["S", "M", "L"]),
    facts: [
      ["소재", "면 100%"],
      ["세탁", "뒤집어서 찬물 세탁"],
      ["모델", "키 165cm, M 착용"],
    ],
    table: topTable([
      ["S", "43", "48", "20", "61"],
      ["M", "45", "50", "21", "63"],
      ["L", "47", "53", "22", "65"],
    ]),
  },
  {
    id: "stripe-tee",
    name: "줄무늬 긴팔",
    category: "top",
    price: 38000,
    description:
      "가는 남색 줄이 고르게 들어간 보트넥 긴팔이에요. 바지에 넣어 입기 좋은 길이예요.",
    images: ["stripe-tee.webp", "stripe-tee-worn.webp"],
    options: size(["S", "M"]),
    facts: [
      ["소재", "면 100%"],
      ["세탁", "뒤집어서 찬물 세탁"],
      ["모델", "키 165cm, S 착용"],
    ],
    table: topTable([
      ["S", "44", "46", "57", "58"],
      ["M", "46", "49", "58", "60"],
    ]),
  },
  {
    id: "bucket-bag",
    name: "검정 버킷백",
    category: "shoes-bag",
    price: 98000,
    description:
      "끈 하나로 메는 검정 가죽 가방이에요. 작은 책과 지갑, 물병 하나가 들어가요.",
    images: ["bucket-bag.webp", "bucket-bag-worn.webp"],
    facts: [
      ["소재", "겉 소가죽, 안 면"],
      ["크기", "가로 24 × 높이 26 × 폭 15cm"],
      ["끈 길이", "78cm"],
    ],
  },
  {
    id: "suede-jacket",
    name: "밤색 스웨이드 재킷",
    category: "outer",
    price: 168000,
    description:
      "허리에서 끝나는 짧은 재킷이에요. 품이 넉넉해서 티셔츠 한 장 위에 열고 입기 좋아요.",
    images: ["suede-jacket.webp", "suede-jacket-worn.webp"],
    options: size(["FREE"]),
    memo: {
      image: "suede-jacket-cloth.webp",
      title: "비 오는 날은 쉬게 해요",
      text: "물이 닿으면 얼룩이 남아요. 저는 입고 나서 솔로 한 방향으로 쓸어 두고 비 오는 날에는 입지 않아요.",
    },
    facts: [
      ["소재", "겉 돈피 스웨이드, 안 면"],
      ["세탁", "가죽 전문 세탁"],
      ["모델", "키 165cm, FREE 착용"],
    ],
    table: topTable([["FREE", "48", "56", "58", "56"]]),
  },
  {
    id: "wool-skirt",
    name: "먹색 긴 스커트",
    category: "made",
    price: 74000,
    description:
      "발목까지 곧게 내려오는 울 스커트예요. 지난 투표에서 고른 색과 길이로 만들어요.",
    images: ["wool-skirt.webp", "wool-skirt-worn.webp"],
    options: size(["S", "M"]),
    rounds: [{ days: [-6, 8, 11, 17, 24], limit: 2 }],
    memo: {
      image: "wool-skirt-cloth.webp",
      title: "주문받은 만큼만 재단해요",
      text: "첫 견본을 입고 계단을 오르내려 봤는데 뒤트임이 짧아서 5cm 늘렸어요. 사진 속 스커트가 고친 견본이에요.",
    },
    facts: [
      ["소재", "울 100%, 안감 있음"],
      ["세탁", "드라이클리닝"],
      ["모델", "키 165cm, S 착용"],
    ],
    table: bottomTable([
      ["S", "33", "47", "—", "88"],
      ["M", "35", "50", "—", "89"],
    ]),
  },
  {
    id: "shirt-dress",
    name: "셔츠 원피스",
    category: "made",
    price: 96000,
    description:
      "오후 셔츠와 같은 포플린으로 만드는 원피스예요. 허리끈은 풀어서 입어도 돼요.",
    images: ["dress-blue-long.webp", "shirt-dress-cloth.webp"],
    options: [
      { name: "색", values: ["연파랑", "벽돌", "아이보리"] },
      { name: "길이", values: ["발목", "무릎"] },
      { name: "사이즈", values: ["S", "M"] },
    ],
    swatches: [
      { value: "연파랑", color: "#a9c0e6" },
      { value: "벽돌", color: "#9c4332" },
      { value: "아이보리", color: "#efe8da" },
    ],
    poll: {
      title: "다음에는 셔츠 원피스를 만들어요",
      text: "색과 길이를 골라 주세요. 가장 많이 뽑힌 한 벌만 만들어요.",
      closes: 10,
      choices: [
        { color: "연파랑", length: "발목", image: "dress-blue-long.webp" },
        { color: "연파랑", length: "무릎", image: "dress-blue-short.webp" },
        { color: "벽돌", length: "발목", image: "dress-brick-long.webp" },
        { color: "벽돌", length: "무릎", image: "dress-brick-short.webp" },
        { color: "아이보리", length: "발목", image: "dress-white-long.webp" },
        { color: "아이보리", length: "무릎", image: "dress-white-short.webp" },
      ],
    },
    rounds: [{ days: [11, 25, 28, 35, 45], limit: 2 }],
    facts: [
      ["소재", "면 100%"],
      ["세탁", "찬물에 단독 세탁"],
    ],
    table: topTable([
      ["S", "48", "54", "57", "발목 122 / 무릎 98"],
      ["M", "50", "57", "58", "발목 124 / 무릎 100"],
    ]),
  },
];

/**
 * 날짜별 옷. 홈 맨 위의 거울에 최근 날짜부터 나온다. `ago` 는 오늘에서 며칠 전인지이고, 실제 날짜는 "2027-03-02" 로 적는다.
 * `image` 는 16:9, `phone` 은 같은 장면을 가까이서 찍은 4:5 다. 같은 자리에서 찍으면 날짜를 넘길 때 거울 속 옷만 바뀐다.
 */
export const looks: {
  ago: number | string;
  image: string;
  phone: string;
  alt: string;
  text: string;
  items: string[];
}[] = [
  {
    ago: 0,
    image: "mirror-0.webp",
    phone: "mirror-0-phone.webp",
    alt: "거울 앞에서 연파랑 셔츠와 크림색 와이드 팬츠를 입고 찍은 사진",
    text: "셔츠는 앞만 넣었어요.",
    items: ["blue-shirt", "cream-trousers", "penny-loafers"],
  },
  {
    ago: 1,
    image: "mirror-1.webp",
    phone: "mirror-1-phone.webp",
    alt: "거울 앞에서 벽돌색 가디건과 진청 데님을 입고 찍은 사진",
    text: "바닥 타일이랑 같은 색이에요.",
    items: ["brick-cardigan", "indigo-jeans", "silver-flats"],
  },
  {
    ago: 2,
    image: "mirror-2.webp",
    phone: "mirror-2-phone.webp",
    alt: "거울 앞에서 회색 하프 코트와 먹색 긴 스커트를 입고 찍은 사진",
    text: "코트 안에는 티셔츠 한 장이에요.",
    items: ["grey-coat", "white-tee", "wool-skirt"],
  },
  {
    ago: 3,
    image: "mirror-3.webp",
    phone: "mirror-3-phone.webp",
    alt: "거울 앞에서 줄무늬 긴팔과 크림색 와이드 팬츠를 입고 검정 가방을 멘 사진",
    text: "가방만 까맣게 골랐어요.",
    items: ["stripe-tee", "cream-trousers", "bucket-bag"],
  },
  {
    ago: 4,
    image: "mirror-4.webp",
    phone: "mirror-4-phone.webp",
    alt: "거울 앞에서 밤색 스웨이드 재킷과 진청 데님을 입고 찍은 사진",
    text: "비가 안 와서 꺼냈어요.",
    items: ["suede-jacket", "white-tee", "indigo-jeans"],
  },
  {
    ago: 5,
    image: "mirror-5.webp",
    phone: "mirror-5-phone.webp",
    alt: "거울 앞에서 연파랑 셔츠를 먹색 긴 스커트에 넣어 입고 찍은 사진",
    text: "같은 셔츠를 다 넣어 입었어요.",
    items: ["blue-shirt", "wool-skirt", "silver-flats"],
  },
];

export const sections: { title: string; image?: string; items: string[] }[] = [
  {
    title: "거울에 나온 옷",
    items: [
      "blue-shirt",
      "cream-trousers",
      "brick-cardigan",
      "indigo-jeans",
      "grey-coat",
      "stripe-tee",
      "white-tee",
      "wool-skirt",
      "suede-jacket",
      "penny-loafers",
      "silver-flats",
      "bucket-bag",
    ],
  },
];

/** 운영하는 사람 소개. 실제 사람이 아니다. */
export const creator = {
  name: "윤",
  headline: "매일 같은 거울 앞에 서요.",
  text: "입은 옷을 날짜로 남겨요. 방도 거울도 그대로라서 옷만 달라 보여요. 좋아 보이는 날도 있고 아닌 날도 있는데 지우지 않고 둬요.\n\n파는 옷은 제가 산 옷과 직접 만든 옷이에요. 받은 옷에는 협찬이라고 적고 무엇을 받았는지도 같이 써요.\n\n가끔 옷을 만들어요. 무슨 색으로 할지 혼자 정하면 늘 파란색이라, 이제는 투표로 정해요. 뽑힌 한 벌만 주문받은 만큼 재단해요.",
  image: "room.webp",
  phone: "room-phone.webp",
  second: "pattern.webp",
  links: [
    { label: "Instagram", url: "https://www.instagram.com/" },
    { label: "YouTube", url: "https://www.youtube.com/" },
  ],
};

export const detailNotice =
  "견본 상품이에요. 사진, 소재, 치수, 값, 재고를 실제 상품으로 바꿔 주세요.";
