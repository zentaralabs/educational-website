import assert from "node:assert/strict";
import fs from "node:fs";
const css = fs.readFileSync("src/app/globals.css","utf8");
function color(name) {
  const value = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6});`))?.[1];
  assert.ok(value, name);
  return value;
}
const rgb = color => color.match(/[\da-f]{2}/gi).map(x=>parseInt(x,16));
const luminance = color => rgb(color).map(x=>x/255).map(x=>x<=0.04045 ? x/12.92 : ((x+0.055)/1.055)**2.4).reduce((total,x,i)=>total+x*[0.2126,0.7152,0.0722][i],0);
const contrast = (a,b) => (Math.max(luminance(a),luminance(b))+0.05)/(Math.min(luminance(a),luminance(b))+0.05);
const mixed = (a,b,weight) => "#" + rgb(a).map((x,i)=>Math.round(weight*x+(1-weight)*rgb(b)[i]).toString(16).padStart(2,"0")).join("");
const ink=color("ink"), paper=color("paper"), mist=color("mist"), slate=color("slate"), brand=color("brand"), gold=color("sun");
const states=["status-open","status-pending","status-closed"].map(color);
for (const foreground of [ink,slate,brand,...states]) {
  for (const surface of [paper,mist,mixed(brand,paper,.10)]) {
    const ratio=contrast(foreground,surface);
    assert.ok(ratio>=4.5,`${foreground} on ${surface}: ${ratio.toFixed(2)}:1`);
  }
}
for (const fill of [ink,brand,...states]) assert.ok(contrast(paper,fill)>=4.5);
assert.ok(contrast(gold,ink)>=4.5,"footer gold text on navy");
assert.ok(contrast(brand,paper)>=3,"focus indicator on white");
assert.ok(contrast(gold,ink)>=3,"footer focus indicator on navy");
assert.ok(new Set(states).size===3,"semantic status tokens remain distinct");
const positive = fs.readFileSync("public/brand/mark-positive.svg","utf8");
const reverse = fs.readFileSync("public/brand/mark-reverse.svg","utf8");
const mono = fs.readFileSync("public/brand/mark-mono.svg","utf8");
const icon = fs.readFileSync("src/app/icon.svg","utf8");
const polygons = svg => [...svg.matchAll(/points="([^"]+)"/g)].map(m=>m[1]);
assert.equal(polygons(positive).length,2);
assert.deepEqual(polygons(reverse),polygons(positive));
assert.deepEqual(polygons(mono),polygons(positive));
assert.deepEqual(polygons(icon),polygons(positive));
assert.match(positive,/#16233f.*#35674b/s);
assert.match(reverse,/#ffffff.*#A8D7B1/s);
assert.match(icon,/rect[^>]+fill="#16233f"/);
assert.ok(contrast("#A8D7B1",ink)>=4.5,"reverse mint contrast");
assert.match(fs.readFileSync("src/components/site/SiteHeader.tsx","utf8"),/mark-positive.svg" alt=""/);
assert.match(fs.readFileSync("src/components/site/SiteFooter.tsx","utf8"),/mark-reverse.svg" alt=""/);
assert.deepEqual(polygons(fs.readFileSync("src/lib/og-card.tsx","utf8")),polygons(reverse));
const ico=fs.readFileSync("src/app/favicon.ico");
assert.equal(ico.readUInt16LE(2),1);
assert.equal(ico.readUInt16LE(4),4);
for (const [i,size] of [16,32,48,64].entries()) {
  const at=6+16*i;
  assert.equal(ico[at],size);
  assert.equal(ico[at+1],size);
  const start=ico.readUInt32LE(at+12);
  const data=ico.subarray(start,start+ico.readUInt32LE(at+8));
  assert.equal(data.readUInt32BE(16),size);
  assert.equal(data.readUInt32BE(20),size);
}
for (const [file,size] of [["public/logo.png",512],["src/app/apple-icon.png",180]]) {
  const bytes=fs.readFileSync(file);
  assert.equal(bytes.readUInt32BE(16),size);
  assert.equal(bytes.readUInt32BE(20),size);
}
const home=fs.readFileSync("src/app/(site)/page.tsx","utf8");
assert.equal((home.match(/tone: "bg-mist border-line"/g)||[]).length,3);
assert.equal((home.match(/iconTone: "bg-white\/80 text-brand"/g)||[]).length,3);
assert.doesNotMatch(home,/#eef2fa|#f5f1e7|#edf5ee/);
const updates=fs.readFileSync("src/app/(site)/updates/page.tsx","utf8");
assert.match(updates,/Category names carry meaning/);
assert.equal((updates.match(/"var\(--color-brand\)"/g)||[]).length,7);
console.log("Palette contrast ratios on white:",Object.fromEntries([["navy",ink],["secondary",slate],["brand green",brand],["open",states[0]],["pending",states[1]],["closed",states[2]]].map(([name,c])=>[name,contrast(c,paper).toFixed(2)])));
console.log("Gold on navy:",contrast(gold,ink).toFixed(2));
console.log("AA text/button contrast on white, sage and selected-surface tones; focus contrast, status distinctions and approved logo identity passed.");
