import { mkdir, copyFile, readdir } from 'node:fs/promises'
await mkdir('dist/images',{recursive:true})
await mkdir('dist/fonts',{recursive:true})
for (const file of ['robots.txt','sitemap.xml','index.html','sutik.html','wekerle-plusz.html','otthon-start.html','palyazatiras.html','tanusitvany.html','images/tanusitvanminta.jpg','fonts/inter-display-600.woff2','koszonjuk.html','impresszum.html','adatkezeles.html','style.css','app.js','validation.js','theme.js','analytics.js']) {
  await copyFile(file,'dist/'+file)
}
for (const image of await readdir('images')) {
  if (/^(logo-small\.png|(?:ibis|peter|r\d+)\.webp)$/.test(image))
    await copyFile('images/'+image,'dist/images/'+image)
}
