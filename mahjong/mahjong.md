# Mahjong URLs
## Mahjong App
- https://kurt-crockett.github.io/ai/mahjong/mahjong.html
- https://tinyurl.com/4hs6e6xk
  ## Mahjong Install App
- https://kurt-crockett.github.io/ai/mahjong/installapp.html
- https://tinyurl.com/jhthtxjx

- ## Mahjong How to Use App
- https://kurt-crockett.github.io/ai/mahjong/howtouseapp.html
- https://tinyurl.com/2t4rfkxm

### TinyURL (FREE)
- https://tinyurl.com

# Mahjong Hand Finder – Pattern Format

The pattern format can now handle every rule I listed. I tested each one with made-up hands: the patterns read correctly, the scoring added up, and they displayed correctly on the card view. A test pattern with the wrong number of tiles got a clear error.

## Card rules

| Card rule | How to write it |
|---|---|
| "-or-" alternatives / "Any 1 or 2 Suits" | `222/1 444/1 6666/1 8888/1 -or- 222/1 444/1 6666/2 8888/2` |
| Kongs match pair / "Pair 3, 6 or 9" | `FF 369p/1 pppp/2 pppp/3 p=3,6,9` |
| Any 2 numbers in one suit | `ppppp/1 qqqqq/1 DDDD/2` (`p` and `q` are always different numbers) |
| Opposite dragon | Give the dragon its own suit tag, e.g. `99/1 DDDD/2` |
| Any wind, any dragon | `FFF wwww FFF yyyy` |
| 7 consecutive numbers | Letters now run `a` to `i`, e.g. `aa/1 bb/1 … gg/1` |
| Quints | `11111/1` works; the fifth tile is filled by a joker |
| Number with matching dragon | `aD/1 aD/2 aD/3` |

## How they display

On the card view, these show the way the card prints them. For example, `369p` with `p=3,6,9` shows as **3369**, "any dragon" shows as **D**, and "-or-" appears between the two versions. When a hand matches one way of making it, the tiles shown under it are for that way.

## More information

The full list is in **"How to write a hand"** in the app. The updated `mahjong.html` is in your MahjongHandFinder folder and on the published page.

## Next step

When you've typed your card's hands into **Edit hands**, or into a text file, send them to me. I'll check every line, fix anything that won't load, and build `mahjong_hands.json` with the rows, pages and section order filled in.

## How to write a hand

The card loads from `mahjong_hands.json`. Each hand there looks like this, grouped into sections:

```json
{"name": "Year mix", "pattern": "FF 2026/1 2222/2 6666/3", "concealed": false, "points": 25}
```

Use **Open JSON file** to load your own file from your phone, or edit the text in **Edit hands**.

In the text box: one hand per line, `Name | pattern | X or C | points`. A line starting with `#` starts a new section (like a card heading).

### Patterns

The pattern is groups separated by spaces, 14 tiles in all. A suit tag after a slash says which suit a group uses: groups tagged `/1` share one suit, and `/1`, `/2`, `/3` are always different suits. The app tries every suit.

- `1`–`9`: fixed numbers, e.g. `222/1`
- `a b c d e f g h i`: consecutive numbers. If `a` is 4, `b` is 5… e.g. `aaa/1 bbbb/1`. Limit the start with `n=1,3,5`. Shown on the card as 1 2 3…
- `p` and `q`: "any number", the same everywhere it appears, e.g. kongs that match a pair: `FF 369p/1 pppp/2 pppp/3 p=3,6,9`. `p` and `q` are always different numbers: `ppppp/1 qqqqq/1 DDDD/2`
- `D`: the dragon that matches the group's suit (Crak → Red, Bam → Green, Dot → Soap). For an opposite dragon, give it a different suit tag than the numbers: `99/1 DDDD/2`
- `y`: any one dragon; `w`: any one wind, e.g. `FFF wwww FFF yyyy`
- `R` red, `G` green, `0` soap (also the zero in a year, e.g. `2026/1`)
- `N E W S`: winds; `F`: flower. Quints like `11111/1` work; the fifth tile has to be a joker.
- `-or-` between two patterns makes one hand with two ways to make it, e.g. `222/1 444/1 6666/1 8888/1 -or- 222/1 444/1 6666/2 8888/2`. Use this for "Any 1 or 2 Suits".

### Jokers

Jokers only count in groups of 3 or more of the same tile, so singles, pairs and mixed groups like `NEWS` or `2026` need real tiles.

### Description

Each hand can have a `"description"`, like `"Any 2 Suits"`. It shows in blue after the pattern. In the text box it is the 5th field:

```
Year mix | FF 2026/1 2222/2 6666/3 | X | 25 | Any 3 Suits
```

### Row

Each hand has a `"row"`, its line number within its section on the card (1 = first hand under the heading). Hands are shown in row order, and the text box keeps them in that order.

### Total rows

Each section has a `"totalrows"`, the number of hands under that heading. **Copy as JSON** fills it in for you.

### Page and section order

Each section has a `"page"` (which panel of the card it is on) and a `"sectionorder"` (its place in the list of sections, 1 = first). In the text box the page goes on the heading line, like `# 2026 | page 1`, and the section order is the order of the headings.

### Locking with a password

**Lock with password** makes a scrambled copy of your hands that can only be read with the password. Save it as `mahjong_hands.json` and share it. Whoever opens it is asked for the password once per browser session. Edits made while a locked card is open last only for that session.

# American Mahjong Tile Set

A standard American mahjong set has **152 tiles**.

| Category | Tiles | Copies of each | Total |
|---|---|---|---|
| **Bams** (bamboo) | 1–9 | 4 | 36 |
| **Craks** (characters) | 1–9 | 4 | 36 |
| **Dots** (circles) | 1–9 | 4 | 36 |
| **Winds** | North, East, West, South | 4 | 16 |
| **Dragons** | Red, Green, White (Soap) | 4 | 12 |
| **Flowers** | 8 different designs, all count as "Flower" | — | 8 |
| **Jokers** | Joker | 8 | 8 |
| **Total** | | | **152** |

## Notes

- **Suits:** 108 tiles — 27 different suit tiles with 4 of each.
- **Dragons:** each dragon goes with a suit — Red with Craks, Green with Bams, White (Soap) with Dots. Soap also counts as **0** in year hands like 2026.
- **Flowers:** the designs differ, but any flower can be used as any other.
- **Jokers:** unique to American mahjong. Some sets also include blank tiles or spares, which aren't used in play.
