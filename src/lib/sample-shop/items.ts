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
      "탄탄한 면 포플린 셔츠입니다. 품이 넉넉하고 뒷자락이 엉덩이를 덮어 앞만 넣어 입기 좋습니다.",
    images: ["blue-shirt.webp", "blue-shirt-worn.webp"],
    options: size(["S", "M", "L"]),
    memo: {
      image: "blue-shirt-cloth.webp",
      title: "어깨와 가슴 너비",
      text: "M 기준 어깨 52cm, 가슴 단면 59cm입니다. 평소 입는 셔츠를 평평하게 놓고 두 곳의 너비를 비교해 보세요.",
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
      "앞주름이 하나 있는 와이드 팬츠입니다. M 기준 총장 105cm로, 로퍼를 신으면 밑단이 발등을 살짝 덮습니다.",
    images: ["cream-trousers.webp", "cream-trousers-worn.webp"],
    options: size(["S", "M", "L"]),
    facts: [
      ["소재", "면 100%"],
      ["비침", "밝은색 속옷 착용 시 비침 없음"],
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
      "둥근 앞코에 굽 높이는 2cm입니다. 소가죽 갑피에 고무 밑창을 댔습니다.",
    sponsor: "판매처에서 로퍼 한 켤레를 제공받았습니다.",
    images: ["penny-loafers.webp", "penny-loafers-worn.webp"],
    options: size(["230", "235", "240", "245", "250"]),
    soldOut: ["230"],
    memo: {
      title: "발볼이 좁은 편입니다",
      text: "발볼이 넓다면 평소보다 한 치수 큰 사이즈를 권합니다.",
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
      "목이 깊게 파이지 않은 얇은 브이넥 가디건입니다. 단추를 모두 잠그면 한 장으로 입을 수 있습니다.",
    images: ["brick-cardigan.webp", "brick-cardigan-worn.webp"],
    options: size(["FREE"]),
    memo: {
      image: "brick-cardigan-cloth.webp",
      title: "얇은 울 니트",
      text: "울 100% 원단입니다. 피부가 민감하다면 얇은 민소매를 받쳐 입는 편이 좋습니다.",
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
      "워싱하지 않은 진청 데님입니다. 신축성 없는 면 원단에 무릎 아래로 통이 일정한 일자 핏입니다.",
    images: ["indigo-jeans.webp", "indigo-jeans-worn.webp"],
    options: size(["25", "26", "27", "28", "29"]),
    memo: {
      image: "indigo-jeans-cloth.webp",
      title: "이염에 주의해 주세요",
      text: "처음 몇 번은 진한 염료가 묻어날 수 있습니다. 밝은 가방과의 마찰을 피하고 뒤집어서 찬물에 단독 세탁해 주세요.",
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
      "굽이 1cm인 양가죽 플랫슈즈입니다. 가방에 접어 넣을 수 있을 만큼 부드럽습니다.",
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
      "허벅지 중간까지 오는 싱글 코트입니다. 어깨에는 얇은 심을 넣고 옷 전체에 안감을 댔습니다.",
    images: ["grey-coat.webp", "grey-coat-worn.webp"],
    options: size(["S", "M"]),
    memo: {
      image: "grey-coat-cloth.webp",
      title: "깊은 주머니",
      text: "휴대폰과 장갑을 함께 넣을 수 있는 깊이입니다.",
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
      "비침을 줄이려고 도톰한 면을 썼습니다. 목둘레는 늘어짐을 줄이도록 두 줄로 박았습니다.",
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
      "가느다란 남색 줄무늬가 있는 보트넥 티셔츠입니다. 총장은 S 58cm, M 60cm로 바지 안에 넣어 입기 좋습니다.",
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
      "작은 책과 지갑, 물병을 함께 담을 수 있는 소가죽 버킷백입니다. 어깨끈 길이는 78cm입니다.",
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
      "총장 56cm로 허리까지 오는 스웨이드 재킷입니다. 품이 넉넉해 티셔츠 위에 걸치기 좋습니다.",
    images: ["suede-jacket.webp", "suede-jacket-worn.webp"],
    options: size(["FREE"]),
    memo: {
      image: "suede-jacket-cloth.webp",
      title: "스웨이드 관리",
      text: "물이 닿으면 얼룩이 남을 수 있습니다. 비를 피하고 착용 후에는 솔로 한 방향으로 가볍게 쓸어 주세요.",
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
      "발목까지 일자로 내려오는 울 스커트입니다. 안감과 뒤트임이 있고 총장은 S 88cm, M 89cm입니다.",
    images: ["wool-skirt.webp", "wool-skirt-worn.webp"],
    options: size(["S", "M"]),
    rounds: [{ days: [-6, 8, 11, 17, 24], limit: 2 }],
    memo: {
      image: "wool-skirt-cloth.webp",
      title: "예약 수량만큼 재단합니다",
      text: "허리 단면은 S 33cm, M 35cm입니다. 평소 입는 스커트의 허리와 엉덩이 단면을 함께 비교해 보세요.",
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
      "오후 셔츠와 같은 면 포플린을 썼습니다. 허리끈을 묶어 허리선을 잡거나 풀어서 여유 있게 입을 수 있습니다.",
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
      title: "셔츠 원피스, 어떤 조합이 좋을까요?",
      text: "가장 많은 표를 받은 색상과 길이 조합만 예약 판매합니다.",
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
    text: "오후 셔츠 M · 와이드 팬츠 M",
    items: ["blue-shirt", "cream-trousers", "penny-loafers"],
  },
  {
    ago: 1,
    image: "mirror-1.webp",
    phone: "mirror-1-phone.webp",
    alt: "거울 앞에서 벽돌색 가디건과 진청 데님을 입고 찍은 사진",
    text: "가디건 FREE · 데님 26",
    items: ["brick-cardigan", "indigo-jeans", "silver-flats"],
  },
  {
    ago: 2,
    image: "mirror-2.webp",
    phone: "mirror-2-phone.webp",
    alt: "거울 앞에서 회색 하프 코트와 먹색 긴 스커트를 입고 찍은 사진",
    text: "하프 코트 S · 스커트 S",
    items: ["grey-coat", "white-tee", "wool-skirt"],
  },
  {
    ago: 3,
    image: "mirror-3.webp",
    phone: "mirror-3-phone.webp",
    alt: "거울 앞에서 줄무늬 긴팔과 크림색 와이드 팬츠를 입고 검정 가방을 멘 사진",
    text: "줄무늬 긴팔 S · 와이드 팬츠 M",
    items: ["stripe-tee", "cream-trousers", "bucket-bag"],
  },
  {
    ago: 4,
    image: "mirror-4.webp",
    phone: "mirror-4-phone.webp",
    alt: "거울 앞에서 밤색 스웨이드 재킷과 진청 데님을 입고 찍은 사진",
    text: "스웨이드 재킷 FREE · 데님 26",
    items: ["suede-jacket", "white-tee", "indigo-jeans"],
  },
  {
    ago: 5,
    image: "mirror-5.webp",
    phone: "mirror-5-phone.webp",
    alt: "거울 앞에서 연파랑 셔츠를 먹색 긴 스커트에 넣어 입고 찍은 사진",
    text: "오후 셔츠 M · 스커트 S",
    items: ["blue-shirt", "wool-skirt", "silver-flats"],
  },
];

export const sections: { title: string; image?: string; items: string[] }[] = [
  {
    title: "코디에 나온 상품",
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

/** 소개 화면. 채널 주소를 등록하면 소개글 아래에 링크가 나온다. */
export const creator = {
  name: "Same Mirror",
  headline: "같은 거울, 다른 코디",
  text: "오후 셔츠를 크림 팬츠에 앞만 넣어 입은 날과 긴 스커트에 모두 넣어 입은 날을 비교해 보세요. 매번 같은 자리에서 찍은 사진에 착용 사이즈와 상품 가격을 함께 적었습니다.\n\n직접 만드는 옷은 색상과 길이를 투표로 정합니다. 가장 많은 표를 받은 조합만 예약 주문을 받고, 주문 수량에 맞춰 재단합니다.\n\n협찬받은 상품에는 ‘협찬’을 표시하고, 상품 상세에 제공받은 내용을 적습니다.",
  image: "room.webp",
  phone: "room-phone.webp",
  second: "pattern.webp",
  links: [],
};

export const detailNotice = "";
