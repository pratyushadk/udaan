import type { Metadata } from "next";
import { IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

const serif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Udaan Learning Workspace",
  description: "Udaan Learning Clubs workspace for session notes, briefings, and the next focus.",
};

const stripExtensionAttributes = `
(function () {
  function unwanted(name) {
    return name.indexOf("bis_") === 0;
  }
  var setAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (unwanted(String(name))) return;
    return setAttribute.call(this, name, value);
  };
  function strip(node) {
    if (!node || node.nodeType !== 1 || !node.attributes) return;
    var drop = [];
    for (var i = 0; i < node.attributes.length; i++) {
      if (unwanted(node.attributes[i].name)) drop.push(node.attributes[i].name);
    }
    for (var j = 0; j < drop.length; j++) node.removeAttribute(drop[j]);
  }
  function walk(node) {
    strip(node);
    var children = node.children;
    if (!children) return;
    for (var i = 0; i < children.length; i++) walk(children[i]);
  }
  new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var mutation = mutations[i];
      if (mutation.type === "attributes") strip(mutation.target);
      var added = mutation.addedNodes;
      for (var j = 0; added && j < added.length; j++) {
        if (added[j].nodeType === 1) walk(added[j]);
      }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true });
  walk(document.documentElement);
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${sans.variable} ${serif.variable} bg-paper font-sans text-ink antialiased`}>
        {children}
        <script dangerouslySetInnerHTML={{ __html: stripExtensionAttributes }} />
      </body>
    </html>
  );
}
