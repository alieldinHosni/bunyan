# one2.sh NAME... : pose, body, cloth for each
cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 JD=js OMP_NUM_THREADS=1
printf "%s\n" "$@" | xargs -P 3 -I{} sh -c '../bl/v/bin/python ../mhr/ik.py js {} | cut -c1-80; DUMP=dump/{}.npz ../bl/v/bin/python art.py {} 100 100 1 0 out/x >/dev/null 2>&1; timeout 200 ../bl/v/bin/python garm.py {} 2>&1 | grep -E "Error"'
