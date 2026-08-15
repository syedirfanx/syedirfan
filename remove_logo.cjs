const fs = require('fs');
const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Revert desktop header
  content = content.replace(
    /<div class="flex items-center gap-1\.5">\s*<img src="logo\/syedirfan-logo\.png" alt="Syed Irfan Logo" class="h-6 lg:h-7 w-auto">\s*<span class="tracking-tight text-2xl live-name uppercase flex items-baseline gap-2 font-brand">/g,
    `<div class="flex items-center gap-3">
          <span class="tracking-tight text-2xl live-name uppercase flex items-baseline gap-2 font-brand">`
  );

  // Revert mobile header
  content = content.replace(
    /<div class="flex items-center justify-between mb-12">\s*<div class="flex items-center gap-1\.5">\s*<img src="logo\/syedirfan-logo\.png" alt="Syed Irfan Logo" class="h-6 lg:h-7 w-auto">\s*<span class="tracking-tight text-2xl uppercase flex items-baseline gap-2 font-brand">\s*<span class="font-black">SYED<\/span>\s*<span class="font-black">IRFAN<\/span>\s*<\/span>\s*<\/div>/g,
    `<div class="flex items-center justify-between mb-12">
        <span class="tracking-tight text-2xl uppercase flex items-baseline gap-2 font-brand">
          <span class="font-black">SYED</span>
          <span class="font-black">IRFAN</span>
        </span>`
  );
  
  fs.writeFileSync(file, content);
  console.log('Removed logo in ' + file);
});
