const fs = require('fs');
const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Replace the size classes for the logo
  content = content.replace(/class="h-8 lg:h-9 w-auto"/g, 'class="h-6 lg:h-7 w-auto"');
  
  fs.writeFileSync(file, content);
  console.log('Updated size in ' + file);
});
