from pathlib import Path
import json
root=Path(__file__).resolve().parent.parent
work=root/'work';out=root
html=(work/'index.template.html').read_text(encoding='utf-8')
app=(work/'app.js').read_text(encoding='utf-8').replace('/* CONTEXT_VIEWS */',(work/'context-views.js').read_text(encoding='utf-8'))
css='\n'.join((work/name).read_text(encoding='utf-8') for name in ['styles.css','extra.css','context.css','mind-map.css','borrower-model.css','borrower-derivation.css','one-loan.css','portfolio-view.css','dependence-view.css','common-factor-derivation.css','losses-view.css','capital-view.css','visual-polish.css','mobile-view.css'])
for marker,content in [('/* STYLES */',css),('/* DATA */',(out/'model-data.json').read_text(encoding='utf-8')),('/* APP */',app)]:
    assert html.count(marker)==1
    html=html.replace(marker,content)
path=out/'index.html'
path.write_text(html,encoding='utf-8')
print(json.dumps({'path':str(path),'bytes':path.stat().st_size}))
