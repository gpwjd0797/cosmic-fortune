# Zi Wei engine: applied conventions

This module is a calculation adapter around `iztro@2.6.5`, not a claim that one Zi Wei school is universally correct. `generateZiweiChart()` records the selected rules in its result so later API clients can inspect them.

## Calendar input

- `kor-lunar@1.7.0` is used to validate and convert Korean solar/lunar dates, including leap-month existence. Its repository identifies the calendar data as derived from Korean Astronomy and Space Science Institute (KASI) public data with a 2025-05-20 basis date; later official data revisions might not be included. Coverage is bounded, so dates outside the library range are rejected.
- The KASI public API itself identifies lunar date, leap-month flag and year stem-branch among its returned data: https://www.data.go.kr/data/15012679/openapi.do
- The normalized date is passed to iztro as a Gregorian date, which its documentation recommends for chart generation. The engine compares iztro's resulting lunar date with `kor-lunar`; a disagreement stops time-dependent chart output.
- The service currently has Korea-specific calendar data. A birthplace outside Korea adds an uncertainty and returns a partial result.

## Zi Wei rules

- Algorithm: iztro `default` (the alternative `zhongzhou` algorithm is not selected).
- Solar-year boundary: iztro `yearDivide: normal` (lunar new year; not exact Li Chun).
- Leap lunar month: `fixLeap: true`. Days 1–15 of the leap month are assigned to the regular month of the same number; day 16 onward is assigned to the next month. This is iztro's documented convention, not a universal school rule.
- Zi hour: index 0 is early Zi (00:00–00:59), index 12 is late Zi (23:00–23:59). Late Zi retains the entered civil date (`dayDivide: current`). A different late-Zi day-boundary school may differ.
- Palace, five-elements bureau and star arrangement are delegated to iztro's documented default star-placement algorithm. We validate the returned twelve unique branches and fourteen major stars, but have not cross-checked a complete chart against a qualified independent chart source.
- Birth-year four transformations use the table documented by iztro as following *The Complete Book of Zi Wei Dou Shu*: 甲 廉貞/破軍/武曲/太陽; 乙 天機/天梁/紫微/太陰; 丙 天同/天機/文昌/廉貞; 丁 太陰/天同/天機/巨門; 戊 貪狼/太陰/右弼/天機; 己 武曲/貪狼/天梁/文曲; 庚 太陽/武曲/太陰/天同; 辛 巨門/太陽/文曲/文昌; 壬 天梁/紫微/左輔/武曲; 癸 破軍/巨門/太陰/貪狼. The documentation explicitly notes that schools differ: https://docs.iztro.com/en_US/learn/mutagen
- Major limits follow the documented Yang male/Yin female forward, Yin male/Yang female backward, ten years per palace rule. Ages and years are taken from iztro's `decadalList()` under `ageDivide: normal`. Gender not selected means no major-limit direction or periods are returned.

### Major-limit (大限) calculation details

The engine delegates generation of period ages, stems, branches, and palace sequence to `iztro@2.6.5` (`astro`'s `decadalList()`). The project-owned `majorLimitDirection()` derives direction from the birth-year heavenly-stem polarity and selected gender; `normalizeMajorLimits()` converts the library's records into project types and matches each record's earthly branch to the normalized natal palace. It does not generate or adjust decade boundaries itself.

- **Direction:** Yang-year male and Yin-year female go forward; Yin-year male and Yang-year female go backward. The installed iztro source uses the polarity of the birth-year earthly branch to determine this. In the sexagenary cycle a valid year stem and branch have matching polarity; the project calculates it from the parsed year stem. A malformed or mismatched stem-branch pair is rejected by the existing ganzhi parser.
- **Start age:** the installed iztro table says the number of the five-elements bureau is the starting *nominal age* (虛歲): Water 2, Wood 3, Metal 4, Earth 5, Fire 6. The first interval is `[start, start + 9]`, and each following palace adds ten years. Intervals are inclusive; for example a bureau 3 chart has 3–12, 13–22, 23–32, and so on. This is not a calculation in completed years of age (만 나이).
- **Year range:** iztro derives each displayed year range from the lunar birth year as `[lunarBirthYear + startAge - 1, lunarBirthYear + endAge - 1]`. This mapping is inherited as supplied by the package.
- **Palace sequence:** the first period starts at the natal Life Palace. Each next decade advances one branch/palace in the selected direction and wraps after the twelfth palace. The source package's `decadalList()` sorts its 12 palace records by the age-range starting value before returning them.
- **Input unavailable:** a missing birth time does not produce a major-limit sequence; the chart returns a partial result with no time-dependent palaces or periods. If gender is unspecified, the project withholds the direction and periods rather than guessing.

These details are confirmed against the installed package source (`node_modules/iztro/lib/astro/palace.js`, `FunctionalAstrolabe.js`, and `data/constants.js`) and checked for adapter consistency by `__tests__/major-limits.test.ts`. They are not an independent validation of a school's rules or of an actual reference chart. Other schools and age/year-boundary conventions may differ; no alternate convention is silently applied here.

## Life palace, body palace, bureau, and twelve-palace mapping

The project does not implement these four calculations independently. `chart-generator.ts` calls `astro.withOptions()` from `iztro@2.6.5`, then `palaces.ts` normalizes and validates the returned fields. These notes describe the installed iztro implementation, not a claim that all Zi Wei schools use one universal rule.

- **Clock adapter (project-owned):** `toZiweiTimeIndex()` maps 00:00–00:59 to early Zi index 0, 01:00–02:59 to Chou index 1, then each two-hour branch in order, 21:00–22:59 to Hai index 11, and 23:00–23:59 to late Zi index 12. iztro treats indices 0 and 12 as Zi branch; `dayDivide: current` retains the entered civil date for late Zi.
- **Life/body palace (iztro-owned):** iztro's `getSoulAndBody()` starts from Yin palace as index 0, advances by the lunar month index, then subtracts the birth-time branch index for the life palace and adds it for the body palace, modulo 12. The time branch for both early and late Zi is Zi. The lunar month index includes iztro's `fixLeap` policy when enabled.
- **Life-palace stem (iztro-owned):** iztro obtains the year stem under its configured `yearDivide: normal`, uses its Tiger-ruling (`五虎遁`) starting stem for Yin, then advances by the life-palace index. The returned stem-branch pair is used for the bureau calculation; it is not the birth-year ganzhi.
- **Five-elements bureau (iztro-owned, project parser):** iztro computes the bureau from the life-palace stem and branch. Its bundled mnemonic assigns stem numbers 甲乙=1, 丙丁=2, 戊己=3, 庚辛=4, 壬癸=5; branch numbers 子丑午未=1, 寅卯申酉=2, 辰巳戌亥=3. Add the numbers and repeatedly subtract 5 while the total exceeds 5. Remainders 1, 2, 3, 4, 5 map to 木三局, 金四局, 水二局, 火六局, 土五局. Project `parseFiveElementsBureau()` only parses that result and verifies the element/number pair; it does not recompute it from the life-palace stem and branch.
- **Twelve palaces (iztro-owned, project structural check):** iztro places palace names on the twelve branches. In branch order moving backward from life palace, the sequence is life, siblings, spouse, children, wealth, health, travel, friends, career, property, spirit, parents. Project `normalizePalaces()` requires twelve entries, twelve unique branch indices, and agreement between the named life/body palace and iztro's life/body branch fields.
- **Unknown birth time:** the project deliberately returns no life palace, body palace, bureau, or twelve-palace arrangement. It does not substitute noon or another clock time.

## Fourteen major stars and natal four transformations

The project does not calculate star locations itself. `chart-generator.ts` asks `iztro@2.6.5` to generate the chart; `main-stars.ts` translates the 14 recognized Korean star names into stable project IDs and branch indices, and rejects a result unless it contains exactly 14 unique recognized major stars. `transformations.ts` looks up the birth-year-stem row in `rules.ts`, then `main-stars.ts` resolves the target star and its palace. Supporting transformation stars (文昌, 文曲, 左輔, 右弼) are searched in iztro's other star groups.

The installed implementation describes the following placement rules in `node_modules/iztro/lib/star/location.js` and `node_modules/iztro/lib/star/majorStar.js`. Indices start at 寅 and wrap around 12 branches. For lunar day `D` and bureau number `N`, iztro finds the smallest nonnegative adjustment `k` for which `(D + k)` is divisible by `N`, calculates quotient `q = (D + k) / N`, and sets the 紫微 index to `q - 1`; it then moves by `k` indices in the direction selected by the parity of `k` (even: forward, odd: backward). 天府 is placed at the opposite index (`12 - 紫微 index`, modulo 12). This is iztro's documented convention, not independently established as universal.

From 紫微, iztro places its group in the reverse direction: 紫微 at 0, 天機 at -1, 太陽 at -3, 武曲 at -4, 天同 at -5, and 廉貞 at -8. From 天府, it places the other group forward: 天府 at 0, 太陰 at +1, 貪狼 at +2, 巨門 at +3, 天相 at +4, 天梁 at +5, 七殺 at +6, and 破軍 at +10. Empty offsets in the sequences remain empty. Star-to-branch indices are normalized by the project to 子=0 through 亥=11.

`rules.ts` contains the project's ten-stem 化祿/化權/化科/化忌 target table (in that order), and `iztro` assigns the same four natal mutagen marks to the corresponding stars in its default chart. The table currently recorded in code is:

| Birth-year stem | 化祿 | 化權 | 化科 | 化忌 |
| --- | --- | --- | --- | --- |
| 甲 | 廉貞 | 破軍 | 武曲 | 太陽 |
| 乙 | 天機 | 天梁 | 紫微 | 太陰 |
| 丙 | 天同 | 天機 | 文昌 | 廉貞 |
| 丁 | 太陰 | 天同 | 天機 | 巨門 |
| 戊 | 貪狼 | 太陰 | 右弼 | 天機 |
| 己 | 武曲 | 貪狼 | 天梁 | 文曲 |
| 庚 | 太陽 | 武曲 | 太陰 | 天同 |
| 辛 | 巨門 | 太陽 | 文曲 | 文昌 |
| 壬 | 天梁 | 紫微 | 左輔 | 武曲 |
| 癸 | 破軍 | 巨門 | 太陰 | 貪狼 |

The project-level table and output are compared with the installed iztro chart in tests. Because both use the same package's default convention, that is an implementation-consistency check, not an independent chart validation. Ziwei schools may use different star placements or transformation tables; neither the code label nor the tests establish that this table is the sole or most authoritative school. No independent reference charts were added for this audit.

The in-repository tests for these items verify the project's adapter against installed iztro behavior and check structural invariants. They do not independently verify the tradition's historical or school-specific accuracy. No A-grade reference chart is currently available, so independent accuracy remains UNVERIFIED.

## Time and place uncertainty

- Birth clock is treated as birthplace local civil time. The current STEP 3 `BirthProfile` can carry `timezone`, latitude and longitude, but city suggestions do not verify them. This module never guesses coordinates/timezone and does not apply true-solar-time correction.
- A null timezone or a non-Korean jurisdiction marks the result `partial`; timezone is recorded but is not used to move the entered local clock to another zone.
- Unknown birth time never becomes noon or midnight. Only date and birth-year stem-branch data plus the four transformation target stars are returned; palace locations, life/body palace, bureau, major stars and major limits remain unavailable.
- With unspecified gender, both gender charts are compared. If shared natal placements differ, time-dependent chart details are withheld. Major limits are always omitted without explicit gender.

## Validation status

Automated tests cover calendar sample conversions, leap-month validation, time-index boundaries, data shapes and missing-time handling. They establish conversion behavior and structural consistency, not independent astrological correctness. The returned `isIndependentlyChartVerified` is always `false` until qualified reference charts are added and independently reviewed.

## Sources

- KASI public lunar-solar calendar API: https://www.data.go.kr/data/15012679/openapi.do
- `kor-lunar` source, documented data basis, range, and MIT license: https://github.com/kahyou22/kor-lunar-js
- iztro quick start, version, API and leap-month convention: https://docs.iztro.com/en_US/quick-start
- iztro documented placement rules and major-limit direction: https://docs.iztro.com/en_US/learn/setup
- iztro transformation table and its note that schools differ: https://docs.iztro.com/en_US/learn/mutagen
