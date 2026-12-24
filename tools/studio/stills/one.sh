cd /tmp/claude-0/s/778878865129/scratchpad/studio; OMP_NUM_THREADS=2 timeout 100 ../bl/v/bin/python art.py $1 ${W:-640} ${W:-640} ${S:-10} $2 ${3:-out/art} 2>&1 | grep -E "Error|line [0-9]+, in"
