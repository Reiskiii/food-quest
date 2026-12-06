// Anatomical atlas: a translucent body whose digestive tract is the visible boundary.
// Coordinates are shared by the wall print, journey markers and the food-flow animation.
export const atlasSize=[480,540];
export const anatomy={
  mouth:{label:"口腔",color:"#e8929e",point:[236,129],tag:[104,55]},
  esophagus:{label:"食道",color:"#c7a2c6",point:[240,179],tag:[392,138]},
  liver:{label:"肝脏",color:"#c98b6e",point:[205,228],tag:[80,193]},
  gallbladder:{label:"胆囊",color:"#9dbb76",point:[215,251],tag:[80,255]},
  stomach:{label:"胃",color:"#efab8f",point:[263,241],tag:[397,201]},
  pancreas:{label:"胰腺",color:"#e5bd67",point:[256,264],tag:[397,263]},
  intestine:{label:"小肠",color:"#e8a377",point:[231,313],tag:[80,339]},
  colon:{label:"大肠",color:"#9dc0a6",point:[277,303],tag:[397,325]},
  rectum:{label:"直肠",color:"#b49fc0",point:[233,358],tag:[392,403]}
};

// The visible tubes and the animation share these same curves.
const segments={
  mouth:"M236 126 C230 126 230 134 238 134 C246 134 248 128 243 128 C238 127 236 135 238 141",
  esophagus:"C229 150 250 164 240 179 C229 192 246 199 239 207 C234 213 241 219 248 222",
  stomach:"C259 215 274 215 277 226 C283 237 273 251 260 250 C251 249 247 244 239 248 C234 253 235 261 241 264",
  intestine:"C229 267 218 271 216 279 C215 290 247 283 261 289 C275 295 251 302 234 296 C213 290 205 304 226 308 C238 312 261 306 265 314 C270 325 235 330 220 323 C210 321 209 314 202 309",
  colon:"C201 298 199 288 206 281 C213 272 233 274 249 277 C265 279 275 273 278 288 C284 307 277 327 272 335 C268 342 264 345 258 344",
  rectum:"C248 345 235 341 233 353 C228 366 248 376 238 395"
};
const segmentStarts={
  esophagus:"M238 141 ",
  stomach:"M248 222 ",
  intestine:"M241 264 ",
  colon:"M202 309 ",
  rectum:"M258 344 "
};
const segment=id=>(segmentStarts[id]??"")+segments[id];
export const tractPath=Object.values(segments).join(" ");
// Stage boundaries as fractions of tractPath length. Kept in one place so the
// animation and the step list always agree about where a nutrient is.
export const tractStages=[
  {id:"mouth",from:0,to:0.055},
  {id:"esophagus",from:0.055,to:0.18},
  {id:"stomach",from:0.18,to:0.31},
  {id:"intestine",from:0.31,to:0.67},
  {id:"colon",from:0.67,to:0.9},
  {id:"rectum",from:0.9,to:1}
];

const path=(d,fill,stroke="none",width=1,extra="")=>
  '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" '+extra+'/>';
const line=(d,color,width,extra="")=>path(d,"none",color,width,extra);
const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const organ=(id,shapes)=>'<g data-tissue="'+id+'">'+shapes+'</g>';

const skinLine="rgba(159,182,196,.6)";
function bodyShell(){
  const silhouette="M227 146 L226 158 C218 166 200 162 189 174 C181 183 179 202 172 221 "+
    "L153 271 C149 277 148 284 151 286 Q154 288 157 281 Q152 292 157 295 Q161 297 165 287 "+
    "Q162 298 168 297 Q173 296 179 286 L195 251 L201 234 Q200 258 194 284 Q189 313 198 346 "+
    "Q201 362 201 381 L197 447 Q196 465 193 480 Q187 484 182 487 Q175 492 181 498 "+
    "Q188 504 207 501 Q219 500 222 490 L231 423 L240 369 Q249 420 254 455 L259 490 "+
    "Q262 500 273 502 Q292 504 300 500 Q308 495 301 489 L288 481 Q283 456 282 428 "+
    "L280 382 Q280 364 284 346 Q294 313 286 282 Q281 261 279 234 L285 250 L302 286 "+
    "Q308 299 313 297 Q318 296 314 286 Q319 297 324 294 Q328 291 323 281 "+
    "Q329 289 332 284 Q334 279 329 271 L310 221 Q303 200 299 182 C293 166 278 167 265 163 "+
    "L254 158 L253 145Z";
  return path(silhouette,"rgba(159,182,196,0.09)",skinLine,1.6)+
    path("M202 104 C202 80 214 64 240 64 C266 64 279 81 279 106 C279 132 261 151 241 152 "+
      "C218 153 202 134 202 104Z","rgba(159,182,196,0.09)",skinLine,1.6)+
    line("M240 152 L240 172 M227 158 Q240 168 254 158","rgba(159,182,196,0.22)",1.2)+
    line("M203 492l-6 2 M279 493l7 2 M209 406q3 3 8 1 M262 407q4 2 8 0",skinLine,1.2);
}

const mouthShape="M224 124 Q237 118 249 121 Q255 128 247 139 Q244 144 236 144 Q224 141 224 124Z";
const stomachShape="M245 214 Q254 219 259 214 C272 207 282 214 285 226 C291 240 278 255 263 257 C251 259 243 251 239 255 Q233 261 244 267 L235 271 Q225 261 229 252 C233 242 243 242 249 237 Q254 228 245 222Z";
const tubeWidths={esophagus:13,intestine:13.8,colon:17,rectum:13};
const contours={esophagus:"#6d5574",intestine:"#7a4e44",colon:"#497468",rectum:"#695878"};
function tube(id){
  const d=segment(id),color=anatomy[id].color,width=tubeWidths[id];
  const highlight=id==="colon" ? 'stroke-dasharray="2 11" stroke-opacity=".38"' : 'stroke-opacity=".35"';
  return organ(id,line(d,contours[id],width+2.8)+line(d,color,width)+line(d,"#f7dfca",id==="colon"?width-3:1.1,highlight));
}
function flowMask(){
  const areas={
    mouth:path(mouthShape,"white"),
    stomach:path(stomachShape,"white"),
    ...Object.fromEntries(Object.entries(tubeWidths).map(([id,width])=>[id,line(segment(id),"white",width,'stroke-linecap="round"')])),
  };
  const mask=(id,shapes)=>'<mask id="tract-mask-'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="540">'+shapes+'</mask>';
  return mask("joint",Object.values(areas).join(""))+Object.entries(areas).map(([id,area])=>mask(id,area)).join("");
}
function organs(){
  return organ("liver",
    path("M196 227 Q199 213 214 211 Q229 208 248 219 Q247 225 237 227 Q229 228 223 235 Q217 242 199 244 Q193 240 196 227Z",
      anatomy.liver.color,"#8d624e",1.6)+line("M225 216q-3 7-2 14","#a9775f",1.3))+
  organ("gallbladder",
    line("M218 244q2 8 9 13","#7d955d",2.4)+
    path("M217 240 Q219 244 217 248 Q217 256 211 255 Q207 254 210 249 Q211 245 217 240Z",anatomy.gallbladder.color,"#6f8852",1.3))+
  organ("pancreas",
    path("M216 263 Q220 256 228 259 Q235 255 241 258 Q249 255 255 259 Q265 255 276 253 Q280 255 275 259 Q266 263 258 266 Q244 271 232 267 Q225 266 222 271 Q215 272 216 263Z",
      anatomy.pancreas.color,"#a78b46",1.4)+line("M224 264q18 2 42 -4","#f7dc9c",1.2))+
  tube("esophagus")+
  organ("mouth",path(mouthShape,anatomy.mouth.color,"#875461",1.5)+line("M229 131Q239 139 249 128","#a05f6a",2))+
  tube("intestine")+tube("colon")+tube("rectum")+
  organ("stomach",path(stomachShape,anatomy.stomach.color,"#aa6b5d",1.8)+line("M270 220q9 3 9 13","#ffd2ae",2));
}

export function atlasMarkup(){
  const labels=Object.entries(anatomy).map(([id,o])=>{
    const [x,y]=o.tag,[tx,ty]=o.point,w=83,h=32,edge=x<tx?x+w/2:x-w/2;
    return '<g data-label="'+id+'" role="button" tabindex="0" aria-label="'+o.label+'" aria-pressed="false">'+
      '<line x1="'+edge+'" y1="'+y+'" x2="'+tx+'" y2="'+ty+'" stroke="rgba(190,210,220,0.28)" stroke-width="1"/>'+
      '<circle cx="'+tx+'" cy="'+ty+'" r="2.6" fill="#f4e7d2" stroke="rgba(190,210,220,0.5)" stroke-width="1"/>'+
      '<rect class="atlas-tag" x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="15" '+
        'fill="rgba(18,28,36,0.86)" stroke="rgba(190,210,220,0.3)" stroke-width="1"/>'+
      dot(x-25,y,4.2,o.color)+
      '<text x="'+(x+6)+'" y="'+(y+5)+'" text-anchor="middle" font-size="16" font-weight="500" fill="#efe9df">'+o.label+'</text></g>';
  }).join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1080" viewBox="0 0 480 540" '+
    'role="group" aria-label="半透明人体剖面，消化道为食物边界，选择器官查看说明" '+
    'font-family="SF Pro Display, PingFang SC, Microsoft YaHei, sans-serif" stroke-linejoin="round" stroke-linecap="round">'+
    '<defs>'+
      '<radialGradient id="atlasGlow" cx="50%" cy="42%" r="62%">'+
        '<stop offset="0" stop-color="#1d2c37"/><stop offset="1" stop-color="#0c141b"/>'+
      '</radialGradient>'+
      '<filter id="organShade" x="-30%" y="-30%" width="160%" height="160%">'+
        '<feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity="0.38"/>'+
      '</filter>'+
      flowMask()+
    '</defs>'+
    '<rect x="1" y="1" width="478" height="538" rx="24" fill="url(#atlasGlow)" stroke="rgba(190,210,220,0.18)" stroke-width="1.5"/>'+
    '<ellipse cx="240" cy="505" rx="72" ry="7" fill="#000" opacity="0.3"/>'+
    '<g filter="url(#organShade)">'+bodyShell()+organs()+'</g>'+
    '<path id="food-tract" d="'+tractPath+'" fill="none" stroke="none" aria-hidden="true"/>'+
    '<g id="food-flow" aria-hidden="true"></g>'+
    labels+'</svg>';
}
