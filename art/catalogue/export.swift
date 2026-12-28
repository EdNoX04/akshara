import Foundation

// Writes the app's own catalogue and source notes to a JSON file for the website's
// "The texts" page, so that the page can't say something the app doesn't.
// Works for adults aren't in version 1.0, so they aren't exported.
struct L: Encodable { let en: String; let hi: String; let ta: String
    init(_ t: Trilingual) { en = t.en; hi = t.hi ?? t.en; ta = t.ta ?? t.en }
    init(_ e: String, _ h: String, _ t: String) { en = e; hi = h; ta = t } }
struct Shelf: Encodable { let id, sa, iast: String; let title, gloss: L }
struct Item: Encodable { let id, shelf, sa, iast, status: String; let title, meaning, extent, dating: L; let verses: Int?; let englishOnly: Bool; let source: L? }
struct Out: Encodable { let shelves: [Shelf]; let works: [Item] }
func field(_ w: Work, _ k: KeyPath<LocalizedWork, (text: String, isFallback: Bool)>) -> L {
    L(w.localized(.en)[keyPath: k].text, w.localized(.hi)[keyPath: k].text, w.localized(.ta)[keyPath: k].text)
}
/// The epics are kept in passages, so their verses are counted by the numbers printed in the Sanskrit.
func count(_ id: String, _ text: SacredText?) -> Int? {
    guard let text, SacredText.epics.contains(id) else { return SacredText.verseCounts[id] }
    let mark = try! NSRegularExpression(pattern: "॥\\s*[०-९]+\\s*॥")
    return text.sections.flatMap(\.verses).reduce(0) { $0 + mark.numberOfMatches(in: $1.devanagari, range: NSRange($1.devanagari.startIndex..., in: $1.devanagari)) }
}
let works = Corpus.works.filter { $0.maturity == .general }
let out = Out(
    shelves: Division.allCases.map { Shelf(id: $0.rawValue, sa: $0.devanagari, iast: $0.iast, title: L($0.title), gloss: L($0.gloss)) },
    works: works.map { w in
        let text = SacredText.verseCounts[w.id] == nil ? nil : SacredText.text(for: w.id)
        return Item(id: w.id, shelf: w.division.rawValue, sa: w.devanagari, iast: w.iast, status: w.status.rawValue,
                    title: field(w, \.title), meaning: field(w, \.meaning), extent: field(w, \.extent), dating: field(w, \.dating),
                    verses: count(w.id, text), englishOnly: text.map { $0.sections.allSatisfy { $0.verses.allSatisfy { $0.translation.hi == nil } } } ?? false, source: text.map { L($0.provenance) })
    })
let e = JSONEncoder(); e.outputFormatting = [.sortedKeys, .withoutEscapingSlashes, .prettyPrinted]
try! e.encode(out).write(to: URL(fileURLWithPath: CommandLine.arguments[1]))

// Copy.swift names the app theme; the export has no use for it.
enum Cloth { case none; var name: Trilingual { Trilingual("", hi: "", ta: "") } }
