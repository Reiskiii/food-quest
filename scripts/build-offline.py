from pathlib import Path
from base64 import b64encode
import re
import subprocess
import sys
root=Path(__file__).resolve().parents[1]/"public"
modules={}
def bundle(name):
    if name in modules:return
    s=(root/name).read_text("utf8")
    if name=="kitchen.mjs":
        s=subprocess.check_output(["node",str(root.parent/"scripts"/"lab-motion.mjs")],encoding="utf8")
    def dep(match):
        fields,filename=match.groups()
        bundle(filename)
        return 'const {'+fields+'}=modules["'+filename+'"];'
    s=re.sub(r'^import\s*\{([^}]+)\}\s*from\s*"\./([a-z-]+\.mjs)";$',dep,s,flags=re.M)
    if name=="app.mjs":
        s=s.replace('let liveStatus="unknown";','')
        s,n=re.subn(r'async function request\(kind, input\) \{[\s\S]+?\n\}', 'async function request(){return {mode:"unconfigured",sources:[],message:"离线试玩可查阅内置科学资料。知乎实时检索与直答可在连接知识服务的本机版使用。"};}',s)
        assert n==1
        s,n=re.subn(r'fetch\("\./api/status"\)[\s\S]+?\.catch\(\(\) => \{\}\);','',s,count=1)
        assert n==1
    exports=re.findall(r'^export (?:const|function|class)\s+(\w+)',s,re.M)
    modules[name]='modules["'+name+'"]=(()=>{\n'+s.replace('export ','')+'\nreturn {'+','.join(exports)+'};})();'
bundle("app.mjs")
js='"use strict";\n(()=>{\nconst modules=Object.create(null);\n'+'\n'.join(modules.values())+'\n})();'
subprocess.run(["node","--check","--input-type=commonjs"],input=js.encode(),check=True)
assert "fetch(" not in js and "ZHIHU_ACCESS_SECRET" not in js and not re.search(r"^import ",js,re.M)
html=(root/"index.html").read_text("utf8").replace('<script type="module" src="./app.mjs"></script>','<script>'+js+'</script>').replace('<link rel="stylesheet" href="./style.css">','<style>'+(root/"style.css").read_text("utf8").replace('@charset "UTF-8";','')+'</style>')
html=html.replace('<script type="module" src="./zhihu-account.mjs"></script>\n','')
out=Path(sys.argv[1] if len(sys.argv)>1 else "FoodQuest.html").resolve()
for asset in ("title-landscape.webp", "title-portrait.webp"):
    data=b64encode((root/"assets"/asset).read_bytes()).decode("ascii")
    html=html.replace("./assets/"+asset,"data:image/webp;base64,"+data)
scale_asset="stove-scale.webp"
scale_data=b64encode((root/"assets"/scale_asset).read_bytes()).decode("ascii")
html=html.replace("./assets/"+scale_asset,"data:image/webp;base64,"+scale_data)
if out.name == "FoodQuest-UI-Lab.html":
    html=html.replace('<body class=', '<body data-ui-lab-demo class=', 1)
out.write_text(html,encoding="utf8")
print(out,out.stat().st_size)

