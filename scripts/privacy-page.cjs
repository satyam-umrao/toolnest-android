// One source of policy text for Settings and the standalone public document.
const fs = require("node:fs");
const path = require("node:path");
const items = require("../lib/privacy.json");
const asset = (file) =>
  "data:image/png;base64," + fs.readFileSync(path.join(__dirname, "../assets", file)).toString("base64");
const escape = (value) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const email = "support@satyamumrao.in";
const contact = `<a href="mailto:${email}">${email}</a>`;
const updated = items[0][1].match(/^Updated ([^.]+)\./)[1];
const number = (i) => String(i + 1).padStart(2, "0");
const id = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const toc = items.map(([title], i) =>
  `<li><a href="#${id(title)}"><span>${number(i)}</span>${escape(title)}</a></li>`
).join("\n");
const sections = items.map(([title, text], i) => {
  const body = escape(text)
    .replaceAll(email, contact)
    .replace("com.technologies.toolnestai", "<code>com.technologies.toolnestai</code>")
    .replace(/\. (?=You can use|It also processes|The release disables|Bookmarks, settings|Hiding filenames|To erase all|Files may include|Never send|If you email|Your rights depend)/g, ". </p>\n<p>");
  return `<section id="${id(title)}" aria-labelledby="heading-${i}">
<h2 id="heading-${i}"><span aria-hidden="true">${number(i)}</span>${escape(title)}</h2>
<p>${body}</p>
</section>`;
}).join("\n");

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="description" content="Read the ToolNest privacy policy for Android. Learn how your files are processed, how to delete local copies and how to contact us.">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Privacy Policy | ToolNest for Android</title>
<link rel="icon" href="${asset("favicon.png")}">
<style>
:root{--bg:#f8f6ef;--sheet:#fffefa;--ink:#121c2e;--body:#394558;--muted:#596376;--line:#deded5;--green:#256245;--mint:#dff0c8;--focus:#116bce;--hero:#f2eedf}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--body);font:1.045rem/1.72 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere}
.wrap{width:min(1100px,91%);margin-inline:auto}
a{color:var(--green);text-decoration-thickness:1px;text-underline-offset:.2em}
a:hover{text-decoration-thickness:2px}
a:focus-visible,summary:focus-visible{outline:3px solid var(--focus);outline-offset:4px}
.skip{position:absolute;top:-100px;background:var(--sheet);padding:10px;z-index:3}
.skip:focus{top:8px}
header,footer,.brand,.contact,.eyebrow,h2,summary,nav a{display:flex;align-items:center}
header,footer,summary{justify-content:space-between;gap:1rem}
header{padding:24px 0}
.brand{color:var(--ink);font-size:1.45rem;font-weight:800;letter-spacing:-.055em;gap:9px}
.brand svg{width:36px;height:36px}
.contact{gap:9px;color:var(--ink);font-size:.9rem;font-weight:650;text-decoration:none;padding:10px 17px;border-radius:40px;background:var(--sheet);box-shadow:0 2px 6px #14202f0b}
.contact:hover,nav a:hover{background:var(--mint);color:var(--green)}
.hero{position:relative;isolation:isolate;overflow:hidden;background:var(--hero);border-radius:32px;padding:clamp(32px,5vw,62px)}
.copy{width:68%;position:relative;z-index:1}
.eyebrow,h3{font-size:.75rem;letter-spacing:.13em;text-transform:uppercase;font-weight:750;color:var(--green);gap:8px;margin:0}
h1,h2{color:var(--ink);line-height:1.13;letter-spacing:-.04em}
h1{font-size:clamp(3rem,6vw,4.8rem);margin:13px 0 17px;font-weight:770;letter-spacing:-.065em}
.lead{font-size:clamp(1rem,1.5vw,1.17rem);line-height:1.55;max-width:47ch;margin:0}
.date{font-size:.87rem;color:var(--muted);margin:22px 0 0;font-weight:550}
.art{width:35%;max-width:395px;position:absolute;right:2%;top:50%;transform:translateY(-50%);color:#bcb59c}
.art img{position:absolute;width:69%;left:15.5%;top:15.5%}
.art svg{display:block;width:100%}
.layout{display:grid;grid-template-columns:260px minmax(0,1fr);gap:clamp(24px,4vw,52px);align-items:start;margin:40px 0}
aside{position:sticky;top:18px;max-height:calc(100vh - 36px);overflow:auto;padding:12px 5px}
h3{margin:0 0 12px 12px;color:var(--muted)}
ol{list-style:none;margin:0;padding:0}
nav a{padding:10px 12px;text-decoration:none;color:var(--body);font-size:.9rem;font-weight:550;gap:12px;border-radius:12px;line-height:1.4}
nav span{color:var(--muted);font-size:.77rem;align-self:flex-start;line-height:1.75;font-variant-numeric:tabular-nums;flex:none}
details{display:none}
article{background:var(--sheet);padding:0 clamp(24px,4vw,52px);border-radius:28px}
section{scroll-margin-top:16px;padding:36px 0}
section+section{border-top:1px solid var(--line)}
h2{font-size:clamp(1.38rem,2.1vw,1.75rem);margin:0 0 17px;gap:13px}
h2 span{display:grid;place-items:center;min-width:38px;height:38px;font-size:.86rem;background:var(--mint);color:var(--green);border-radius:13px;letter-spacing:0}
section:target h2 span{background:#ffcc59;color:#182034}
p{margin:0}
p+p{margin-top:13px}
code{font-size:.89em}
footer{border-top:1px solid var(--line);padding:24px 0 36px;font-size:.88rem;color:var(--muted);flex-wrap:wrap}
footer a{font-weight:650}
@media(max-width:850px){
.layout{display:block;margin:18px 0 28px}aside{display:none}
details{display:block;background:var(--sheet);border-radius:20px;padding:0 19px;margin-bottom:15px}
summary{cursor:pointer;padding:14px 0;color:var(--ink);font-weight:650}
summary::-webkit-details-marker{display:none}
summary:after{content:"+";font-size:1.3rem}
details[open] summary:after{content:"−"}
details ol{padding-bottom:12px}
}
@media(max-width:640px){
body{font-size:1rem}.wrap{width:93%}header{padding:16px 3px}.brand{font-size:1.24rem;gap:6px}.brand svg{width:30px;height:30px}.contact{padding:10px 13px;font-size:.82rem}
.hero{border-radius:24px;padding:25px 21px}.copy{width:100%}.art{width:74px;right:9px;top:38px}
.art svg{visibility:hidden}.art img{width:76%;left:12%;top:12%}
h1{font-size:clamp(2rem,9.4vw,3.3rem);margin:24px 0 15px}
.eyebrow{font-size:.68rem}.date{margin-top:15px}article{border-radius:22px;padding:0 20px}
section{padding:27px 0}h2{gap:10px;line-height:1.2}h2 span{min-width:32px;height:32px;border-radius:11px;font-size:.76rem}
}
@media(prefers-color-scheme:dark){
:root{--bg:#0e1018;--sheet:#1b1f2d;--ink:#fcfcff;--body:#dce1eb;--line:#383f4e;--green:#acf0c3;--muted:#b2bbcd;--mint:#234733;--focus:#ffd37c;--hero:#24283a}
.art{color:#62677d}.art img{background:#f6f3eb;border-radius:50%}
}
@media print{
@page{margin:17mm}
:root{--bg:white;--sheet:white;--ink:black;--body:#181818;--muted:#444;--green:#17452a;--line:#bbb;--hero:white}
body{font-size:10.5pt;line-height:1.45}.wrap{width:auto}.layout{display:block;margin:0}
aside,details,.contact,.art,footer a,.skip{display:none}header,.hero,article,section,footer{padding:10px 0}.copy{width:100%}.lead{max-width:none}
h1{font-size:30pt;margin:6px 0}h2{font-size:15pt;margin-bottom:7px}h2 span{height:auto;min-width:auto}
section{break-inside:avoid}p+p,.date{margin-top:6px}
}
</style>
</head>
<body id="top">
<div class="wrap">
<a class="skip" href="#policy">Skip to privacy policy</a>
<header>
<div class="brand"><svg viewBox="0 0 36 36" aria-hidden="true"><rect x="2" y="4" width="17" height="21" rx="4" fill="#ffc126" transform="rotate(-9 10 15)"/><rect x="17" y="6" width="16" height="20" rx="4" fill="#a7d661" transform="rotate(10 24 16)"/><path d="M1 17q0-4 4-4h7q2 0 4 3h15q4 0 4 4v9q0 4-4 4H5q-4 0-4-4Z" fill="#111a2c"/><path d="M18 20v9m-4.5-4.5h9" stroke="#f6f3eb" stroke-width="3" stroke-linecap="round"/></svg>ToolNest</div>
<a class="contact" href="mailto:${email}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/></svg>Contact us</a>
</header>
<main>
<div class="hero">
<div class="copy">
<div class="eyebrow"><svg width="18" height="20" aria-hidden="true" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m10 2 8 3v5q0 6-8 10-8-4-8-10V5Z"/><path d="m6.8 10.5 2.4 2.4 4.5-5"/></svg>ToolNest for Android</div>
<h1>Privacy Policy</h1>
<p class="lead">ToolNest processes your files on your device. You can use the tools offline without creating an account.</p>
<p class="date">Last updated ${escape(updated)}</p>
</div>
<div class="art" aria-hidden="true">
<svg viewBox="0 0 360 360" fill="none"><circle cx="180" cy="180" r="143" stroke="currentColor" stroke-dasharray="4 8" stroke-width="1.5"/><circle cx="180" cy="180" r="166" stroke="currentColor" opacity=".35"/>
<circle cx="51" cy="119" r="7" fill="#98c969"/><circle cx="293" cy="268" r="6" fill="#ffae3f"/><path d="M273 39q2 18 18 20-16 2-18 20-2-18-18-20 16-2 18-20Z" fill="#ffbd27"/><path d="M66 252q2 13 13 15-11 2-13 15-2-13-13-15 11-2 13-15Z" fill="currentColor"/></svg>
<img alt="" width="640" src="${asset("splash-icon.png")}">
</div>
</div>
<div class="layout">
<aside><nav aria-label="Contents"><h3>On this page</h3><ol>${toc}</ol></nav></aside>
<details><summary>On this page</summary><nav aria-label="Contents"><ol>${toc}</ol></nav></details>
<article id="policy" tabindex="-1" aria-label="Privacy policy for ToolNest">
${sections}
</article>
</div>
</main>
<footer><div>Satyam Umrao · satyamtechlabs</div><a href="#top">Back to top ↑</a></footer>
</div>
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, "../privacy.html"), page);
