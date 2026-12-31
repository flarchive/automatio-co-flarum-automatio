#!/bin/sh
# Puts js/dist together from the research panel of the PHP client and the code in js/src: tools/build.sh <folder of automatio-php>
set -e
cd "$(dirname "$0")/.."
{ echo "/* Made by tools/build.sh. The first part is resources/desk.js of https://github.com/automatio-co/automatio-php */"; cat "$1/resources/desk.js" js/src/forum.js; } > js/dist/forum.js
cp js/src/admin.js js/dist/admin.js
{ cat "$1/resources/desk.css"; printf '\n.AutomatioModal .automatio-desk { max-width: none; }\n'; } > js/dist/forum.css
for name in forum admin; do printf '\nmodule.exports = {};\n' >> "js/dist/$name.js"; done
