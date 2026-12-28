/* 《双冕》卡牌、奇迹与时代布局 */

const RES = {
  wood: { id: "wood", name: "木材", short: "木" },
  stone: { id: "stone", name: "石料", short: "石" },
  clay: { id: "clay", name: "黏土", short: "土" },
  ore: { id: "ore", name: "矿石", short: "矿" },
  glass: { id: "glass", name: "玻璃", short: "璃" },
  paper: { id: "paper", name: "纸草", short: "纸" },
};

const SCIENCE = {
  astro: { id: "astro", name: "天文" },
  math: { id: "math", name: "数理" },
  craft: { id: "craft", name: "工艺" },
  law: { id: "law", name: "律法" },
  medic: { id: "medic", name: "医药" },
  mind: { id: "mind", name: "哲思" },
};

const TYPE_META = {
  raw: { name: "原料", tone: "raw" },
  goods: { name: "工艺", tone: "goods" },
  civic: { name: "民生", tone: "civic" },
  war: { name: "军事", tone: "war" },
  science: { name: "学术", tone: "science" },
  trade: { name: "商贸", tone: "trade" },
  guild: { name: "行会", tone: "guild" },
  wonder: { name: "奇迹", tone: "wonder" },
};

function C(partial) {
  return {
    coins: 0,
    cost: {},
    chain: null,
    produce: null,
    produceChoice: null,
    points: 0,
    shields: 0,
    science: null,
    gainCoins: 0,
    discount: null,
    tradePoints: null,
    guild: null,
    desc: "",
    ...partial,
  };
}

const AGE1 = [
  C({ id: "a1-wood", name: "林场", type: "raw", produce: { wood: 1 }, desc: "每回合产出 1 木材" }),
  C({ id: "a1-stone", name: "石矿", type: "raw", produce: { stone: 1 }, desc: "每回合产出 1 石料" }),
  C({ id: "a1-clay", name: "土坑", type: "raw", produce: { clay: 1 }, desc: "每回合产出 1 黏土" }),
  C({ id: "a1-ore", name: "矿脉", type: "raw", produce: { ore: 1 }, desc: "每回合产出 1 矿石" }),
  C({ id: "a1-wood2", name: "伐木营", type: "raw", coins: 1, produce: { wood: 1 }, desc: "花费 1 金，产出 1 木材" }),
  C({ id: "a1-stone2", name: "采石营", type: "raw", coins: 1, produce: { stone: 1 }, desc: "花费 1 金，产出 1 石料" }),
  C({ id: "a1-glass", name: "玻璃坊", type: "goods", coins: 1, produce: { glass: 1 }, desc: "花费 1 金，产出 1 玻璃" }),
  C({ id: "a1-paper", name: "纸坊", type: "goods", coins: 1, produce: { paper: 1 }, desc: "花费 1 金，产出 1 纸草" }),
  C({ id: "a1-market", name: "市集", type: "trade", cost: { clay: 1 }, discount: "raw", desc: "购买木材、石料、黏土、矿石时单价固定为 1" }),
  C({ id: "a1-post", name: "商栈", type: "trade", cost: { wood: 1 }, discount: "goods", desc: "购买玻璃、纸草时单价固定为 1" }),
  C({ id: "a1-tax", name: "税所", type: "trade", gainCoins: 4, desc: "立即获得 4 金币" }),
  C({ id: "a1-bath", name: "浴场", type: "civic", cost: { stone: 1 }, points: 3, desc: "终局 3 分" }),
  C({ id: "a1-altar", name: "祭坛", type: "civic", cost: { clay: 1 }, points: 2, desc: "终局 2 分" }),
  C({ id: "a1-theater", name: "剧场", type: "civic", points: 2, desc: "终局 2 分" }),
  C({ id: "a1-study", name: "书斋", type: "civic", cost: { paper: 1 }, points: 2, desc: "终局 2 分" }),
  C({ id: "a1-tower", name: "哨塔", type: "war", cost: { wood: 1 }, shields: 1, desc: "军事轨推进 1 格" }),
  C({ id: "a1-barracks", name: "兵营", type: "war", cost: { clay: 1 }, shields: 1, desc: "军事轨推进 1 格" }),
  C({ id: "a1-craft", name: "百工院", type: "science", cost: { paper: 1 }, science: "craft", desc: "获得学术符号「工艺」" }),
  C({ id: "a1-astro", name: "星象台", type: "science", cost: { glass: 1 }, science: "astro", desc: "获得学术符号「天文」" }),
  C({ id: "a1-medic", name: "药庐", type: "science", cost: { clay: 1 }, science: "medic", desc: "获得学术符号「医药」" }),
];

const AGE2 = [
  C({ id: "a2-wood", name: "大林场", type: "raw", coins: 1, produce: { wood: 2 }, desc: "花费 1 金，产出 2 木材" }),
  C({ id: "a2-stone", name: "大石矿", type: "raw", coins: 1, produce: { stone: 2 }, desc: "花费 1 金，产出 2 石料" }),
  C({ id: "a2-clay", name: "砖厂", type: "raw", coins: 1, produce: { clay: 2 }, desc: "花费 1 金，产出 2 黏土" }),
  C({ id: "a2-ore", name: "深矿", type: "raw", coins: 1, produce: { ore: 2 }, desc: "花费 1 金，产出 2 矿石" }),
  C({ id: "a2-saw", name: "锯木厂", type: "raw", chain: "a1-wood", produce: { wood: 1 }, desc: "若已有林场则免费，产出 1 木材" }),
  C({ id: "a2-kiln", name: "琉璃窑", type: "goods", chain: "a1-glass", produce: { glass: 1 }, desc: "若已有玻璃坊则免费，产出 1 玻璃" }),
  C({ id: "a2-forum", name: "议市", type: "trade", cost: { clay: 1 }, produceChoice: ["glass", "paper"], desc: "每回合自选产出 1 玻璃或 1 纸草" }),
  C({ id: "a2-caravan", name: "驼队栈", type: "trade", cost: { wood: 1 }, produceChoice: ["wood", "stone", "clay", "ore"], desc: "每回合自选产出 1 种原料" }),
  C({ id: "a2-brew", name: "酒坊", type: "trade", gainCoins: 6, desc: "立即获得 6 金币" }),
  C({ id: "a2-customs", name: "关税署", type: "trade", cost: { stone: 1 }, tradePoints: "rawCoins", desc: "终局时每座原料建筑得 1 金" }),
  C({ id: "a2-court", name: "法庭", type: "civic", cost: { wood: 1, clay: 1, paper: 1 }, points: 5, chain: "a1-study", desc: "终局 5 分。若已有书斋则免费" }),
  C({ id: "a2-statue", name: "雕像", type: "civic", cost: { clay: 1, ore: 1 }, points: 4, chain: "a1-theater", desc: "终局 4 分。若已有剧场则免费" }),
  C({ id: "a2-aqua", name: "水道", type: "civic", cost: { stone: 3 }, points: 3, chain: "a1-bath", desc: "终局 3 分。若已有浴场则免费" }),
  C({ id: "a2-range", name: "靶场", type: "war", cost: { wood: 2, ore: 1 }, shields: 2, desc: "军事轨推进 2 格" }),
  C({ id: "a2-wall", name: "城墙", type: "war", cost: { stone: 3 }, shields: 2, desc: "军事轨推进 2 格" }),
  C({ id: "a2-stable", name: "马厩", type: "war", cost: { wood: 1, clay: 1, ore: 1 }, shields: 2, chain: "a1-tower", desc: "推进 2 格。若已有哨塔则免费" }),
  C({ id: "a2-lab", name: "格物院", type: "science", cost: { clay: 1, paper: 2 }, science: "craft", desc: "获得学术符号「工艺」" }),
  C({ id: "a2-school", name: "学院", type: "science", cost: { wood: 1, stone: 1, glass: 1 }, science: "math", desc: "获得学术符号「数理」" }),
  C({ id: "a2-law", name: "律馆", type: "science", cost: { wood: 1, paper: 1 }, science: "law", desc: "获得学术符号「律法」" }),
  C({ id: "a2-mind", name: "讲堂", type: "science", cost: { clay: 1, paper: 1 }, science: "mind", desc: "获得学术符号「哲思」" }),
];

const AGE3_BASE = [
  C({ id: "a3-obs", name: "观象台", type: "science", cost: { ore: 2, glass: 1 }, science: "astro", chain: "a1-astro", desc: "获得「天文」。若已有星象台则免费" }),
  C({ id: "a3-uni", name: "大学", type: "science", cost: { clay: 1, glass: 1, paper: 1 }, science: "math", desc: "获得学术符号「数理」" }),
  C({ id: "a3-hall", name: "哲人厅", type: "science", cost: { wood: 3, paper: 1 }, science: "mind", desc: "获得学术符号「哲思」" }),
  C({ id: "a3-medic", name: "医馆", type: "science", cost: { ore: 1, glass: 1, paper: 1 }, science: "medic", chain: "a1-medic", desc: "获得「医药」。若已有药庐则免费" }),
  C({ id: "a3-senate", name: "议院", type: "civic", cost: { stone: 2, ore: 1, glass: 1 }, points: 6, desc: "终局 6 分" }),
  C({ id: "a3-palace", name: "宫殿", type: "civic", cost: { wood: 1, stone: 1, clay: 1, ore: 1, glass: 1 }, points: 8, desc: "终局 8 分" }),
  C({ id: "a3-hallc", name: "市政厅", type: "civic", cost: { stone: 3, ore: 1 }, points: 6, desc: "终局 6 分" }),
  C({ id: "a3-garden", name: "苑囿", type: "civic", cost: { wood: 2, clay: 1 }, points: 5, chain: "a2-aqua", desc: "终局 5 分。若已有水道则免费" }),
  C({ id: "a3-arena", name: "校场", type: "civic", cost: { stone: 1, ore: 2 }, points: 6, chain: "a1-altar", desc: "终局 6 分。若已有祭坛则免费" }),
  C({ id: "a3-arsenal", name: "军械库", type: "war", cost: { stone: 2, ore: 2 }, shields: 3, desc: "军事轨推进 3 格" }),
  C({ id: "a3-siege", name: "攻城营", type: "war", cost: { clay: 3, wood: 1 }, shields: 2, desc: "军事轨推进 2 格" }),
  C({ id: "a3-cavalry", name: "骑营", type: "war", cost: { wood: 1, ore: 2, glass: 1 }, shields: 3, chain: "a2-stable", desc: "推进 3 格。若已有马厩则免费" }),
  C({ id: "a3-works", name: "兵工厂", type: "war", cost: { wood: 1, ore: 1, glass: 1 }, shields: 2, desc: "军事轨推进 2 格" }),
  C({ id: "a3-port", name: "港口", type: "trade", cost: { wood: 1, glass: 1, ore: 1 }, tradePoints: "rawScore", desc: "终局每座原料建筑得 1 分与 1 金" }),
  C({ id: "a3-guildhall", name: "商会", type: "trade", cost: { glass: 1, paper: 1, clay: 1 }, tradePoints: "goodsScore", desc: "终局每座工艺建筑得 2 分与 1 金" }),
  C({ id: "a3-lighthouse", name: "灯塔", type: "trade", cost: { stone: 1, glass: 1 }, tradePoints: "tradeScore", desc: "终局每座商贸建筑得 1 分与 1 金" }),
  C({ id: "a3-chamber", name: "金库", type: "trade", gainCoins: 8, points: 3, desc: "立即获得 8 金，终局 3 分" }),
];

const GUILDS = [
  C({ id: "g-craft", name: "工匠行会", type: "guild", cost: { ore: 2, clay: 1, wood: 1 }, guild: "raw", desc: "终局：双方中原料建筑较多的一方，每座原料得 2 分" }),
  C({ id: "g-trade", name: "商贾行会", type: "guild", cost: { glass: 1, paper: 1, ore: 1 }, guild: "goods", desc: "终局：双方中工艺建筑较多的一方，每座工艺得 2 分" }),
  C({ id: "g-mind", name: "哲人行会", type: "guild", cost: { clay: 2, paper: 1, glass: 1 }, guild: "science", desc: "终局：双方中学术建筑较多的一方，每座学术得 2 分" }),
  C({ id: "g-war", name: "将帅行会", type: "guild", cost: { ore: 2, stone: 1, clay: 1 }, guild: "war", desc: "终局：双方中军事建筑较多的一方，每座军事得 2 分" }),
  C({ id: "g-ship", name: "船东行会", type: "guild", cost: { wood: 2, glass: 1, paper: 1 }, guild: "rawgoods", desc: "终局：原料与工艺合计较多的一方，每座相关建筑得 1 分" }),
  C({ id: "g-build", name: "营造行会", type: "guild", cost: { stone: 2, clay: 1, wood: 1 }, guild: "wonder", desc: "终局：双方中已建成奇迹较多的一方，每座奇迹得 2 分" }),
];

const WONDERS = [
  { id: "w-star", name: "观星台", cost: { stone: 1, wood: 1, glass: 1 }, points: 3, extraTurn: true, desc: "建成后再行动一次。终局 3 分" },
  { id: "w-harbor", name: "大港", cost: { wood: 2, glass: 1 }, points: 3, gainCoins: 6, desc: "立即获得 6 金。终局 3 分" },
  { id: "w-camp", name: "虎帐", cost: { clay: 2, wood: 1 }, points: 2, shields: 2, desc: "军事轨推进 2 格。终局 2 分" },
  { id: "w-academy", name: "太学", cost: { wood: 1, paper: 2, ore: 1 }, points: 2, sciencePick: true, desc: "自选一种尚未拥有的学术符号。终局 2 分" },
  { id: "w-vault", name: "府库", cost: { stone: 2, ore: 1 }, points: 4, gainCoins: 4, desc: "立即获得 4 金。终局 4 分" },
  { id: "w-atelier", name: "尚坊", cost: { clay: 1, paper: 1, glass: 1 }, points: 2, produceChoice: ["glass", "paper"], desc: "每回合自选产出玻璃或纸草。终局 2 分" },
  { id: "w-keep", name: "镇城", cost: { stone: 2, clay: 1, ore: 1 }, points: 1, shields: 3, desc: "军事轨推进 3 格。终局 1 分" },
  { id: "w-temple", name: "宗庙", cost: { wood: 1, clay: 1, paper: 1 }, points: 5, desc: "终局 5 分" },
];

const CAPITALS = [
  C({ id: "cap-xuan", name: "玄城", type: "raw", produce: { stone: 1 }, desc: "都城：每回合产出 1 石料" }),
  C({ id: "cap-cang", name: "沧城", type: "raw", produce: { wood: 1 }, desc: "都城：每回合产出 1 木材" }),
];

const AGE_LAYOUTS = {
  1: { widths: [2, 3, 4, 5, 6], invert: false },
  2: { widths: [6, 5, 4, 3, 2], invert: true },
  3: { widths: [2, 3, 4, 5, 6], invert: false },
};
