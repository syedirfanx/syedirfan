const fs = require('fs');

const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Update desktop header
  content = content.replace(
    /<div class="flex items-center gap-3">\s*<span class="tracking-tight text-2xl live-name uppercase flex items-baseline gap-2 font-brand">/g,
    `<div class="flex items-center gap-3">
          <img src="logo/syedirfan-logo.png" alt="Syed Irfan Logo" class="h-8 lg:h-9 w-auto">
          <span class="tracking-tight text-2xl live-name uppercase flex items-baseline gap-2 font-brand">`
  );

  // Update mobile header
  content = content.replace(
    /<div class="flex items-center justify-between mb-12">\s*<span class="tracking-tight text-2xl uppercase flex items-baseline gap-2 font-brand">\s*<span class="font-black">SYED<\/span>\s*<span class="font-black">IRFAN<\/span>\s*<\/span>/g,
    `<div class="flex items-center justify-between mb-12">
        <div class="flex items-center gap-3">
          <img src="logo/syedirfan-logo.png" alt="Syed Irfan Logo" class="h-8 lg:h-9 w-auto">
          <span class="tracking-tight text-2xl uppercase flex items-baseline gap-2 font-brand">
            <span class="font-black">SYED</span>
            <span class="font-black">IRFAN</span>
          </span>
        </div>`
  );

  fs.writeFileSync(file, content);
  console.log('Updated ' + file);
});
