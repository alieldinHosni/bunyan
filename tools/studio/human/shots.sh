# shots.sh SAMPLES : front and three-quarter close-ups at full size, for the judges
cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 JD=js OMP_NUM_THREADS=2
for y in 0 40;do (YAW=$y ZOOM=0,1.42,0,2.35 timeout 170 ../bl/v/bin/python photo.py Master 1000 ${1:-10} out/up/$y 2>&1 | grep -E "Error|line [0-9]")& done; wait
