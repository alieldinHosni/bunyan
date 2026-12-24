cd /tmp/claude-0/s/778878865129/scratchpad/studio
(YAW=8 ZOOM=.05,1.69,0,.86 timeout 110 ../bl/v/bin/python photo.py Head 560 ${1:-9} out/hd/a 2>&1 | grep -E "Error|line [0-9]")& (YAW=52 ZOOM=.04,1.69,0,.86 timeout 110 ../bl/v/bin/python photo.py Head 560 ${1:-9} out/hd/b 2>&1 | grep -E "Error|line [0-9]")& (YAW=95 ZOOM=.03,1.69,0,.92 timeout 110 ../bl/v/bin/python photo.py Head 560 ${1:-9} out/hd/c 2>&1 | grep -E "Error|line [0-9]")& wait
../bl/v/bin/python grid.py out/m/hd.png out/hd/{a,b,c}/Head
