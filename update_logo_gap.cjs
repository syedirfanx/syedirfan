const fs = require('fs');
const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Replace gap-3 with gap-2 for the logo container
  content = content.replace(
    /<div class="flex items-center gap-3">\s*<img src="logo\/syedirfan-logo.png"/g,
    '<div class="flex items-center gap-1.5">\n          <img src="logo/syedirfan-logo.png"'
  );
  
  // Wait, the mobile version might have different whitespace. Let's just use regex.
  
  fs.writeFileSync(file, content);
  console.log('Updated gap in ' + file);
});
