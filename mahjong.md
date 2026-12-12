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
