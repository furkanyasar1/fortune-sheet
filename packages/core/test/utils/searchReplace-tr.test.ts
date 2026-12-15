import { Cell, Context } from "../../src";
import { defaultContext } from "../../src/context";
import {
  getSearchIndexArr,
  replace,
  replaceAll,
} from "../../src/modules/searchReplace";

// Turkish case folding in find/replace (PATCH(karahan-excel)): i, ı, I and İ are one letter when
// the search ignores case. Ported from karahan-excel's
// frontend/src/sections/workbook/engine/tr-search.test.ts.

type Modes = { regCheck: boolean; wordCheck: boolean; caseCheck: boolean };

const SUBSTRING: Modes = {
  regCheck: false,
  wordCheck: false,
  caseCheck: false,
};
const WORD: Modes = { ...SUBSTRING, wordCheck: true };
const REGEX: Modes = { ...SUBSTRING, regCheck: true };
const CASE: Modes = { ...SUBSTRING, caseCheck: true };

const cell = (v: string | number): Cell => ({ v, m: String(v) });

// One column of the given values.
function column(values: (string | number)[]): (Cell | null)[][] {
  return values.map((v) => [cell(v)]);
}

function find(
  values: (string | number)[],
  text: string,
  modes: Modes = SUBSTRING
): number[] {
  const data = column(values);
  const range = [{ row: [0, data.length - 1], column: [0, 0] }];
  return getSearchIndexArr(text, range as any, data, modes).map(
    (hit: { r: number }) => hit.r
  );
}

function contextWith(values: string[]): {
  ctx: Context;
  data: (Cell | null)[][];
} {
  const data = column(values);
  const ctx = defaultContext({} as any);
  ctx.luckysheetfile = [
    { id: "s1", name: "S", order: 0, status: 1, data },
  ] as any;
  ctx.currentSheetId = "s1";
  ctx.allowEdit = true;
  ctx.lang = "en";
  return { ctx, data };
}

describe("Turkish case-insensitive search", () => {
  const DATA = [
    "HALİT YILMAZ",
    "LOJİSTİK",
    "ISI",
    "ısı",
    "LINUX",
    "Şükrü Çağlar",
    "isi",
  ];

  it("finds dotted capital İ from a lowercase i", () => {
    expect(find(DATA, "halit")).toEqual([0]);
    expect(find(DATA, "lojistik")).toEqual([1]);
  });

  it("keeps ISI and ısı equal, and treats every i-letter as one (loose fold)", () => {
    expect(find(DATA, "ısı")).toEqual([2, 3, 6]);
    expect(find(DATA, "ISI")).toEqual([2, 3, 6]);
  });

  it("still finds ASCII capitals from a lowercase query", () => {
    expect(find(DATA, "linux")).toEqual([4]);
  });

  it("folds the other Turkish letters", () => {
    expect(find(DATA, "şükrü çağ")).toEqual([5]);
  });

  it("matches a whole cell regardless of the i-letters", () => {
    expect(find(DATA, "lojistik", WORD)).toEqual([1]);
    expect(find(DATA, "halit", WORD)).toEqual([]);
    expect(find(DATA, "halit yılmaz", WORD)).toEqual([0]);
  });

  it("applies the fold in wildcard mode", () => {
    expect(find(DATA, "lojis*", REGEX)).toEqual([1]);
    expect(find(DATA, "hali?", REGEX)).toEqual([0]);
  });

  it("leaves case-sensitive search exact", () => {
    expect(find(DATA, "halit", CASE)).toEqual([]);
    expect(find(DATA, "HALİT", CASE)).toEqual([0]);
  });

  it("still finds numbers, including zero", () => {
    expect(find([0, 120, "x"], "0")).toEqual([0, 1]);
  });

  it("replaceAll rewrites the matched text, not only counts it", () => {
    const { ctx, data } = contextWith([
      "HALİT YILMAZ",
      "Halit Bey",
      "LOJİSTİK",
    ]);
    replaceAll(ctx, "halit", "Ali", SUBSTRING);
    expect(data.map((row) => row[0]?.v)).toEqual([
      "Ali YILMAZ",
      "Ali Bey",
      "LOJİSTİK",
    ]);
  });

  it("replace rewrites the first match", () => {
    const { ctx, data } = contextWith(["LOJİSTİK A.Ş."]);
    replace(ctx, "lojistik", "Nakliye", SUBSTRING);
    expect(data[0][0]?.v).toBe("Nakliye A.Ş.");
  });
});
