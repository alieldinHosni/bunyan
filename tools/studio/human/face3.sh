# face3.sh N VARIANTS... : head close-ups of face variants, front and three-quarter
cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 JD=js OMP_NUM_THREADS=1; N=$1; shift; o=""
for v in "$@"; do (cp js/Master.json js/H$v.json; FACE=$v DUMP=dump/H$v.npz ../bl/v/bin/python art.py H$v 100 100 1 0 out/x 2>&1 | grep -E "Error|line [0-9]")& done; wait
for v in "$@"; do for y in ${YS-8 48}; do echo $v $y; o="$o"; done; done | NOGLASS=${NG-1} xargs -P 4 -L1 sh -c 'YAW=$1 ZOOM=.05,1.69,0,.72 timeout 170 ../bl/v/bin/python photo.py H$0 560 '$N' out/f3/$1 2>&1 | grep -E "Error|line [0-9]"'
fs=""; for y in ${YS-8 48}; do for v in "$@"; do fs="$fs out/f3/$y/H$v"; done; done; ../bl/v/bin/python grid.py out/m/face3.png $fs
