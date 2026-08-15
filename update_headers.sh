#!/bin/bash
for file in *.html; do
  sed -i 's/<div class="flex items-center gap-3">/<div class="flex items-center gap-3">\n          <img src="logo\/syedirfan-logo.png" alt="Syed Irfan Logo" class="h-8 w-auto">/g' "$file"
  
  # Update mobile menu
  sed -i 's/<span class="tracking-tight text-2xl uppercase flex items-baseline gap-2 font-brand">/<div class="flex items-center gap-3">\n          <img src="logo\/syedirfan-logo.png" alt="Syed Irfan Logo" class="h-8 w-auto">\n          <span class="tracking-tight text-2xl uppercase flex items-baseline gap-2 font-brand">/g' "$file"
  
  # For mobile menu, we need to close the added div around the span. 
  # Wait, the mobile menu originally had:
  # <div class="flex items-center justify-between mb-12">
  #   <span class="...">
  #     ...
  #   </span>
  #   <button>
  # So if I add <div class="flex items-center gap-3"> before the span, I need to close it after the span.
  # Let's replace the whole block more carefully.
done
