import AppKit
import CoreText
// glyphs font text out.json  → outlines (bezier) of the shaped text, per glyph, 1000 units per em
// glyphs --sheet out.png font1 text1 font2 text2 ...
func font(_ p: String, _ size: CGFloat) -> CTFont {
  let d = CTFontManagerCreateFontDescriptorsFromURL(URL(fileURLWithPath: p) as CFURL) as! [CTFontDescriptor]
  return CTFontCreateWithFontDescriptor(d[0], size, nil)
}
let a = CommandLine.arguments
if a[1] == "--sheet" {
  let items = stride(from: 3, to: a.count, by: 2).map { (a[$0], a[$0+1]) }
  let W = 1500, rowH = 250
  let H = rowH * ((items.count + 2) / 3)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  let g = NSGraphicsContext(bitmapImageRep: rep)!; NSGraphicsContext.current = g
  NSColor(red: 0.55, green: 0.08, blue: 0.06, alpha: 1).setFill(); NSRect(x: 0, y: 0, width: W, height: H).fill()
  for (i, (f, t)) in items.enumerated() {
    let ft = font(f, 150)
    let s = NSAttributedString(string: t, attributes: [.font: ft, .foregroundColor: NSColor(red: 1, green: 0.85, blue: 0.6, alpha: 1)])
    s.draw(at: NSPoint(x: (i % 3) * 500 + 20, y: H - (i/3+1)*rowH + 30))
    NSAttributedString(string: URL(fileURLWithPath: f).lastPathComponent, attributes: [.font: NSFont.systemFont(ofSize: 13), .foregroundColor: NSColor.white]).draw(at: NSPoint(x: (i % 3) * 500 + 20, y: H - (i/3+1)*rowH + 8))
  }
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
  exit(0)
}
let ft = font(a[1], 1000)
let line = CTLineCreateWithAttributedString(NSAttributedString(string: a[2], attributes: [.font: ft]))
var out: [[String: Any]] = []
for run in CTLineGetGlyphRuns(line) as! [CTRun] {
  let n = CTRunGetGlyphCount(run)
  var gs = [CGGlyph](repeating: 0, count: n), ps = [CGPoint](repeating: .zero, count: n)
  CTRunGetGlyphs(run, CFRange(location: 0, length: n), &gs); CTRunGetPositions(run, CFRange(location: 0, length: n), &ps)
  let rf = (CTRunGetAttributes(run) as! [String: Any])["NSFont"] as! CTFont
  for i in 0..<n {
    guard let path = CTFontCreatePathForGlyph(rf, gs[i], nil) else { continue }
    var segs: [[Any]] = []
    path.applyWithBlock { e in
      let p = e.pointee; func q(_ k: Int) -> [Double] { [Double(p.points[k].x + ps[i].x), Double(p.points[k].y + ps[i].y)] }
      switch p.type {
      case .moveToPoint: segs.append(["M", q(0)])
      case .addLineToPoint: segs.append(["L", q(0)])
      case .addQuadCurveToPoint: segs.append(["Q", q(0), q(1)])
      case .addCurveToPoint: segs.append(["C", q(0), q(1), q(2)])
      case .closeSubpath: segs.append(["Z"])
      @unknown default: break
      }
    }
    out.append(["font": CTFontCopyPostScriptName(rf) as String, "x": Double(ps[i].x), "segs": segs])
  }
}
let w = CTLineGetTypographicBounds(line, nil, nil, nil)
try! JSONSerialization.data(withJSONObject: ["text": a[2], "advance": w, "glyphs": out]).write(to: URL(fileURLWithPath: a[3]))
print(a[2], "glyphs", out.count, "advance", w, Set(out.map { $0["font"] as! String }))
