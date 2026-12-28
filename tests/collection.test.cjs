const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'recipes.js'),'utf8'),context);const recipes=context.window.recipes;
test('every published recipe has a page, local photo, source and valid meals',()=>{
 const ids=new Set(),meals=new Set(['Breakfast','Lunch','Dinner','Dessert','Snack']);
 const appScript=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/src="app\.js\?v=\d+"/)[0];
 for(const r of recipes){assert.ok(!ids.has(r.id));ids.add(r.id);assert.ok(r.displaySource);assert.ok(r.meals.length);assert.ok(r.meals.every(m=>meals.has(m)));assert.ok(fs.existsSync(path.join(root,'images',(r.image||r.id)+'.webp')));const html=fs.readFileSync(path.join(root,'recipes',r.id,'index.html'),'utf8');assert.ok(html.includes('data-recipe="'+r.id+'"'));assert.ok(html.includes(appScript));}
 assert.equal(ids.has('onions'),false);
});
test('personal recipe quantities and baking details survive transcription',()=>{
 const chili=recipes.find(r=>r.id==='quick-chili');assert.equal(chili.yield,'Serves 8');assert.ok(chili.ingredients.some(([amount,item])=>amount==='¼ cup'&&item==='dehydrated onion flakes'));assert.ok(chili.ingredients.some(([amount,item])=>amount==='1 lb'&&item==='ground turkey or ground beef'));
 const mochi=recipes.find(r=>r.id==='chocolate-mochi');assert.equal(mochi.yield,'Makes 48 pieces');assert.ok(mochi.ingredients.some(([amount,item])=>amount==='1 tbsp'&&item==='baking soda'));assert.match(mochi.steps[0][1],/325°F for a Pyrex/);
 const cookies=recipes.find(r=>r.id==='cranberry-white-chocolate-cookies');assert.equal(cookies.displaySource,'Mabel');assert.match(cookies.steps.map(s=>s[1]).join(' '),/1½-inch ice cream scoop/);assert.match(cookies.steps.map(s=>s[1]).join(' '),/14–15 minutes/);
 const cake=recipes.find(r=>r.id==='chocolate-fruit-cake');assert.ok(cake.ingredients.filter(Array.isArray).some(([amount,item])=>amount==='2 tbsp'&&item.endsWith('cocoa powder')));
});
test('Greek salad preserves the supplied PDF mustard quantity',()=>{
 const salad=recipes.find(r=>r.id==='greek-salad');
 assert.equal(salad.ingredients.find(row=>Array.isArray(row)&&row[1]==='Dijon mustard')[0],'½ tsp');
});
test('Jamie’s salad keeps the Food Network variation in a note and redirects old links',()=>{
 const old='roast-carrot-avocado-salad', id=old+'-jamie-oliver';
 const salads=recipes.filter(r=>r.id.startsWith(old));
 assert.equal(salads.length,1);
 const [salad]=salads;
 assert.equal(salad.id,id);
 assert.equal(salad.toTry,false);
 assert.equal(new URL(salad.sourceUrl).hostname,'www.jamieoliver.com');
 assert.ok(salad.mergedFrom.includes(old) && context.window.retiredRecipeIds.includes(old));
 assert.ok(salad.ingredients.some(row=>row[0]==='150 ml'&&row[1]==='fat-free natural yoghurt'));
 assert.ok(salad.ingredients.some(row=>row[0]==='2 punnets'&&row[1]==='cress'));
 assert.equal(new URL(salad.tipsSource).hostname,'www.foodnetwork.com');
 const note=salad.tips.join(' ');
 for(const term of ['1 lb','½-inch','2 bunches of watercress','⅔ cup of sour cream']) assert.ok(note.includes(term));
 const {filterRecipes}=require('../recipe-tags.js');
 for(const query of ['Roast Carrot and Avocado Salad','watercress','sour cream']){
   assert.ok(filterRecipes(recipes,{query}).includes(salad));
 }
 const redirect=fs.readFileSync(path.join(root,'recipes',old,'index.html'),'utf8');
 assert.ok(redirect.includes('../'+id+'/')&&!redirect.includes('data-recipe='));
});
