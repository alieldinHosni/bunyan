cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 TIGHT=.52 JD=jm OMP_NUM_THREADS=1
bash one.sh Barbell_Squat 32 out/warm
for n in "$@"; do for k in 0 1 2 3;do a=$(seq -s, $k 4 32); ../bl/v/bin/python art.py $n 540 540 9 $a out/mh 2>&1 | grep -E "Error|line [0-9]+, in" & done; wait; echo done $n $(date +%T); done
