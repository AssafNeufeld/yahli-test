const svg = (body, label) =>
  '<svg viewBox="0 0 260 200" role="img" aria-label="' +
  label +
  '">' +
  body +
  "</svg>";
const line = (x, y, a, b, color = "white", width = 2) =>
  `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${width}"/>`;
const label = (x, y, t, size = 16) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="white">${t}</text>`;
export function figure(data, interactive = false) {
  if (!data) return "";
  let [kind, x, y, a, b] = data,
    body = "";
  if (kind === "grid") {
    for (let i = -5; i <= 5; i++) {
      let color = i ? "#53669a" : "white",
        u = 130 + i * 16,
        v = 100 - i * 16;
      body += line(u, 15, u, 185, color) + line(45, v, 215, v, color);
      if (i) body += label(u, 113, i, 11) + label(119, v + 4, i, 11);
    }
    body += label(228, 105, "x") + label(130, 12, "y");
    if (a != null)
      body += `<rect x="${130 + 16 * x}" y="${100 - 16 * b}" width="${16 * (a - x)}" height="${16 * (b - y)}" fill="#18ffe733" stroke="#5fffe2" stroke-width="3"/>`;
    else
      body += `<circle cx="${130 + 16 * x}" cy="${100 - 16 * y}" r="6" fill="gold" stroke="#162153"/>`;
    return svg(body, "מערכת צירים, כל משבצת היא יחידה");
  }
  if (kind === "triangle") {
    let n = ["A", "B", "C"];
    return svg(
      line(130, 25, 38, 163) +
        line(38, 163, 222, 163) +
        line(222, 163, 130, 25) +
        line(75, 88, 93, 100, "gold", 4) +
        line(167, 100, 185, 88, "gold", 4) +
        label(130, 19, n[x]) +
        label(30, 180, n[(x + 1) % 3]) +
        label(230, 180, n[(x + 2) % 3]),
      "משולש עם שתי שוקיים מסומנות",
    );
  }
  if (kind === "cross") {
    let dy = Math.sin((x * Math.PI) / 180) * 112,
      dx = Math.cos((x * Math.PI) / 180) * 112;
    body =
      line(12, 100, 248, 100) + line(130 - dx, 100 + dy, 130 + dx, 100 - dy);
    let controls = "";
    ["א", "ב", "ג", "ד"].forEach((letter, i) => {
      let angle = ((x / 2 + i * 90) * Math.PI) / 180,
        u = 130 + 77 * Math.cos(angle),
        v = 100 - 77 * Math.sin(angle);
      if (interactive)
        controls += `<button data-pick="${letter}" style="left:${u / 2.6}%;top:${v / 2}%">${letter}</button>`;
      else body += label(u, v + 6, letter, 21);
    });
    return (
      '<div class="cross">' +
      svg(body, "שני ישרים נחתכים") +
      controls +
      "</div>"
    );
  }
  return (
    '<div dir="ltr">' +
    x
      .map(
        (v, i) =>
          '<span class="cell">' +
          (kind === "table" ? "<small>" + (i + 1) + "</small>" : "") +
          v +
          "</span>",
      )
      .join("") +
    (kind === "pyramid"
      ? '<br><span class="cell">?</span><span class="cell">?</span><br><span class="cell">?</span>'
      : "") +
    "</div>"
  );
}
export function fmt(value) {
  let s = String(value);
  if (s.startsWith("!")) {
    let rays = [
      [0, 60, 180, 240],
      [0, 60, 180, 240],
      [0, 60, 120],
      [0, 60, 155, 235],
    ][+s[1]];
    const point = (d) => [
      130 + 95 * Math.cos((d * Math.PI) / 180),
      100 - 95 * Math.sin((d * Math.PI) / 180),
    ];
    let body = [0, s === "!0" || s === "!2" ? 1 : 2]
      .map(
        (j) =>
          '<polygon fill="#ff637b" points="130,100 ' +
          point(rays[j]) +
          " " +
          point(rays[j + 1]) +
          '"/>',
      )
      .join("");
    return svg(
      body + rays.map((d) => line(130, 100, ...point(d))).join(""),
      "שרטוט זוויות " + (1 + Number(s[1])),
    );
  }
  if (s.startsWith("@"))
    return figure(["grid", ...s.slice(1).split(",").map(Number)]);
  if (!/[א-ת#]/.test(s)) return '<bdi dir="ltr">' + s + "</bdi>";
  return s.replace(/#([^#]+)#/g, '<bdi dir="ltr">$1</bdi>');
}
