/** Conversor mínimo Markdown <-> HTML para o editor (negrito, itálico, títulos, listas). */
function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function inline(s: string) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>");
}

export function mdToHtml(md: string): string {
  const lines = md.split("\n");
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  const close = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const line of lines) {
    const ul = line.match(/^\s*[-•]\s+(.*)/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)/);
    if (ul) {
      if (list !== "ul") {
        close();
        out.push("<ul>");
        list = "ul";
      }
      out.push(`<li>${inline(ul[1] ?? "")}</li>`);
      continue;
    }
    if (ol) {
      if (list !== "ol") {
        close();
        out.push("<ol>");
        list = "ol";
      }
      out.push(`<li>${inline(ol[1] ?? "")}</li>`);
      continue;
    }
    close();
    if (/^###\s+/.test(line)) out.push(`<h3>${inline(line.replace(/^###\s+/, ""))}</h3>`);
    else if (/^##?\s+/.test(line)) out.push(`<h2>${inline(line.replace(/^##?\s+/, ""))}</h2>`);
    else if (line.trim() === "") out.push("<p><br></p>");
    else out.push(`<p>${inline(line)}</p>`);
  }
  close();
  return out.join("");
}

export function htmlToMd(html: string): string {
  if (typeof document === "undefined") return html;
  const root = document.createElement("div");
  root.innerHTML = html;
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    if (!(node instanceof HTMLElement)) return "";
    const kids = Array.from(node.childNodes).map(walk).join("");
    switch (node.tagName) {
      case "STRONG":
      case "B":
        return kids.trim() ? `**${kids}**` : kids;
      case "EM":
      case "I":
        return kids.trim() ? `*${kids}*` : kids;
      case "H1":
      case "H2":
        return `## ${kids}\n`;
      case "H3":
        return `### ${kids}\n`;
      case "BR":
        return "";
      case "LI":
        return kids;
      case "UL":
        return Array.from(node.children).map((li) => `- ${walk(li)}`).join("\n") + "\n";
      case "OL":
        return Array.from(node.children).map((li, i) => `${i + 1}. ${walk(li)}`).join("\n") + "\n";
      case "P":
      case "DIV":
        return `${kids}\n`;
      default:
        return kids;
    }
  };
  return Array.from(root.childNodes)
    .map(walk)
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\n$/, "");
}
