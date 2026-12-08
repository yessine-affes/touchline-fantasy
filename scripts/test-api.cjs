const fs=require('node:fs');const path=require('node:path');
const db=path.join(__dirname,'../work/browser-tests.json');
fs.mkdirSync(path.dirname(db),{recursive:true});
fs.copyFileSync(path.join(__dirname,'../data/seed.json'),db);
fs.writeFileSync(db+'.accounts.json',JSON.stringify({users:[],leagues:[]}));
process.env.FANTASY_DB_PATH=db;
require('../server/api.cjs');
