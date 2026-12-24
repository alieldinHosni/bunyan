# near.sh SAMPLES : waist front, waist back, hand, shoes, side by side
cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 JD=js OMP_NUM_THREADS=1; N=${1:-5}
i=0;for a in "20 0,1.0,0,.95" "180 0,1.05,0,.95" "35 0,.82,.33,.60" "60 .05,.14,0,.80";do set -- $a; (YAW=$1 ZOOM=$2 timeout 115 ../bl/v/bin/python photo.py Master 560 $N out/nr/$i 2>&1 | grep -E "Error|line [0-9]")& i=$((i+1));done;wait
../bl/v/bin/python grid.py out/m/near.png out/nr/{0,1,2,3}/Master
